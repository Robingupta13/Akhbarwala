import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {StudioScene,cleanMaterial} from '../src/v09/scene.js';
import {plantClear} from '../src/v09/foliage.js';
import {GameRun,STOPS,LANES} from '../src/core.js';
import overrides from '../assets/characters/v09/manifest.partial.json' with {type:'json'};
import v11 from '../assets/characters/v11/manifest.partial.json' with {type:'json'};
import v12 from '../assets/characters/v12/manifest.partial.json' with {type:'json'};
const current={...v11,...v12};
const buffers={};
for(const role of Object.keys(CAST_MANIFEST.assets)){const b=fs.readFileSync(new URL('../assets/characters/'+(role==='courier'?'v12':v11[role]?'v11':'v05')+'/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
test('v12 real assets and scene graph: winding street, skinned courier, animated traffic, paper and crate effects',async()=>{
 const cast=await SkinnedCast.parse(buffers,cleanMaterial,current);
 assert.equal(cast.entries.get('courier').meta.design,'original_v09');assert.equal(cast.entries.get('courier').meta.artRevision,'0.12');assert.equal(cast.entries.get('courier').clips.size,14);
 const prevW=globalThis.window,prevD=globalThis.document;
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:10})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.window={devicePixelRatio:1,addEventListener(){}};
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{
 const renderer={domElement:{addEventListener(){}},shadowMap:{},setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);},info:{render:{calls:0,triangles:0}}};
 const v=new StudioScene({clientWidth:390,clientHeight:844,appendChild(){}},{quality:'auto',motion:false},{renderer,cast});
 assert.ok(v.player.skin.skinned);assert.equal(v.player.skin.bones.size,19);assert.equal(v.street.garden.pool.size,14);assert.ok(v.street.garden.instances>0);const kinds=new Set();v.player.skin.model.traverse(o=>{if(o.isSkinnedMesh){const a=o.geometry.attributes.surfaceProfile;assert.ok(a);for(let i=0;i<a.count;i++)kinds.add(a.getZ(i));}});assert.ok(kinds.has(2)&&kinds.has(3),[...kinds]);assert.equal(v.pads.length,6);assert.ok(v.obstacles.filter(a=>a.h.animal).every(a=>a.rig.skinned&&a.rig.meta.revision==='0.10'));assert.ok(v.obstacles.every(a=>!a.warn));
 const g=new GameRun();for(const d of [0,16,40,60,95,165,215,280,300]){g.distance=d;v.update(g,.1,true);assert.ok(Number.isFinite(v.camera.position.x));const blockers=[...v.street.garden.blockers.values()].flat();for(const plant of v.street.garden.pool.values())for(let n=0;n<plant.count;n++){const m=new T.Matrix4();plant.getMatrixAt(n,m);assert.ok(plantClear(plant.geometry.boundingBox,m,blockers),'foliage intersects building bound at '+d);}}
 g.distance=STOPS[0].at-.1;g.speed=4;g.lane=g.targetLane=-1;g.x=LANES[0];assert.ok(g.deliver());v.throwPaper(g.drain().find(e=>e.type==='delivery'));v.update(g,.25,true);assert.ok(v.paper.visible);assert.ok(v.paper.position.distanceTo(v.player.skin.grips.get(-1).getWorldPosition(new T.Vector3()))<.03);
 v.update(g,.5,true);v.update(g,.1,true);assert.equal(v.paper.visible,false);
 v.impact({name:'crate',id:'crate-1'},g);assert.ok(v.debris.some(q=>q.m.visible));v.resetEffects();assert.ok(v.debris.every(q=>!q.m.visible));
 }finally{globalThis.window=prevW;globalThis.document=prevD;}
});
