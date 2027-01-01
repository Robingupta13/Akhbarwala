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
  static async load(urls,curve=m=>m,overrides=revised){
    const pairs=await Promise.all(Object.keys(manifest.assets).map(async role=>{
      if(!urls[role])throw Error('Missing model asset URL: '+role);
      return [role,castEntry(role,await loader.loadAsync(urls[role]),curve,overrides[role]||manifest.assets[role])];
    }));
    return new SkinnedCast(new Map(pairs));
  }
  static async parse(buffers,curve=m=>m,overrides={}){
    const pairs=await Promise.all(Object.keys(manifest.assets).map(async role=>{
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
      const base=workers.has(role)?'Work':'Idle',dt=rig.lastT===null?1:Math.max(0,t-rig.lastT);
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
export function poseCourier(skin,phase,legTargets,armTargets,throwing,reduced,feel={}){
  const rideDur=skin.actions.get('Ride').getClip().duration;
  const t=wrap(-phase/(Math.PI*2),1)*rideDur;
  let throwWeight=0;
  const layers=[];
  if(throwing){throwWeight=clamp(throwing.age/.09,0,1)*clamp((.73-throwing.age)/.13,0,1);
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
