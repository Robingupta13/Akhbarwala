import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GameRun,STOPS,LANES,HAZARDS,PINK_HAZARDS,STEP_SECONDS,RECIPIENT_SECONDS,hazardHalfWidth,hazardHalfLength,recipientLead} from '../src/core.js';
import {SkinnedCast,CAST_MANIFEST} from '../src/animation/skinned-cast.js';
import {StudioScene,cleanMaterial} from '../src/v09/scene.js';
import {nightAmount} from '../src/v15/pink-city.js';
import {newspaper} from '../src/v09/bicycle.js';
import {districtName} from '../src/v09/route.js';
import regional from '../assets/characters/v16/regional-meta.json' with {type:'json'};
import camel from '../assets/characters/v16/camel-meta.json' with {type:'json'};
import {PINK_ROLES,cityPalette,regionRole} from '../src/v16/region.js';
import art from '../assets/characters/v15/manifest.partial.json' with {type:'json'};
import hero from '../assets/characters/v13/hero/manifest.partial.json' with {type:'json'};
import animals from '../assets/characters/v13/animals/manifest.partial.json' with {type:'json'};
import v11 from '../assets/characters/v11/manifest.partial.json' with {type:'json'};
const tick=(r,n)=>{for(let i=0;i<n;i++)r.step(STEP_SECONDS);};
test('timer starts once, lasts 2.6 seconds, no auto slowdown, expiration does not consume cargo',()=>{
 const r=new GameRun();r.distance=STOPS[0].at-15;r.lane=r.targetLane=-1;r.x=LANES[0];r.speed=8.5;
 r.syncRecipientWindow();assert.equal(r.deliveryWindow.remaining,RECIPIENT_SECONDS);
 assert.equal(r.tapRecipient('wrong'),false);tick(r,60);assert.ok(r.speed>8);assert.ok(r.deliveryWindow.remaining>1.5&&r.deliveryWindow.remaining<1.7);
 r.pause();const rem=r.deliveryWindow.remaining;tick(r,60);assert.equal(r.deliveryWindow.remaining,rem);r.resume();tick(r,100);
 assert.equal(r.papersRemaining,6);assert.equal(r.completed.size,0);assert.equal(r.drain().filter(e=>e.type==='miss').length,1);assert.equal(r.tapRecipient('chai'),false);
});
test('timer accepts only intended same-side person, landing defers score, paper is thin',()=>{
 const r=new GameRun();r.distance=STOPS[0].at-18;r.speed=10;r.syncRecipientWindow();
 assert.equal(r.tapRecipient('chai'),false);r.lane=r.targetLane=-1;r.x=LANES[0];tick(r,45);assert.ok(r.tapRecipient('chai'));assert.equal(r.papersRemaining,6);tick(r,24);assert.equal(r.completed.size,0);tick(r,65);assert.equal(r.completed.size,1);
 const size=new T.Box3().setFromObject(newspaper()).getSize(new T.Vector3());assert.ok(size.y<.025&&size.x>.4&&size.z>.35);
});
export function playRoute(level){
 const r=new GameRun({level}),events=[],peaks=[0,0,0];
 for(let i=0;i<10800&&r.state==='playing';i++){
  const n=r.nextStop;if(!n)break;const desired=n.lane;
  const blocked=(l,seconds=1.55)=>r.hazards.some(h=>{if(h.animal)return false;const m=r.hazardMotion(h);return m.delta>=-hazardHalfLength(h)-1&&m.delta<=r.speed*seconds*(1+(h.approach||0))+hazardHalfLength(h)&&Math.abs(m.x-LANES[l+1])<hazardHalfWidth(h)+.28;});
  let target=desired;
  if(r.opportunity&&r.deliveryWindow&&(r.deliveryWindow.elapsed>=.67||blocked(desired)||r.deliveryWindow.remaining<.6))r.tapRecipient(n.id);
  if(blocked(r.lane,.8))target=[-1,0,1].filter(l=>Math.abs(l-r.lane)===1&&!blocked(l,1.2)).sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired))[0]??r.lane;
  else if(r.lane!==desired){const step=r.lane+Math.sign(desired-r.lane);target=blocked(step,1.6)||blocked(r.lane,.3)?r.lane:step;}
  if(!r.moveTime&&r.lane!==target)r.laneShift(Math.sign(target-r.lane));r.step(STEP_SECONDS);events.push(...r.drain());peaks[r.difficulty.tier]=Math.max(peaks[r.difficulty.tier],r.speed);
 }
 return {r,events,peaks};
}
for(const level of ['dilli','pink'])test('complete live timed route at 60Hz: '+level,()=>{
 const {r,events,peaks}=playRoute(level);assert.ok(r.result.complete);assert.equal(r.result.count,6);assert.ok(r.clock<90);assert.ok(r.result.hardHits===0);assert.ok(r.result.perfect>=3);assert.ok(Math.max(...peaks)>11);assert.equal(events.filter(e=>e.type==='delivery').length,6);assert.equal(r.result.xp,r.result.baseXP+r.result.medalXP);console.log(level,r.clock.toFixed(2),r.result.score,r.result.perfect);
});
test('route identities, regional hazards, camel safety and independent day/night setting',()=>{
 assert.notEqual(districtName(0,'pink'),districtName(0,'dilli'));assert.ok(PINK_HAZARDS.some(h=>h.type==='camel'));assert.ok(!PINK_HAZARDS.some(h=>h.type==='cow'));assert.ok(HAZARDS.some(h=>h.type==='cow'));for(const type of ['pottery','textilecart','camelbarrier'])assert.ok(PINK_HAZARDS.some(h=>h.type===type));assert.equal(nightAmount('day',90),0);assert.equal(nightAmount('night',0),1);assert.equal(nightAmount('cycle',90),1);assert.ok(nightAmount('cycle',180)<.001);
 const r=new GameRun({level:'pink'}),h=r.hazards.find(h=>h.type==='camel');r.hazards=[h];r.distance=h.at-h.crossLead;r.lane=r.targetLane=0;r.x=0;const start=r.hazardMotion(h);tick(r,120);const walk=r.hazardMotion(h);assert.ok(walk.crossing);assert.ok(walk.travel>start.travel);assert.equal(r.hardHits,0);assert.ok(r.hazardMotion(h).active);

});
test('actual GLBs parse and Pink City scene uses pagdis, camel and sweet shop; timer projects in both screen sizes',async()=>{
 const overrides={...v11,...hero,...animals,...art,...regional,camel},buffers={};
 for(const role of [...new Set(['courier','dog','camel',...Object.keys(regional)])]){const folder=regional[role]||role==='camel'?'v16':art[role]?'v15':role==='courier'?'v13/hero':animals[role]?'v13/animals':'v05';const b=fs.readFileSync(new URL('../assets/characters/'+folder+'/'+role+'.glb',import.meta.url));buffers[role]=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
 const cast=await SkinnedCast.parse(buffers,cleanMaterial,overrides);
 assert.ok(cast.entries.get('camel').clips.has('Idle'));assert.ok(cast.entries.get('camel').clips.has('Walk'));assert.ok(art.cow.bodyWidthM>art.cow.previousBodyWidthM);
 const prevW=globalThis.window,prevD=globalThis.document;
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:10})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.window={devicePixelRatio:1,addEventListener(){}};globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{
 const renderer={domElement:{addEventListener(){}},shadowMap:{},setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);},info:{render:{calls:0,triangles:0}}};
 const settings={quality:'auto',motion:false,level:'pink',lighting:'day'},v=new StudioScene({clientWidth:390,clientHeight:844,appendChild(){}},settings,{renderer,cast});
 assert.ok(v.pads.every(p=>p.citizen.role.startsWith('pink_')));assert.ok(v.streetPeople.every(p=>p.rig.role.startsWith('pink_')));assert.ok(v.marketPeople.every(p=>p.rig.role.startsWith('pink_')));assert.ok(v.walkers.every(p=>p.role.startsWith('pink_')));assert.ok(v.obstacles.filter(o=>o.rig?.driver).every(o=>o.rig.driver.role.startsWith('pink_')));assert.ok(PINK_ROLES.every(r=>cast.entries.has(regionRole('pink',r))));assert.ok(v.obstacles.some(o=>o.rig?.role==='camel'));assert.equal(v.street.level,'pink');
 const g=new GameRun({level:'pink'});g.distance=19;g.lane=g.targetLane=-1;g.x=LANES[0];g.syncRecipientWindow();v.update(g,0,true);
 assert.ok(v.recipientTarget(g)?.id==='chai');assert.equal(v.night,0);assert.equal(v.dome.material.uniforms.top.value.getHex(),cityPalette('pink').top[0]);settings.lighting='night';v.update(g,0,true);assert.equal(v.night,1);assert.ok(v.sun.intensity<1);assert.ok(v.lamps.every(l=>l.intensity>0));
 v.scatterPapers({count:4,side:1,distance:g.distance,x:g.x});assert.equal(v.scattered.filter(q=>q.mesh.visible).length,4);v.update(g,.1,true);assert.ok(v.scattered[0].age>.09);v.resetEffects();assert.ok(v.scattered.every(q=>!q.mesh.visible));
 for(const d of [42,110,176,232]){g.distance=d;v.update(g,0,true);assert.ok(Number.isFinite(v.camera.position.x));}
 }finally{globalThis.window=prevW;globalThis.document=prevD;}
});
