import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {SceneView,curved} from '../src/scene.js';
import {STOPS,LANES,GameRun,HAZARDS} from '../src/core.js';

const roles=Object.keys(CAST_MANIFEST.assets),buffers={};
for(const role of roles){const b=fs.readFileSync(new URL('../assets/characters/v05/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
const cast=await SkinnedCast.parse(buffers,curved);
function skinOf(rig){let mesh;rig.root.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});return mesh;}
test('15 separately authored GLBs contain real skins, normalized vertex weights and animation clips',()=>{
 assert.equal(roles.length,15);assert.equal(CAST_MANIFEST.assets.florist.style,'sari');assert.equal(CAST_MANIFEST.assets.florist.face,'aunty');assert.equal(CAST_MANIFEST.assets.courier.style,'post');
 for(const role of roles){
  const rig=cast.instantiate(role),mesh=skinOf(rig);
  assert.ok(mesh?.isSkinnedMesh,role);assert.ok(mesh.skeleton.bones.length>=16);
  const w=mesh.geometry.attributes.skinWeight;assert.ok(w&&w.count>1000);
  let blended=0;
  for(let i=0;i<w.count;i++){const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<.0001);if(weights.filter(x=>x>.02).length>1)blended++;}
  assert.ok(blended>100,role+' must smoothly blend joints');assert.ok(mesh.geometry.index.count/3<45000,role);
  for(const clip of CAST_MANIFEST.assets[role].clips){assert.ok(rig.actions.get(clip)?.getClip().tracks.length>=30);}
 }
});
test('walk and work clips deform vertices and multiple pooled clones do not share pose state',()=>{
 const a=cast.instantiate('chai'),b=cast.instantiate('chai');const bone=a.bones.get('upper_arm_R'),other=b.bones.get('upper_arm_R');
 assert.notEqual(bone,other);const original=other.quaternion.clone();
 a.sample([{name:'Work',time:.25,weight:1}]);a.root.updateMatrixWorld(true);
 const mesh=skinOf(a),source=mesh.geometry.attributes.position;
 let index=0;const idx=mesh.skeleton.bones.findIndex(x=>x.name==='forearm_R');
 for(let i=0;i<source.count;i++)if(mesh.geometry.attributes.skinIndex.getX(i)===idx&&mesh.geometry.attributes.skinWeight.getX(i)>.8){index=i;break;}
 const p=new THREE.Vector3().fromBufferAttribute(source,index);mesh.skeleton.update();const first=mesh.applyBoneTransform(index,p.clone());
 a.sample([{name:'Work',time:.89,weight:1}]);a.root.updateMatrixWorld(true);mesh.skeleton.update();const next=mesh.applyBoneTransform(index,p.clone());
 assert.ok(first.distanceTo(next)>.005);assert.ok(other.quaternion.angleTo(original)<.000001);
 const walker=cast.instantiate('resident');walker.animateCitizen(1,{walking:true});walker.animateCitizen(2,{walking:true});const pose=walker.bones.get('thigh_L').quaternion.clone();
 walker.animateCitizen(2.3,{walking:true});assert.ok(pose.angleTo(walker.bones.get('thigh_L').quaternion)>.02);
 walker.animateCitizen(3,{walking:true,reduced:true});const reduced=walker.bones.get('thigh_L').quaternion.clone();walker.animateCitizen(4,{walking:true,reduced:true});assert.ok(reduced.angleTo(walker.bones.get('thigh_L').quaternion)<.0001);
});
test('courier uses authored riding and release clips, dog and cow select distinct authored gaits',()=>{
 const r=cast.instantiate('courier');for(const n of ['Ride','ThrowL','ThrowR'])assert.ok(r.actions.has(n));
 for(const [name,clip] of [['dog','Trot'],['cow','Walk']]){
  const a=cast.instantiate(name);a.animateAnimal(.13);const q=a.bones.get('upper_FL').quaternion.clone();a.animateAnimal(.34);assert.ok(q.angleTo(a.bones.get('upper_FL').quaternion)>.03);assert.ok(a.actions.has(clip));
 }
});
test('real skinned SceneView integration: postal rider, sari customer, grip and pedal constraints, throw and cargo',()=>{
 const prevW=globalThis.window,prevD=globalThis.document;
 const ctx={createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){}};
 globalThis.window={devicePixelRatio:1,addEventListener(){}};
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{
  const renderer={domElement:{addEventListener(){}},setClearColor(){},setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);},info:{render:{calls:0,triangles:0}}};
  const view=new SceneView({clientWidth:390,clientHeight:844,appendChild(){}},{quality:'auto',motion:false},{renderer,cast});
  assert.ok(view.player.skin.skinned);assert.equal(view.player.torso.visible,false);
  assert.equal(view.pads.find(p=>p.s.id==='florist').citizen.meta.face,'aunty');assert.ok(view.streetPeople.every(x=>x.rig.skinned));assert.ok(view.obstacles.filter(o=>o.h.animal).every(o=>o.rig.skinned));assert.ok(view.obstacles.filter(o=>o.rig?.driver).every(o=>o.rig.driver.skinned));assert.ok(view.obstacles.some(o=>o.rig?.driver?.role==='auto_driver'));
  const run=new GameRun();
  for(const d of [0,.7,2.4,4.6,7.8]){
   run.distance=d;view.update(run,.05,true);const r=view.player.rider;
   for(const leg of view.player.legs){
    const tag=leg.side<0?'R':'L',bone=view.player.skin.bones.get('foot_'+tag);
    const local=r.worldToLocal(bone.getWorldPosition(new THREE.Vector3()));
    assert.ok(Math.abs(local.y+r.position.y-leg.pedal.position.y-.18)<.015);assert.ok(Math.abs(local.z+r.position.z-leg.pedal.position.z-.09)<.015);
   }
   for(const arm of view.player.arms){
    const grip=view.player.skin.grips.get(arm.side).getWorldPosition(new THREE.Vector3()),anchor=arm.hand.getWorldPosition(new THREE.Vector3());
    assert.ok(grip.distanceTo(anchor)<.015);
   }
  }
  run.distance=STOPS[0].at-.1;run.speed=4;run.lane=run.targetLane=-1;run.x=LANES[0];assert.ok(run.deliver());view.throwPaper(run.drain().find(e=>e.type==='delivery'));
  view.update(run,.20,true);assert.ok(view.paper.visible);assert.equal(view.player.cargo.filter(x=>x.visible).length,5);
  assert.ok(view.paper.position.distanceTo(view.player.skin.grips.get(-1).getWorldPosition(new THREE.Vector3()))<.02);
  view.update(run,.2,true);assert.ok(view.throwState.launch);view.update(run,.45,true);assert.equal(view.paper.visible,false);
  view.resetEffects();assert.equal(view.player.cargo.filter(x=>x.visible).length,6);
 }finally{globalThis.window=prevW;globalThis.document=prevD;}
});
