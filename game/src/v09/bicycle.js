import * as T from 'three';
import {P,piece,rod,bake,mat,rnd,skinSurface} from './materials.js';
import {tiedPapers} from './street-art.js';
import {attachCourier,poseCourier} from '../animation/skinned-cast.js';
import {smooth,blend3} from '../animation/motion.js';
import {cadence,frame} from './route.js';
import {STOPS,LANES} from '../core.js';
import {RIDER_SCALE,crashPose} from '../v14-recovery.js';
const PI=Math.PI;
export const THROW_TIMING=Object.freeze({pickup:.19,windup:.32,release:.43,followThrough:.59,regrip:.79,flight:.39,hide:.82,cleanup:.84});
// Cubic Hermite through the actual release key: the throwing hand is still
// moving when the paper leaves it; each side of the release has the same
// tangent, rather than easing to a stop before a detached projectile begins.
const throwHermite=(a,b,va,vb,t,seconds)=>{
 const t2=t*t,t3=t2*t;
 return a.map((p,i)=>(2*t3-3*t2+1)*p+(-2*t3+3*t2)*b[i]+(t3-2*t2+t)*va[i]*seconds+(t3-t2)*vb[i]*seconds);
};
const GREEN=0x183f34,STEEL=0xb3bcb5,DARK=0x273437,BRASS=0xd8b25b;
function staticWheel(g,z){const w=new T.Group();w.position.set(0,.55,z);g.add(w);
 const tire=new T.Mesh(new T.TorusGeometry(.498,.052,14,48),mat(DARK,.92,0,'rubber'));tire.rotation.y=PI/2;w.add(tire);
 const rim=new T.Mesh(new T.TorusGeometry(.45,.017,10,48),mat(STEEL,.32,.65,'metal'));rim.rotation.y=PI/2;w.add(rim);
 for(let i=0;i<24;i++){const a=i*PI/12,aa=a+(i%2?-.15:.15);rod(w,STEEL,[(i%2?1:-1)*.072,.026*Math.cos(aa),.026*Math.sin(aa)],[0,.447*Math.cos(a),.447*Math.sin(a)],.0078,'metal');}piece(w,'cyl',0x697c78,0,0,0,.14,.18,.14,0,0,PI/2);
 bake(w);return w;
}
function fender(g,z){
 const geo=new T.TorusGeometry(.561,.028,12,48,PI*1.07),m=new T.Mesh(geo,mat(GREEN,.44,.12,'paint'));m.rotation.y=PI/2;m.rotation.x=-.03;m.position.set(0,.55,z);g.add(m);
 for(const side of [-1,1])rod(g,STEEL,[side*.045,.55,z],[side*.044,.93,z+.35],.012);
}
function makePaper(g){
 // Folded newspaper: thin layered pages, returned edges and ink on the skin.
 const curve=(x,z)=>.004*Math.pow(x/.29,4)+.002*Math.sin(z*12);
 const patch=(x0,x1,z0,z1,y,color)=>{const pos=[],idx=[],nx=8,nz=5;for(let k=0;k<=nz;k++)for(let j=0;j<=nx;j++){const x=x0+(x1-x0)*j/nx,z=z0+(z1-z0)*k/nz;pos.push(x,y+curve(x,z),z);}for(let k=0;k<nz;k++)for(let j=0;j<nx;j++){const i=k*(nx+1)+j;idx.push(i,i+nx+1,i+1,i+1,i+nx+1,i+nx+2,i,i+1,i+nx+1,i+1,i+nx+2,i+nx+1);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:pos.length/3},()=>[0,1,0]).flat(),3));g.add(new T.Mesh(geo,mat(color,.88,0,'paper')));};
 for(let i=0;i<3;i++)patch(-.29,.29,-.25,.25,.003+i*.003,i%2?0xe9ddbc:0xffedce);
 patch(-.25,.25,-.22,-.17,.010,0x314d54);patch(-.25,.25,-.15,-.137,.010,0xae4941);
 for(let k=0;k<9;k++)for(let col=0;col<3;col++)patch(-.25+col*.172,-.10+col*.172,-.10+k*.031,-.092+k*.031,.0103,0x8c8a78);
 return bake(g);
}
export function bicycle(cast){
 const group=new T.Group(),chassis=new T.Group();group.add(chassis);group.scale.setScalar(RIDER_SCALE);
 // A real steering assembly: fork, front mudguard, lamp, handlebar and
 // front axle all turn about the same steering-head hinge. The rear wheel,
 // chain and cargo remain on the chassis. No sideways-rotating loose wheel.
 const steeringHead=new T.Group();steeringHead.name='steering_head';steeringHead.position.set(0,1.12,-.60);group.add(steeringHead);
 const frontAssembly=new T.Group();frontAssembly.position.set(0,-1.12,.60);steeringHead.add(frontAssembly);
 const wheels=[staticWheel(frontAssembly,-.88),staticWheel(group,.88)];fender(frontAssembly,-.88);fender(chassis,.88);
 wheels[0].name='front_rolling_wheel';wheels[1].name='rear_rolling_wheel';
 const gripAnchors=new Map();
 const BB=[0,.54,.13],SEAT=[0,1.09,.21],FT=[0,1.15,-.60];
 for(const k of [-1,1]){
  let x=k*.07;rod(chassis,GREEN,[x,.55,.88],[x,1.09,.21],.036);rod(chassis,GREEN,[x,.55,.88],[x,.54,.13],.034);rod(frontAssembly,GREEN,[x,.55,-.88],[x,1.15,-.60],.04);
 }
 rod(chassis,GREEN,BB,SEAT,.057);rod(chassis,GREEN,BB,FT,.057);rod(chassis,GREEN,SEAT,FT,.045);rod(chassis,GREEN,[0,1.01,.20],[0,1.05,-.60],.033);
 rod(chassis,BRASS,[0,1.095,.11],[0,1.135,-.40],.044);piece(chassis,'round',GREEN,.105,.54,.49,.14,.28,.95);piece(chassis,'round',BRASS,.183,.55,.49,.018,.064,.72);
 const handleGeo=frontAssembly;
 rod(handleGeo,STEEL,[0,1.12,-.60],[0,1.38,-.69],.036);
 for(const k of [-1,1]){rod(handleGeo,STEEL,[0,1.38,-.69],[k*.30,1.385,-.71],.032);rod(handleGeo,STEEL,[k*.30,1.385,-.71],[k*.49,1.43,-.41],.034);rod(handleGeo,DARK,[k*.38,1.40,-.51],[k*.57,1.44,-.35],.044);rod(handleGeo,STEEL,[k*.44,1.42,-.45],[k*.54,1.39,-.61],.015);
  const anchor=new T.Object3D();anchor.name='bar_contact_'+k;anchor.position.set(k*.475,1.42,-.43);frontAssembly.add(anchor);gripAnchors.set(k,anchor);}
 // Keep moving wheel geometry separate from the fork/chassis batch.
 const forkSkin=new T.Group();frontAssembly.add(forkSkin);
 for(const child of [...frontAssembly.children])if(child.isMesh)forkSkin.attach(child);

 piece(chassis,'round',0x69482d,0,1.18,.20,.37,.11,.43);for(let k of [-1,1])piece(chassis,'cyl',STEEL,k*.10,1.10,.25,.062,.15,.062);
 piece(forkSkin,'sphere',0x849a95,0,1.12,-.90,.31,.30,.24);piece(forkSkin,'sphere',0xffe5a3,0,1.13,-1.013,.24,.22,.069);
 piece(chassis,'round',0xb83f38,0,.96,1.34,.21,.15,.07);
 piece(forkSkin,'cyl',BRASS,.35,1.50,-.64,.12,.09,.12);
 for(const k of [-1,1]){rod(chassis,GREEN,[k*.32,1.022,.48],[k*.32,1.022,1.28],.043);rod(chassis,GREEN,[k*.12,.55,.88],[k*.31,1.022,1.17],.034);}
 for(let k=0;k<7;k++)rod(chassis,STEEL,[-.32,1.03,.52+k*.112],[.32,1.03,.52+k*.112],.022);
 // Roadster design: curved brake cables, saddle spring, polished frame
 // accents, traditional bell, chain drive and separate rear reflector.
 for(let k of [-1,1]){const path=new T.CatmullRomCurve3([new T.Vector3(k*.43,1.41,-.50),new T.Vector3(k*.21,1.36,-.83),new T.Vector3(k*.11,1.08,-.94),new T.Vector3(k*.16,.72,-.91)]);forkSkin.add(new T.Mesh(new T.TubeGeometry(path,18,.011,7,false),mat(DARK,.92,0,'rubber')));
 const spring=[];for(let j=0;j<29;j++){let a=j*PI/6;spring.push(new T.Vector3(k*.095+Math.cos(a)*.039,1.09+j*.0034,.25+Math.sin(a)*.039));}chassis.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spring),28,.010,5,false),mat(STEEL,.32,.70,'metal')));}
 rod(chassis,0x7a8b85,[.18,.59,.1],[.18,.59,.86],.018,'metal');rod(chassis,0x7a8b85,[.18,.49,.1],[.18,.49,.86],.018,'metal');
 rod(chassis,0x435c54,[-.11,.68,.64],[-.27,.16,.91],.030,'metal');
 piece(chassis,'round',0xbe4037,0,.94,1.38,.25,.18,.08,0,0,0,'paint');piece(chassis,'round',0xf79051,0,.95,1.427,.18,.12,.02,0,0,0,'glass');
 for(let k of [-1,1])piece(chassis,'round',0xe0bf65,k*.061,1.08,-.20,.027,.042,.52,0,0,0,'metal');
 chassis.traverse(o=>{if(o.isMesh){const hex=o.material.color?.getHex();if(hex===GREEN)skinSurface(o,'paint');if(hex===STEEL)skinSurface(o,'metal');if(hex===DARK)skinSurface(o,'rubber');}});
 bake(chassis);bake(forkSkin);
 const bundles=[];for(let i=0;i<STOPS.length;i++){const q=makePaper(new T.Group());q.position.set(0,1.073+i*.019,.91);q.rotation.y=(i%2-.5)*.08;group.add(q);bundles.push(q);}
 const twine=new T.Group();group.add(twine);for(const xx of [-.15,.15]){piece(twine,'box',0x9a704a,xx,1.09,.91,.031,.036,.55);}
 const gear=new T.Group();gear.position.set(...BB);group.add(gear);const ring=new T.Mesh(new T.TorusGeometry(.135,.021,6,24),mat(STEEL,.45,.35));ring.rotation.y=PI/2;gear.add(ring);piece(gear,'cyl',STEEL,0,0,0,.14,.22,.14,0,0,PI/2);bake(gear);
 const pedals=[];for(const side of [-1,1]){const crank=rod(group,STEEL,[side*.13,.54,.13],[side*.29,.72,.13],.031);const pedal=piece(group,'round',DARK,side*.29,.72,.13,.25,.058,.16);pedals.push({side,crank,pedal});}
 const rider=new T.Group();rider.position.set(0,1.19,.18);group.add(rider);
 const skin=attachCourier(cast,rider);
 const positionRod=(o,A,B)=>{const a=new T.Vector3(...A),b=new T.Vector3(...B),v=b.clone().sub(a);o.position.copy(a.add(b).multiplyScalar(.5));o.scale.y=v.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());};
 const reset=()=>{rider.position.set(0,1.19,.18);rider.rotation.set(0,0,0);for(const b of bundles)b.visible=true;bikeTravel=0;lastD=null;lastX=0;};
 let bikeTravel=0,lastD=null,lastX=0;
 const localPoint=o=>rider.worldToLocal(o.getWorldPosition(new T.Vector3()));
 const gripDirections=new Map();
 for(const side of [-1,1]){
  // Palm sits over the rubber handgrip, palm long-axis forward and down.
  // Crucially this is not the animated wrist quaternion from the Ride clip.
  gripDirections.set(side,new T.Vector3(side*.06,-.46,-.886).normalize());
 }
 const pose=(d,run,throwing,reduced,feel={})=>{
  // Fixed-step simulation supplies wheelTravel. The distance-delta fallback is
  // for historical callers/replays, and never uses wall-clock sinusoids.
  rider.position.set(0,1.19,.18);rider.rotation.set(0,0,0);
  const xx=run?.x??0;
  if(Number.isFinite(run?.wheelTravel))bikeTravel=run.wheelTravel;
  else if(lastD===null||d<lastD-.001||d-lastD>20)bikeTravel=d;
  else bikeTravel+=Math.hypot(d-lastD,xx-lastX);
  lastD=d;lastX=xx;
  const phase=cadence(bikeTravel);
  for(const wheel of wheels)wheel.rotation.x=-bikeTravel/(.55*RIDER_SCALE);
  // Abstract positive steering means right. With local forward -Z, positive
  // steering is negative right-handed yaw around the steering-head axis.
  const steering=-(feel.steer||0)*(reduced?.55:1);
  steeringHead.rotation.y=steering;gear.rotation.x=phase;
  group.updateWorldMatrix(true,true);
  const legTargets=[],armTargets=[];
  for(const {side,crank,pedal} of pedals){
   const a=phase+(side===1?PI:0),py=.54+.17*Math.sin(a),pz=.13+.17*Math.cos(a);
   const target=[side*.29,py,pz];positionRod(crank,[side*.13,.54,.13],target);pedal.position.set(...target);
   // Use the actual upper face of the pedal, not a detached scripted ankle.
   const contact=rider.worldToLocal(group.localToWorld(new T.Vector3(side*.29,py+.029,pz)));
   legTargets.push({side,contact:contact.toArray(),angle:a});
  }
  for(const side of [-1,1]){
   const anchor=gripAnchors.get(side),neutral=localPoint(anchor);
   const dir=gripDirections.get(side).clone().applyAxisAngle(new T.Vector3(0,1,0),steering);
   let c=neutral.toArray(),throwWeight=0;
   if(throwing?.lane===side&&throwing.age<THROW_TIMING.regrip){
    const age=throwing.age,pickupY=1.08+(run?.papersRemaining??5)*.019-rider.position.y+.04;
    // Reach the front corner of the paper bundle, then wind up at chest height,
    // extend sideways, follow through, and smoothly re-grip. The pickup/launch
    // window matches the scene's actual newspaper attachment.
    const pickup=[side*.29,pickupY,.46],windup=[side*.51,.60,.16],release=[side*.90,.62,-.34],through=[side*.72,.32,-.44];
    const t=THROW_TIMING,zero=[0,0,0], releaseVelocity=through.map((p,i)=>(p-windup[i])/(t.followThrough-t.windup));
    if(age<t.pickup){throwWeight=smooth(age/t.pickup);c=blend3(c,pickup,throwWeight);}
    else if(age<t.windup){throwWeight=1;c=blend3(pickup,windup,smooth((age-t.pickup)/(t.windup-t.pickup)));}
    else if(age<t.release){throwWeight=1;c=throwHermite(windup,release,zero,releaseVelocity,(age-t.windup)/(t.release-t.windup),t.release-t.windup);}
    else if(age<t.followThrough){throwWeight=1;c=throwHermite(release,through,releaseVelocity,zero,(age-t.release)/(t.followThrough-t.release),t.followThrough-t.release);}
    else {throwWeight=1-smooth((age-t.followThrough)/(t.regrip-t.followThrough));c=blend3(through,c,1-throwWeight);}
   }
   armTargets.push({side,c,gripDirection:dir.toArray(),throwWeight,throwingArm:throwWeight>0,anchor:neutral.toArray()});
  }
  poseCourier(skin,phase,legTargets,armTargets,throwing,reduced,{...feel,contactRig:true,steering});
  const n=Math.min(STOPS.length,(run?.papersRemaining??STOPS.length)+(run?.pendingDelivery?(run.clock-run.pendingDelivery.started>=THROW_TIMING.pickup?-1:0):(throwing&&!throwing.staged&&throwing.age<THROW_TIMING.pickup?1:0)));
  for(let i=0;i<bundles.length;i++)bundles[i].visible=i<n;
  twine.position.y=Math.max(0,n-1)*.019+.012;twine.visible=n>0;
 };
 const poseCrash=(d,run,reduced,feel)=>{
  const c=run.crash,f=crashPose(c.age,c.duration,c.side);
  // Pose the mounted rig first so the contact pose is preserved at both endpoints.
  pose(d,run,null,reduced,feel);
  if(f.blend>0){
    const posed=new Map([...skin.bones].map(([n,b])=>[n,{p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}]));
    skin.sample([{name:'Idle',time:.35,weight:1}]);
    const fold=f.phase==='down'?1:f.phase==='get-up'?.72:f.phase==='fall'?.55:.28;
    for(const side of ['L','R']){
      skin.bones.get('thigh_'+side)?.rotateX(-.60*fold);skin.bones.get('shin_'+side)?.rotateX(1.05*fold);
      skin.bones.get('upper_arm_'+side)?.rotateZ((side==='L'?1:-1)*.70*fold);
      skin.bones.get('forearm_'+side)?.rotateX(-.80*fold);
    }
    skin.bones.get('spine')?.rotateX(-.34*fold);
    for(const [n,b] of skin.bones){const q=posed.get(n);b.position.lerp(q.p,1-f.blend);b.quaternion.slerp(q.q,1-f.blend);b.scale.lerp(q.s,1-f.blend);}
  }
  const roll=f.bikeRoll;group.rotation.z=roll;group.rotation.x+=f.bikePitch;
  // Rider transform expressed in unbanked route coordinates so torso and
  // bicycle move independently. Keep the axle above the ground as it tips.
  const lift=.12*Math.abs(Math.sin(roll));group.position.y+=lift;
  rider.position.set(f.bodyX,f.bodyY-lift/RIDER_SCALE,.18+f.bodyZ).applyAxisAngle(new T.Vector3(0,0,1),-roll);
  rider.rotation.z=f.bodyRoll-roll;rider.rotation.x=f.bodyPitch;
  rider.updateWorldMatrix(true,true);
  return f;
 };
 return {group,wheels,gear,rider,skin,cargo:bundles,pedals,steeringHead,frontAssembly,gripAnchors,pose,poseCrash,reset};
}
export function newspaper(){const g=makePaper(new T.Group());g.scale.setScalar(.85);return g;}
