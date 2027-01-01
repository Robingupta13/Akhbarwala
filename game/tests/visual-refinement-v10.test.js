import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {plantClear} from '../src/v09/foliage.js';
import {traffic} from '../src/v09/props.js';
import meta from '../assets/characters/v10/manifest.partial.json' with {type:'json'};
import hero from '../assets/characters/v09/manifest.partial.json' with {type:'json'};
const buffers={};
for(const role of Object.keys(CAST_MANIFEST.assets)){const v=role==='courier'?'v09':meta[role]?'v10':'v05';const b=fs.readFileSync(new URL('../assets/characters/'+v+'/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
test('v10 original cow/dog skin, proportion, all gait and reaction tracks, motion data',async()=>{
 const cast=await SkinnedCast.parse(buffers,m=>m,{...hero,...meta});
 for(const role of ['dog','cow']){
  const rig=cast.instantiate(role),m=meta[role];assert.equal(rig.bones.size,18);
  const bounds=new T.Box3().setFromObject(rig.root,true),sz=bounds.getSize(new T.Vector3());
  assert.ok(sz.y>(role==='cow'?1.5:.9)&&sz.y<(role==='cow'?2.0:1.25),[role,sz.y]);
  assert.ok(rig.actions.has('Walk')&&rig.actions.has('Idle')&&rig.actions.has('Alert')&&rig.actions.has('Turn')&&rig.actions.has('Yield'));
  const gaits=Object.keys(m.stride);
  for(const gait of gaits){
   const dur=rig.actions.get(gait).getClip().duration,stance=gait==='Trot'?.58:.72,phases=gait==='Trot'?{FL:0,HR:0,FR:.5,HL:.5}:{FL:.25,FR:.75,HL:0,HR:.5};
   let maxY=0,maxZ=0,maxLift=0;
   for(let i=0;i<36;i++){
    let t=i/36;rig.sample([{name:gait,time:t*dur,weight:1}]);rig.root.updateMatrixWorld(true);
    for(const q of m.legs){const p=rig.bones.get('foot_'+q).getWorldPosition(new T.Vector3()),f=(t+phases[q])%1,A=m.legRest[q][2];const lift=p.y-A[1];maxLift=Math.max(maxLift,lift);
      if(f<stance){maxY=Math.max(maxY,Math.abs(lift));maxZ=Math.max(maxZ,Math.abs(p.z-(A[2]+m.stride[gait]*(stance/2-f))));}}
   }
   console.log(role,gait,'stance error y/z',maxY.toFixed(4),maxZ.toFixed(4),'swing',maxLift.toFixed(4));
   assert.ok(maxY<.055&&maxZ<.07&&maxLift>.035,JSON.stringify({role,gait,maxY,maxZ,maxLift}));
  }
 }
});
test('world-space foliage rejects building intersection, including canopy reach',()=>{
 const tree=new T.Box3(new T.Vector3(-1,0,-1),new T.Vector3(1,4,1)),building=new T.Box3(new T.Vector3(2,0,-2),new T.Vector3(6,6,2));
 assert.equal(plantClear(tree,new T.Matrix4().makeTranslation(1.2,0,0),[building]),false);
 assert.equal(plantClear(tree,new T.Matrix4().makeTranslation(.2,0,0),[building]),true);
});
test('three wheel auto has one centered front and two rear wheels with grounded radii',()=>{
 const old=globalThis.document;
 const ctx=new Proxy({measureText:()=>({width:10})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{const a=traffic('rickshaw',0);assert.equal(a.wheels.length,3);assert.equal(a.wheels.filter(w=>w.position.x===0).length,1);for(const w of a.wheels)assert.ok(Math.abs(w.position.y-w.userData.radius)<.001);assert.ok(a.wheels[2].position.z>a.wheels[0].position.z);a.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(a.root);assert.ok(box.max.y<2.30&&box.max.y>2.0);}
 finally{globalThis.document=old;}
});
