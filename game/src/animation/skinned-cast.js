import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import manifest from '../../assets/characters/v05/manifest.json' with { type: 'json' };
import revised from '../../assets/characters/v06/manifest.partial.json' with { type: 'json' };

export const CAST_MANIFEST=manifest;
const wrap=(x,n)=>((x%n)+n)%n;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const workers=new Set(['chai','kirana','press','phool','florist']);
const loader=new GLTFLoader();
const arr=v=>new THREE.Vector3(...v);
function castEntry(role,gltf,curve,meta=manifest.assets[role]){
  let skins=0;
  gltf.scene.traverse(o=>{
    if(o.isSkinnedMesh){
      skins++;
      if(!o.geometry.attributes.skinWeight||!o.geometry.attributes.skinIndex)throw Error('Missing skin weights: '+role);
      o.material=curve(o.material);o.frustumCulled=false;
    }
  });
  const clips=new Map(gltf.animations.map(c=>[c.name,c]));
  for(const name of meta.clips)if(!clips.has(name))throw Error('Missing '+name+' clip on '+role);
  if(!skins)throw Error('Missing skinned mesh for '+role);
  return {scene:gltf.scene,clips,meta};
}
export class SkinnedCast {
  constructor(entries){this.entries=entries;}
  static async load(urls,curve=m=>m,overrides=revised,onProgress=()=>{}){
    let completed=0;const total=Object.keys(urls).length;
    const pairs=await Promise.all(Object.keys(urls).map(async role=>{
      if(!urls[role])throw Error('Missing model asset URL: '+role);
      const entry=castEntry(role,await loader.loadAsync(urls[role]),curve,overrides[role]||manifest.assets[role]);onProgress(++completed,total,role);return [role,entry];
    }));
    return new SkinnedCast(new Map(pairs));
  }
  static async parse(buffers,curve=m=>m,overrides={}){
    const pairs=await Promise.all(Object.keys(buffers).map(async role=>{
      if(!buffers[role])throw Error('Missing model buffer: '+role);
      return [role,castEntry(role,await loader.parseAsync(buffers[role],''),curve,overrides[role]||manifest.assets[role])];
    }));
    return new SkinnedCast(new Map(pairs));
  }
  instantiate(role){
    const e=this.entries.get(role);if(!e)throw Error('Unknown cast role: '+role);
    const root=new THREE.Group();root.name='skinned:'+role;
    const model=cloneSkeleton(e.scene);root.add(model);
    const bones=new Map();model.traverse(o=>{if(o.isBone)bones.set(o.name,o);});
    const mixer=new THREE.AnimationMixer(model),actions=new Map();
    for(const [name,clip] of e.clips){
      const action=mixer.clipAction(clip);action.play();action.paused=true;action.setEffectiveWeight(0);actions.set(name,action);
    }
    const rig={skinned:true,role,kind:role,root,model,bones,mixer,actions,meta:e.meta,baseBlend:0,lastT:null};
    rig.sample=(layers)=>{
      for(const action of actions.values())action.setEffectiveWeight(0);
      for(const layer of layers){
        const action=actions.get(layer.name);if(!action)continue;
        const d=action.getClip().duration;
        // The clips are sampled from authoritative route time; no per-character wall clocks.
        action.time=layer.loop===false?clamp(layer.time,0,Math.max(0,d-1e-5)):wrap(layer.time,d);
        action.setEffectiveWeight(layer.weight);
      }
      mixer.update(0);
      for(const bone of bones.values())bone.quaternion.normalize();
    };
    rig.animateCitizen=(t,{walking=false,pace=1,phase=0,wave=0,waveSide=1,waveAge=0,reduced=false}={})=>{
      const base=workers.has(role.replace(/^pink_/,''))?'Work':'Idle',dt=rig.lastT===null?1:Math.max(0,t-rig.lastT);
      rig.lastT=t;const target=walking&&!reduced?1:0;
      rig.baseBlend+=(target-rig.baseBlend)*Math.min(1,dt*9);
      if(reduced)rig.baseBlend=0;
      const greet=reduced?0:clamp(wave,0,1)*Math.min(1,waveAge/.17);
      // Non-looping authored greeting overlays the loop; crossfade into/out of gait.
      const layers=[
        {name:base,time:reduced?0:t*.8+phase*.17,weight:(1-rig.baseBlend)*(1-greet)},
        {name:'Walk',time:t*pace+phase*.18,weight:rig.baseBlend*(1-greet)},
      ];
      if(greet>0)layers.push({name:waveSide<0?'WaveL':'WaveR',time:waveAge*1.45,weight:greet,loop:false});
      rig.sample(layers);
    };
    rig.animateAnimal=(travel,{reduced=false,strideLength=null,pace=1,clock=travel*.22,yielding=false}={})=>{
      const authored=Boolean(e.meta.stride);
      // Locked gait selection prevents discontinuous walk/trot swaps in live traffic.
      const clip=role==='cow'?'Walk':'Trot';
      const d=actions.get(clip).getClip().duration;
      const stride=authored?e.meta.stride[clip]:(strideLength||(role==='cow'?1.15:.84));
      const locomotion=reduced?0:clamp(pace,0,1);
      const idle=authored&&yielding?'Yield':'Idle';
      rig.sample([{name:clip,time:travel/stride*d,weight:locomotion},{name:idle,time:clock*.65,weight:1-locomotion}]);
      // React through upper-body joints while retaining the contact-corrected gait.
      if(authored&&yielding&&!reduced){bones.get('head')?.rotateZ(.12);bones.get('neck')?.rotateX(-.08);bones.get('tail')?.rotateZ(.14*Math.sin(clock*9));}
    };
    return rig;
  }
}
// Connect the authored standing courier rig to the roadster's existing exact
// grip/ankle target coordinates, preserving physical pedal contact and release.
export function attachCourier(cast,rider){
  const skin=cast.instantiate('courier');rider.add(skin.root);
  skin.root.rotation.y=Math.PI;skin.root.position.y=-skin.meta.hipY+.02;
  rider.updateWorldMatrix(true,true);
  const inverse=rider.getWorldQuaternion(new THREE.Quaternion()).invert();
  const rest=new Map();
  for(const [name,bone] of skin.bones){
    const q=inverse.clone().multiply(bone.getWorldQuaternion(new THREE.Quaternion()));
    const p=rider.worldToLocal(bone.getWorldPosition(new THREE.Vector3()));
    const child=bone.children.find(x=>x.isBone);
    const length=child ? p.distanceTo(rider.worldToLocal(child.getWorldPosition(new THREE.Vector3()))) : .17;
    rest.set(name,{q,p,length});
  }
  skin.rider=rider;skin.rest=rest;skin.grips=new Map();
  for(const side of [-1,1]){
    const hand=skin.bones.get('hand_'+(side<0?'R':'L'));
    const socket=new THREE.Object3D();socket.name='palm_grip_'+side;socket.position.y=.09;hand.add(socket);
    skin.grips.set(side,socket);
  }
  return skin;
}
const toLocal=(root,o)=>root.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
function setPoseInRider(skin,name,p,q,scale){
  const bone=skin.bones.get(name),root=skin.rider;root.updateWorldMatrix(true,false);bone.parent.updateWorldMatrix(true,false);
  const world=new THREE.Matrix4().compose(p,q,scale||new THREE.Vector3(1,1,1)).premultiply(root.matrixWorld);
  const local=bone.parent.matrixWorld.clone().invert().multiply(world);
  local.decompose(bone.position,bone.quaternion,bone.scale);bone.updateMatrixWorld(true);
}
function segment(skin,name,a,b,scale=true){
  const r=skin.rest.get(name),direction=b.clone().sub(a),dist=direction.length();if(dist<1e-5)return;
  const old=new THREE.Vector3(0,1,0).applyQuaternion(r.q);
  const q=new THREE.Quaternion().setFromUnitVectors(old,direction.normalize()).multiply(r.q);
  setPoseInRider(skin,name,a,q,new THREE.Vector3(1,scale?dist/Math.max(.05,r.length):1,1));
}
function endPose(skin,name,point,q){
  setPoseInRider(skin,name,point,q||skin.rest.get(name).q.clone(),new THREE.Vector3(1,1,1));
}
// Fixed-length 3D two-link IK. The pole is a preferred direction, not a
// scripted elbow position: the elbow/knee lies exactly on the circle
// satisfying the real authored femur/upper-arm and shin/forearm lengths.
function rigidJoint(A,target,l1,l2,pole){
  const axis=target.clone().sub(A),d0=axis.length();
  if(d0<1e-6)axis.set(0,-1,0);else axis.multiplyScalar(1/d0);
  const d=clamp(d0,Math.abs(l1-l2)+.001,l1+l2-.0006);
  const C=A.clone().addScaledVector(axis,d);
  let p=pole.clone().addScaledVector(axis,-pole.dot(axis));
  if(p.lengthSq()<1e-8)p=new THREE.Vector3(0,0,-1).addScaledVector(axis,axis.z);
  p.normalize();
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  return {B:A.clone().addScaledVector(axis,a).addScaledVector(p,h),C,clampError:Math.abs(d-d0)};
}
const yAxis=new THREE.Vector3(0,1,0);
const eased=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function riderOrientation(skin,n,x=0,y=0,z=0){
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
  return q.multiply(skin.rest.get(n).q);
}
function orientChain(skin,n,x,y,z){
  const b=skin.bones.get(n);if(!b)return;
  skin.root.updateWorldMatrix(true,true);
  endPose(skin,n,toLocal(skin.rider,b),riderOrientation(skin,n,x,y,z));
}
// v13 bike contact rig. Keep the authored mesh, skeleton and action sampling;
// build a stable, physical seated posture and solve rigid limbs around it.
function poseCourierContact(skin,phase,legTargets,armTargets,throwing,reduced,feel){
  const root=skin.rider,acc=clamp(feel.accel||0,-9,8),brake=clamp(feel.brake||Math.max(0,-acc)/9,0,1);
  const steer=clamp(feel.steer||0,-.55,.55),roll=clamp(feel.lean||0,-.42,.42);
  const throwingSide=throwing?.lane??0,age=throwing?.age??10;
  // Look into the turn. A shoulder turn starts *before* the paper is pulled,
  // so the same hand can reach the cargo and the outside arm isn't stretched.
  const pickupTurn=age<.19?eased(age/.19):age<.33?1:age<.59?1-eased((age-.33)/.26):0;
  const releaseTwist=throwingSide*pickupTurn*(-.27);
  const centerPitch=-.46-(reduced?0:brake*.08+Math.max(0,acc)*.008+Math.abs(steer)*.055);
  const torsoRoll=reduced?0:-roll*.17,torsoYaw=(reduced?0:-steer*.45)+releaseTwist;
  for(const bone of skin.bones.values())bone.scale.setScalar(1);
  skin.root.updateWorldMatrix(true,true);
  // Pelvis remains over saddle; articulated spine distributes the crouch
  // across separate joints, instead of a rigid upright figure on a moving bike.
  orientChain(skin,'pelvis',centerPitch*.22,torsoYaw*.22,torsoRoll*.6);
  orientChain(skin,'spine',centerPitch*.88,torsoYaw*.65,torsoRoll);
  orientChain(skin,'chest',centerPitch*1.11,torsoYaw,torsoRoll);
  orientChain(skin,'neck',centerPitch*.27,(reduced?0:-steer*.23)+releaseTwist*.30,torsoRoll*.3);
  orientChain(skin,'head',centerPitch*.04,(reduced?0:-steer*.36)+releaseTwist*.2,torsoRoll*.15);
  skin.contactDiagnostics={gripError:0,pedalError:0,maxReachClamp:0,torsoPitch:centerPitch};
  // The shoe sole point is measured in the courier's original rest geometry:
  // 0.125m below and 0.07m in front of its ankle. Solve the ankle from the
  // live pedal face, including the actual foot pitch.
  for(const {side,contact,angle} of legTargets){
    const tag=side<0?'R':'L',thigh='thigh_'+tag,shin='shin_'+tag,foot='foot_'+tag;
    const A=toLocal(root,skin.bones.get(thigh));
    const fq=riderOrientation(skin,foot,reduced?0:.105*Math.cos(angle));
    const soleLocal=new THREE.Vector3(0,-.125,-.07).applyQuaternion(skin.rest.get(foot).q.clone().invert());
    const soleInRider=soleLocal.clone().applyQuaternion(fq);
    const wanted=arr(contact).sub(soleInRider);
    const solution=rigidJoint(A,wanted,skin.rest.get(thigh).length,skin.rest.get(shin).length,new THREE.Vector3(side*.13,0,-1));
    segment(skin,thigh,A,solution.B,false);segment(skin,shin,solution.B,solution.C,false);
    endPose(skin,foot,solution.C,fq);
    let sole=skin.soles?.get(side);
    if(!sole){if(!skin.soles)skin.soles=new Map();sole=new THREE.Object3D();sole.name='pedal_sole_'+side;skin.bones.get(foot).add(sole);skin.soles.set(side,sole);}
    sole.position.copy(soleLocal);
    skin.contactDiagnostics.pedalError=Math.max(skin.contactDiagnostics.pedalError,solution.C.clone().add(soleInRider).distanceTo(arr(contact)));
    skin.contactDiagnostics.maxReachClamp=Math.max(skin.contactDiagnostics.maxReachClamp,solution.clampError);
  }
  for(const {side,c,gripDirection,throwWeight=0} of armTargets){
    const tag=side<0?'R':'L',upper='upper_arm_'+tag,fore='forearm_'+tag,hand='hand_'+tag;
    const A=toLocal(root,skin.bones.get(upper)),C=arr(c),holdDirection=arr(gripDirection);
    // A deterministic bar-facing quaternion, independent of the sampled Ride
    // clip, removes fast wrist flips as the old animation mixer blended banks.
    // During throw use the actual reach direction, and smoothly blend back.
    const desired=holdDirection.clone();
    if(throwWeight>0){const reach=C.clone().sub(A).normalize();desired.lerp(reach,throwWeight).normalize();}
    const rest=skin.rest.get(hand),restDir=yAxis.clone().applyQuaternion(rest.q);
    const handQ=new THREE.Quaternion().setFromUnitVectors(restDir,desired).multiply(rest.q);
    const palmOffset=new THREE.Vector3(0,.09,0).applyQuaternion(handQ);
    const wrist=C.clone().sub(palmOffset);
    const pole=new THREE.Vector3(side*.38,-.80,.08);
    const solution=rigidJoint(A,wrist,skin.rest.get(upper).length,skin.rest.get(fore).length,pole);
    segment(skin,upper,A,solution.B,false);segment(skin,fore,solution.B,solution.C,false);
    endPose(skin,hand,solution.C,handQ);
    if(throwWeight===0)skin.contactDiagnostics.gripError=Math.max(skin.contactDiagnostics.gripError,solution.C.clone().add(palmOffset).distanceTo(C));
    skin.contactDiagnostics.maxReachClamp=Math.max(skin.contactDiagnostics.maxReachClamp,solution.clampError);
  }
  skin.root.updateWorldMatrix(true,true);
}
export function poseCourier(skin,phase,legTargets,armTargets,throwing,reduced,feel={}){
  const rideDur=skin.actions.get('Ride').getClip().duration;
  const t=wrap(-phase/(Math.PI*2),1)*rideDur;
  let throwWeight=0;
  const layers=[];
  if(throwing){throwWeight=clamp(throwing.age/.09,0,1)*clamp(((feel.contactRig ? .79 : .73)-throwing.age)/.15,0,1);
    // Legacy lane sign is bike-local; model turns 180 degrees on its saddle.
    layers.push({name:throwing.lane<0?'ThrowR':'ThrowL',time:throwing.age,weight:throwWeight,loop:false});}
  let state='Ride',weight=0;
  if(!reduced&&skin.actions.has('Brake')){
    if(feel.recover>0){state='Recover';weight=.62;}
    else if((feel.accel||0)<-2){state='Brake';weight=clamp(-feel.accel*.085,0,.67);}
    else if((feel.accel||0)>1.8){state='Accelerate';weight=clamp(feel.accel*.075,0,.55);}
    else if(Math.abs(feel.steer||0)>.04){state=feel.steer<0?'BankL':'BankR';weight=clamp(Math.abs(feel.steer)*2.1,0,.58);}
    else if((feel.speed??4)<.2){state='RideIdle';weight=.95;}
  }
  if(weight>0)layers.push({name:state,time:feel.clock??t,weight:weight*(1-throwWeight)});
  layers.push({name:'Ride',time:reduced?0:t,weight:(1-throwWeight)*(1-weight)});skin.sample(layers);
  if(feel.contactRig){poseCourierContact(skin,phase,legTargets,armTargets,throwing,reduced,feel);return;}
  // Subtle acceleration lean on the authored upper-body track. The grip and
  // pedal IK below then resolve back to the moving bicycle contact points.
  const torso=skin.bones.get('spine')||skin.bones.get('chest')||skin.bones.get('torso');
  if(torso&&!reduced)torso.rotateX(clamp((feel.accel||0)*.012,-.095,.095));
  // Disable accumulated stretch before solving constraints. These are presentation only.
  for(const bone of skin.bones.values())bone.scale.setScalar(1);
  skin.root.updateWorldMatrix(true,true);
  const root=skin.rider;
  // The blended torso/head tracks stay authored; only end effectors are constrained.
  for(const {side,hip,knee,ankle,angle} of legTargets){
    const tag=side<0?'R':'L',A=arr(hip),B=arr(knee),C=arr(ankle);
    segment(skin,'thigh_'+tag,A,B);segment(skin,'shin_'+tag,B,C);
    const q=skin.rest.get('foot_'+tag).q.clone();
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),reduced?0:.10*Math.cos(angle)));
    endPose(skin,'foot_'+tag,C,q);
  }
  for(const {side,b,c,throwingArm} of armTargets){
    const tag=side<0?'R':'L',arm=skin.bones.get('upper_arm_'+tag);
    // Retain authentic shoulder placement on the posed chest.
    const A=toLocal(root,arm),B=arr(b),C=arr(c);
    segment(skin,'upper_arm_'+tag,A,B);segment(skin,'forearm_'+tag,B,C);
    const hand=skin.bones.get('hand_'+tag),rotation=root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hand.getWorldQuaternion(new THREE.Quaternion())).normalize();
    // A palm socket (not the wrist pivot) reaches the bar, newspaper and release.
    const wrist=C.clone().sub(new THREE.Vector3(0,.09,0).applyQuaternion(rotation));
    segment(skin,'forearm_'+tag,B,wrist);
    endPose(skin,'hand_'+tag,wrist,rotation);
  }
  skin.root.updateWorldMatrix(true,true);
}
