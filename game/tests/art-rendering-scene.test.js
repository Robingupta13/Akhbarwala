import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {StudioScene,cleanMaterial} from '../src/v09/scene.js';
import {frame} from '../src/v09/route.js';
import {plantClear} from '../src/v09/foliage.js';
import {GameRun,STOPS,LANES,HAZARDS} from '../src/core.js';
import overrides from '../assets/characters/v09/manifest.partial.json' with {type:'json'};
import v11 from '../assets/characters/v11/manifest.partial.json' with {type:'json'};
import hero from '../assets/characters/v13/hero/manifest.partial.json' with {type:'json'};
import animals from '../assets/characters/v13/animals/manifest.partial.json' with {type:'json'};
const current={...v11,...hero,...animals};
const buffers={};
for(const role of Object.keys(CAST_MANIFEST.assets)){const b=fs.readFileSync(new URL('../assets/characters/'+(role==='courier'?'v13/hero':animals[role]?'v13/animals':'v05')+'/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
test('v13 real assets and scene graph: winding street, skinned courier, animated traffic, paper and crate effects',async()=>{
 const cast=await SkinnedCast.parse(buffers,cleanMaterial,current);
 assert.equal(cast.entries.get('courier').meta.design,'original_v09');assert.equal(cast.entries.get('courier').meta.artRevision,'0.13');assert.equal(cast.entries.get('courier').clips.size,14);
 const prevW=globalThis.window,prevD=globalThis.document;
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:10})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.window={devicePixelRatio:1,addEventListener(){}};
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{
 const renderer={domElement:{addEventListener(){}},shadowMap:{},setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);},info:{render:{calls:0,triangles:0}}};
 const v=new StudioScene({clientWidth:390,clientHeight:844,appendChild(){}},{quality:'auto',motion:false},{renderer,cast});
 assert.ok(v.player.skin.skinned);assert.equal(v.player.skin.bones.size,19);assert.equal(v.street.garden.pool.size,14);assert.ok(v.street.garden.instances>0);const kinds=new Set();v.player.skin.model.traverse(o=>{if(o.isSkinnedMesh){const a=o.geometry.attributes.surfaceProfile;assert.ok(a);for(let i=0;i<a.count;i++)kinds.add(a.getZ(i));}});assert.ok(kinds.has(2)&&kinds.has(3),[...kinds]);assert.equal(v.pads.length,6);assert.ok(v.obstacles.filter(a=>a.h.animal).every(a=>a.rig.skinned&&a.rig.meta.revision==='0.13'));assert.ok(v.obstacles.every(a=>!a.warn));
 const g=new GameRun();for(const d of [0,16,40,60,95,165,215,280,300]){g.distance=d;v.update(g,.1,true);assert.ok(Number.isFinite(v.camera.position.x));const blockers=[...v.street.garden.blockers.values()].flat();for(const plant of v.street.garden.pool.values())for(let n=0;n<plant.count;n++){const m=new T.Matrix4();plant.getMatrixAt(n,m);assert.ok(plantClear(plant.geometry.boundingBox,m,blockers),'foliage intersects building bound at '+d);}}
 // Core/renderer use the exact same positions and yaw for cow/dog motion,
 // even when the rider is stationary and the dog crossing clock advances.
 const dog=HAZARDS.find(h=>h.type==='dog'),cow=HAZARDS.find(h=>h.type==='cow');
 g.distance=dog.at-15;g.clock=10;g.dogCrossings.set('0:'+dog.id,9);v.update(g,.1,true);
 let dm=g.hazardMotion(dog),obj=v.obstacles.find(o=>o.h.id===dog.id),f=frame(g.distance+dm.delta,dm.x,0);
 assert.ok(obj.g.position.distanceTo(new T.Vector3(f.x,f.y,f.z))<.001);assert.ok(Math.abs(obj.g.rotation.y-(f.yaw+dm.heading))<.001);
 const dogBefore=obj.g.position.clone();g.clock+=.35;v.update(g,.1,true);assert.ok(obj.g.position.distanceTo(dogBefore)>.20);
 g.distance=cow.at-15;const co=v.obstacles.find(o=>o.h.id===cow.id);v.update(g,.1,true);const frozen=co.g.position.clone();g.clock+=1;v.update(g,.1,true);assert.ok(co.g.position.distanceTo(frozen)<.001);
 // Actual recipient projection: left/right targets in both mobile and desktop.
 for(const size of [[390,844],[1280,720]]){
   v.width=size[0];v.height=size[1];
   for(const stop of STOPS){const r=new GameRun();for(const prev of STOPS.slice(0,STOPS.indexOf(stop)))r.completed.add(prev.id);
    r.distance=stop.at-2.1;r.speed=4;r.lane=r.targetLane=stop.lane;r.x=LANES[stop.lane+1];r.syncRecipientWindow();v.follow.reset();v.update(r,.1,true);
    const rect=v.recipientTarget(r);assert.ok(rect?.id===stop.id,JSON.stringify({stop:stop.id,size,rect}));assert.ok(rect.left>=0&&rect.top>=0&&rect.width>=16&&rect.height>=16);
   }
 }
 v.width=390;v.height=844;v.follow.reset();
 g.distance=STOPS[0].at-.1;g.speed=4;g.lane=g.targetLane=-1;g.x=LANES[0];assert.ok(g.deliver());v.throwPaper(g.drain().find(e=>e.type==='delivery'));v.update(g,.25,true);assert.ok(v.paper.visible);assert.ok(v.paper.position.distanceTo(v.player.skin.grips.get(-1).getWorldPosition(new T.Vector3()))<.03);
 v.update(g,.5,true);v.update(g,.1,true);assert.equal(v.paper.visible,false);
 v.impact({name:'crate',id:'crate-1'},g);assert.ok(v.debris.some(q=>q.m.visible));v.resetEffects();assert.ok(v.debris.every(q=>!q.m.visible));
 }finally{globalThis.window=prevW;globalThis.document=prevD;}
});
