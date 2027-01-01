import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import meta from '../assets/characters/v13/animals/manifest.partial.json' with {type:'json'};
import {SURFACE} from '../src/v09/stylized.js';

async function load(role) {
 const bytes=fs.readFileSync(new URL(`../assets/characters/v13/animals/${role}.glb`,import.meta.url));
 const legacy=fs.readFileSync(new URL(`../assets/characters/v10/${role}.glb`,import.meta.url));
 assert.notEqual(createHash('sha256').update(bytes).digest('hex'),createHash('sha256').update(legacy).digest('hex'));
 const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const root=g.scene,bones=new Map();let mesh;
 root.traverse(o=>{if(o.isBone)bones.set(o.name,o);if(o.isSkinnedMesh)mesh=o;});
 const mixer=new T.AnimationMixer(root),actions=new Map(g.animations.map(c=>[c.name,mixer.clipAction(c)]));
 for(const a of actions.values()){a.play();a.paused=true;a.setEffectiveWeight(0);}
 function sample(clip,phase){for(const a of actions.values())a.setEffectiveWeight(0);const a=actions.get(clip);assert.ok(a,clip);
  a.time=Math.min(a.getClip().duration-.000001,phase*a.getClip().duration);a.setEffectiveWeight(1);mixer.update(0);root.updateMatrixWorld(true);}
 root.updateMatrixWorld(true);
 return {g,root,bones,mesh,sample,actions};
}
const vec=(o)=>o.getWorldPosition(new T.Vector3());
test('v13 fresh desi animal GLBs: proportions, explicit finish masks and fully weighted 20-bone anatomy',async()=>{
 for(const role of ['dog','cow']){
  const {g,root,bones,mesh}=await load(role),m=meta[role],p=mesh.geometry.attributes.position,k=mesh.geometry.getAttribute('_finish_id');
  assert.equal(m.artRevision,'0.13');assert.equal(m.headForward,'+Z');
  assert.equal(bones.size,20);assert.ok(bones.has('jaw')&&bones.has('tail_tip')&&bones.has('head'));
  assert.equal(p.count,k.count);assert.ok(p.count>10000);
  assert.ok(mesh.geometry.index.count/3<40000);assert.equal(mesh.geometry.index.count/3,m.triangles);
  const ids=new Set();for(let i=0;i<k.count;i++){const id=k.getX(i);assert.ok(Number.isInteger(id)&&id>=0&&id<15);ids.add(id);
   const w=mesh.geometry.attributes.skinWeight;assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.0001);}
  assert.deepEqual([...ids].map(i=>Object.keys(SURFACE)[i]).sort(),m.finishMask.regions);
  const sz=new T.Box3().setFromObject(root,true).getSize(new T.Vector3());
  assert.ok(sz.z>sz.y*1.38,`${role} silhouette must be long/horizontal: ${sz.toArray()}`);
  assert.ok(sz.y>(role==='cow'?1.45:.9)&&sz.y<(role==='cow'?1.82:1.15),sz.toArray());
  assert.ok(vec(bones.get('head')).z>vec(bones.get('neck')).z+.15);
  assert.deepEqual(g.animations.map(a=>a.name),m.clips);
 }
});

test('v13 dog: authored Walk and Trot match distance-proportional grounded stance and diagonal trot',async()=>{
 const rig=await load('dog'),m=meta.dog;
 for(const gait of ['Walk','Trot']){
  const stance=m.gaitStance[gait],phases=gait==='Trot'?{FL:0,HR:0,FR:.5,HL:.5}:{FL:.25,FR:.75,HL:0,HR:.5};
  let maxY=0,maxZ=0,maxLift=0;
  for(let i=0;i<72;i++){
   const t=i/72;rig.sample(gait,t);
   for(const q of m.legs){const p=vec(rig.bones.get('foot_'+q)),A=m.legRest[q][2],f=(t+phases[q])%1;
    maxLift=Math.max(maxLift,p.y-A[1]);
    if(f<stance){maxY=Math.max(maxY,Math.abs(p.y-A[1]));maxZ=Math.max(maxZ,Math.abs(p.z-(A[2]+m.stride[gait]*(stance/2-f))));}}
  }
  console.log('v13',gait,'stance Y/Z error',maxY.toFixed(4),maxZ.toFixed(4),'swing lift',maxLift.toFixed(4));
  assert.ok(maxY<.039&&maxZ<.052&&maxLift>.035,JSON.stringify({gait,maxY,maxZ,maxLift}));
 }
});
test('v13 cow: planted feet, lowering head toward ground, continuous chewing/jaw motion',async()=>{
 const rig=await load('cow'),m=meta.cow;assert.equal(m.defaultClip,'Graze');assert.equal(m.stationary,true);
 const muzzle=rig.bones.get('head').worldToLocal(new T.Vector3(...m.muzzleRest));
 function mouth(){return rig.bones.get('head').localToWorld(muzzle.clone());}
 const feet=Object.fromEntries(m.legs.map(q=>[q,vec(rig.bones.get('foot_'+q))]));
 rig.sample('LowerHead',0);const start=mouth().y;
 rig.sample('LowerHead',.9999);const end=mouth().y;
 console.log('v13 LowerHead muzzle Y',start.toFixed(3),'->',end.toFixed(3));
 assert.ok(start>.95&&end<.25&&end>-.035&&start-end>.75);assert.ok(mouth().z>m.legRest.FL[2][2]+.34);
 let lo=5,hi=-5,zlo=5,zhi=-5,slip=0,jawChange=0;let jaw;
 for(let i=0;i<90;i++){
  rig.sample('Graze',i/90);const mp=mouth(),y=mp.y;lo=Math.min(lo,y);hi=Math.max(hi,y);zlo=Math.min(zlo,mp.z);zhi=Math.max(zhi,mp.z);
  for(const q of m.legs)slip=Math.max(slip,vec(rig.bones.get('foot_'+q)).distanceTo(feet[q]));
  const j=rig.bones.get('jaw').quaternion.clone();if(jaw)jawChange=Math.max(jawChange,jaw.angleTo(j));jaw=j;
 }
 console.log('v13 Graze muzzle min/max',lo.toFixed(3),hi.toFixed(3),'muzzle Z range',zlo.toFixed(3),zhi.toFixed(3),'foot slip',slip.toFixed(6),'jaw delta',jawChange.toFixed(3));
 assert.ok(lo>.015&&hi<.26&&hi-lo>.015&&zlo>m.legRest.FL[2][2]+.34&&slip<.00002&&jawChange>.01);
});
