import test from 'node:test';
import assert from 'node:assert/strict';
import {GameRun,STOPS,LANES,HAZARDS,STEP_SECONDS} from '../src/core.js';
import {crashPose,CRASH_TIMING,DELIVERY_TIMING,RIDER_SCALE,ADULT_HEIGHTS,heightScale,targetRect} from '../src/v14-recovery.js';
const tick=(r,s)=>{for(let t=0;t<s;t+=STEP_SECONDS)r.step(STEP_SECONDS);};
function atStop(index=0){const r=new GameRun({restartOnCrash:false});for(const s of STOPS.slice(0,index))r.completed.add(s.id);const s=STOPS[index];r.distance=s.at-1.9;r.x=LANES[s.lane+1];r.lane=r.targetLane=s.lane;r.speed=3;return r;}
test('v14 select actual recipient, never wrong person, no score until arrival, exactly one paper',()=>{
 for(const i of [0,1]){const r=atStop(i),s=STOPS[i],papers=r.papersRemaining;
  assert.equal(r.tapRecipient('wrong-person'),false);assert.equal(r.tapRecipient(undefined),false);
  assert.equal(r.tapRecipient(s.id),true);assert.equal(r.tapRecipient(s.id),false);assert.equal(r.papersRemaining,papers);
  assert.ok(r.drain().some(e=>e.type==='throw'));tick(r,.4);assert.equal(r.papersRemaining,papers);
  tick(r,.5);assert.equal(r.papersRemaining,papers-1);assert.equal(r.drain().filter(e=>e.type==='delivery').length,1);assert.equal(r.tapRecipient(s.id),false);
 }
});
test('v14 incorrect lane rejects correct recipient',()=>{const r=atStop();r.lane=r.targetLane=0;r.x=0;assert.equal(r.tapRecipient(STOPS[0].id),false);});
test('v14 pre-release crash returns paper; post-release crash completes exactly once',()=>{
 for(const after of [false,true]){const r=atStop();const id=STOPS[0].id;assert.ok(r.tapRecipient(id));tick(r,after?.48:.1);r.beginCrash({hard:true},-1);
  assert.equal(r.laneShift(1),false);assert.equal(r.tapRecipient(id),false);const d=r.distance;tick(r,1);assert.equal(r.distance,d);
  const events=r.drain();assert.equal(events.some(e=>e.type==='throwCancelled'),!after);assert.equal(r.completed.has(id),after);
  tick(r,1.8);assert.equal(r.crash,null);assert.ok(r.drain().some(e=>e.type==='recovered'));assert.ok(r.speed>=0);
 }
});
test('v14 physical obstacle hit enters fall, locks progression, recovers safely',()=>{
 for(const hard of [true,false]){const h=HAZARDS.find(h=>h.hard===hard&&!h.approach&&!h.animal);const r=new GameRun({restartOnCrash:false});r.distance=h.at-.3;r.lane=r.targetLane=h.lane;r.x=LANES[h.lane+1];r.speed=8;tick(r,.05);assert.ok(r.crash);assert.equal(r.crash.duration,hard?CRASH_TIMING.hard:CRASH_TIMING.soft);const d=r.distance;tick(r,.7);assert.equal(r.distance,d);tick(r,2.5);assert.equal(r.crash,null);assert.ok(r.distance>=d);}
});
test('v14 fall phase, remount endpoints, adult scales and hit box clipping',()=>{
 const f=crashPose(.72,2.4,1),u=crashPose(1.62,2.4,1),end=crashPose(2.4,2.4,1);assert.ok(Math.abs(f.bikeRoll)>1);assert.ok(f.bodyY<.5);assert.ok(u.bodyY>f.bodyY);assert.ok(Math.abs(end.bikeRoll)<1e-9);assert.equal(end.blend,0);assert.equal(end.phase,'ride');
 assert.ok(RIDER_SCALE<1);for(const [role,h] of Object.entries(ADULT_HEIGHTS)){assert.ok(h>=1.55&&h<=1.8);assert.ok(Math.abs(heightScale(role,2.1)*2.1-h)<1e-9);}
 assert.equal(targetRect([[400,0,1],[450,60,1]],390,844),null);const box=targetRect([[120,220,3],[150,270,3]],390,844);assert.ok(box.width>=48&&box.height>=62);assert.equal(targetRect([[20,20,-2]],390,844),null);
});
