import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {RIDER_SCALE} from '../src/v14-recovery.js';
import {bicycle,THROW_TIMING} from '../src/v09/bicycle.js';
import v13 from '../assets/characters/v13/hero/manifest.partial.json' with {type:'json'};

const buffers={};
for(const role of Object.keys(CAST_MANIFEST.assets)){
 const b=fs.readFileSync(new URL('../assets/characters/'+(role==='courier'?'v13/hero':'v05')+'/'+role+'.glb',import.meta.url));
 buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
const cast=await SkinnedCast.parse(buffers,m=>m,v13);
const v=()=>new T.Vector3(),q=()=>new T.Quaternion();
function actualGripError(bike,side){
 return bike.skin.grips.get(side).getWorldPosition(v()).distanceTo(bike.gripAnchors.get(side).getWorldPosition(v()));
}
function actualSoleError(bike,p){
 const top=bike.group.localToWorld(p.pedal.position.clone().add(new T.Vector3(0,.029,0)));
 return bike.skin.soles.get(p.side).getWorldPosition(v()).distanceTo(top);
}
function limbLengths(bike){
 const lengths=[];
 for(const tag of ['L','R'])for(const [a,b] of [['upper_arm','forearm'],['forearm','hand'],['thigh','shin'],['shin','foot']]){
  const A=bike.skin.bones.get(a+'_'+tag),B=bike.skin.bones.get(b+'_'+tag);
  lengths.push([A.getWorldPosition(v()).distanceTo(B.getWorldPosition(v())),bike.skin.rest.get(a+'_'+tag).length*RIDER_SCALE]);
 }
 return lengths;
}
test('v13 fork/handlebar/front wheel are a single mechanical pivot, rear wheel rolls independently',()=>{
 const b=bicycle(cast);
 b.pose(0,{wheelTravel:0},null,false,{speed:9,steer:0});
 const front0=b.wheels[0].getWorldPosition(v()),rear0=b.wheels[1].getWorldPosition(v()),grip0=b.gripAnchors.get(1).getWorldPosition(v());
 assert.equal(b.wheels[0].parent,b.frontAssembly);
 assert.equal(b.frontAssembly.parent,b.steeringHead);
 assert.equal(b.wheels[1].parent,b.group);
 b.pose(4,{wheelTravel:4.2},null,false,{speed:7,steer:.31,lean:-.22,accel:-4,brake:.35});
 const front1=b.wheels[0].getWorldPosition(v()),rear1=b.wheels[1].getWorldPosition(v()),grip1=b.gripAnchors.get(1).getWorldPosition(v());
 assert.ok(front1.x>front0.x+.05,'positive right steer moves the front axle right of the steering head');
 assert.ok(front1.distanceTo(front0)>.07);
 assert.ok(grip1.distanceTo(grip0)>.10,'bar follows same pivot');
 assert.ok(rear1.distanceTo(rear0)<1e-8);
 assert.equal(b.steeringHead.rotation.y,-.31);
 for(const wheel of b.wheels)assert.ok(Math.abs(wheel.rotation.x+4.2/(.55*RIDER_SCALE))<1e-9,'rotation follows actual path length, including lateral travel');
 // A stopped or paused bike must not advance its crank; the same wheelTravel
 // value wins over repeated render timestamps.
 const crank=b.gear.rotation.x;b.pose(4,{wheelTravel:4.2},null,false,{clock:100,speed:0,steer:0});
 assert.equal(b.gear.rotation.x,crank);
});

test('v13 rigid rider keeps hands on live rubber grips, feet on pedals and stable bone length over steering/braking sweep',()=>{
 const b=bicycle(cast);let grip=0,sole=0,scale=0,lengthError=0,maxWristStep=0,prevQ=new Map();
 for(let i=0;i<=360;i++){
  const clock=i/60,steer=.38*Math.sin(clock*2.4),lean=-steer*.75,accel=Math.cos(clock*3)*6,d=clock*8;
  b.group.rotation.set(.025,-steer*.6,lean);
  b.group.position.set(Math.sin(clock)*2,0,-d);
  b.pose(d,{papersRemaining:6,wheelTravel:d*1.025,x:b.group.position.x},null,false,{speed:8,steer,lean,accel,brake:Math.max(0,-accel/9),clock});
  for(const side of [-1,1]){
   grip=Math.max(grip,actualGripError(b,side));
   // quaternion in rider space: don't conflate body lean with a wrist flip
   const hand=b.skin.bones.get('hand_'+(side<0?'R':'L'));
   const localQ=b.rider.getWorldQuaternion(q()).invert().multiply(hand.getWorldQuaternion(q()));
   if(prevQ.has(side))maxWristStep=Math.max(maxWristStep,prevQ.get(side).angleTo(localQ));
   prevQ.set(side,localQ);
  }
  for(const p of b.pedals)sole=Math.max(sole,actualSoleError(b,p));
  for(const bone of b.skin.bones.values())for(const s of bone.scale.toArray())scale=Math.max(scale,Math.abs(s-1));
  for(const [actual,rest] of limbLengths(b))lengthError=Math.max(lengthError,Math.abs(actual-rest));
 }
 console.log('v13 361-frame steering/braking sweep',{maxGripErrorMetres:grip,maxSoleMarkerErrorMetres:sole,maxBoneScaleDelta:scale,maxLimbLengthErrorMetres:lengthError,maxWristStepRadians:maxWristStep});
 assert.ok(grip<.002,JSON.stringify({grip}));assert.ok(sole<.002,JSON.stringify({sole}));assert.ok(scale<.0001);
 assert.ok(lengthError<.002,JSON.stringify({lengthError}));assert.ok(maxWristStep<.04,JSON.stringify({maxWristStep}));
 // Rider isn't upright/sliding: forward seated spine and brake-specific bend.
 b.pose(0,{wheelTravel:0},null,false,{speed:8,steer:0,lean:0,accel:0,brake:0});
 const neck0=b.rider.worldToLocal(b.skin.bones.get('neck').getWorldPosition(v())),seat=b.rider.worldToLocal(b.skin.bones.get('pelvis').getWorldPosition(v()));
 const p0=b.skin.contactDiagnostics.torsoPitch;
 b.pose(0,{wheelTravel:0},null,false,{speed:3,steer:.22,lean:-.13,accel:-6,brake:.7});
 const neck1=b.rider.worldToLocal(b.skin.bones.get('neck').getWorldPosition(v()));
 assert.ok(neck0.z<seat.z-.26,'real seated forward silhouette, tilted chest over frame');
 assert.ok(neck1.z<neck0.z-.025&&b.skin.contactDiagnostics.torsoPitch<p0-.05,'braking increases actual torso flexion');
});

test('v13 both throw sides: opposite hand grips throughout, returning palm re-grips without snap and feet retain contacts',()=>{
 const b=bicycle(cast);const results=[];
 for(const side of [-1,1]){
  let ge=0,pe=0,maxMove=0,maxQuat=0,prevPos=null,prevQ=null,maxReach=0;
  for(let i=0;i<=Math.ceil(THROW_TIMING.cleanup*120);i++){
   const age=i/120,steer=.25*Math.sin(age*5),lean=-steer*.6;
   b.pose(12+age*5,{papersRemaining:5,wheelTravel:12+age*5},{lane:side,age},false,{speed:5,steer,lean,clock:age});
   ge=Math.max(ge,actualGripError(b,-side));
   for(const p of b.pedals)pe=Math.max(pe,actualSoleError(b,p));
   const palm=b.rider.worldToLocal(b.skin.grips.get(side).getWorldPosition(v()));
   const hand=b.skin.bones.get('hand_'+(side<0?'R':'L')),rot=b.rider.getWorldQuaternion(q()).invert().multiply(hand.getWorldQuaternion(q()));
   if(prevPos){maxMove=Math.max(maxMove,palm.distanceTo(prevPos));maxQuat=Math.max(maxQuat,rot.angleTo(prevQ));}
   prevPos=palm;prevQ=rot;
   maxReach=Math.max(maxReach,b.skin.contactDiagnostics.maxReachClamp);
   if(age>=THROW_TIMING.regrip)assert.ok(actualGripError(b,side)<.002,'thrower returns exactly to grip');
  }
  const maxPalmSpeed=maxMove*120;
  // The launch occurs along a continuous moving hand trajectory, not a
  // frozen wrist. Sample 1ms before/exact/after release at a stable bike pose.
  const samplePalm=age=>{
   b.pose(20,{papersRemaining:5,wheelTravel:20},{lane:side,age},false,{speed:5,steer:.14,lean:-.08,clock:age});
   return b.rider.worldToLocal(b.skin.grips.get(side).getWorldPosition(v()));
  };
  const a=samplePalm(THROW_TIMING.release-.001),at=samplePalm(THROW_TIMING.release),c=samplePalm(THROW_TIMING.release+.001);
  const vin=at.clone().sub(a).multiplyScalar(1000),vout=c.clone().sub(at).multiplyScalar(1000);
  const releaseSpeed=(vin.length()+vout.length())/2;
  assert.ok(releaseSpeed>1.2&&releaseSpeed<5);
  assert.ok(vin.distanceTo(vout)<.45,'no velocity step at paper detachment');
  results.push({side,maxOppositeGripErrorMetres:ge,maxPedalErrorMetres:pe,maxPalmSpeedMetresPerSec:maxPalmSpeed,releasePalmSpeedMetresPerSec:releaseSpeed,maxWristStepRadiansAt120Hz:maxQuat,maxReachClamp:maxReach});
  assert.ok(ge<.002,JSON.stringify({side,ge}));assert.ok(pe<.002);assert.ok(maxPalmSpeed<10.5,JSON.stringify({side,maxPalmSpeed}));
  assert.ok(maxQuat<.45,JSON.stringify({side,maxQuat}));
 }
 console.log('v13 120Hz throw/contact sweep',results);
 assert.ok(Math.abs(THROW_TIMING.release+THROW_TIMING.flight-THROW_TIMING.hide)<1e-9);
});
