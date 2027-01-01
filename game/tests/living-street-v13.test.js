import test from 'node:test';
import assert from 'node:assert/strict';
import {
 GameRun,HAZARDS,LANES,STOPS,STEP_SECONDS,LANE_SHIFT_SECONDS,DRIVE_ACCEL,
 SERVICE_BRAKE,EMERGENCY_BRAKE,START_SPEED,MAX_CRUISE_SPEED,
 ROUTE_LENGTH,SHIFT_SECONDS,difficultyAt,hazardMotion,hazardHalfLength,hazardHalfWidth,forwardDistance
} from '../src/core.js';
const step=(run,s)=>{for(let i=0;i<Math.round(s/STEP_SECONDS);i++)run.step(STEP_SECONDS);};
const lane=(r,l)=>{r.x=LANES[l+1];r.lane=r.targetLane=l;r.moveTime=0;r.queued=0;};
test('continuous lateral control accelerates, decelerates, queues direction and rolls actual path length',()=>{
 const r=new GameRun(),straight=new GameRun();assert.equal(r.speed,START_SPEED);
 assert.equal(r.laneShift(1),true);let prev=r.x,peak=0,sawDecel=false,sawSteer=false,sawLean=false,sawCost=false;
 for(let i=0;i<Math.ceil(LANE_SHIFT_SECONDS/STEP_SECONDS)+8;i++){
  r.step(STEP_SECONDS);straight.step(STEP_SECONDS);
  assert.ok(r.x>=prev-1e-8&&r.x<=LANES[2]+1e-8);
  const expected=(r.x-prev)/STEP_SECONDS;assert.ok(Math.abs(r.lateralVelocity-expected)<1e-8);assert.ok(Math.abs(r.x-prev)<.14,'no lane snap');
  if(r.lateralVelocity<peak*.8&&peak>3)sawDecel=true;
  peak=Math.max(peak,r.lateralVelocity);sawSteer||=r.steer>.05;sawLean||=r.lean<-.05;sawCost||=r.speed<straight.speed-.01;
  assert.ok(r.acceleration<=DRIVE_ACCEL+.001&&r.acceleration>=-SERVICE_BRAKE-.001);
  prev=r.x;
 }
 assert.equal(r.lane,1);assert.equal(r.x,LANES[2]);assert.ok(Math.abs(r.lateralVelocity)<.001);
 assert.ok(peak>5&&peak<9&&sawDecel&&sawSteer&&sawLean&&sawCost);
 assert.ok(r.wheelTravel>r.distance,'actual path length includes lateral displacement');
 assert.equal(r.laneShift(-1),true);step(r,.18);assert.equal(r.laneShift(-1),false);assert.equal(r.queued,-1);
 step(r,LANE_SHIFT_SECONDS*2+.05);assert.equal(r.lane,-1);
 // Pause/restart neither advances position nor leaks queued motion/time.
 r.laneShift(1);step(r,.17);r.pause();const hold=[r.distance,r.wheelTravel,r.x,r.clock,r.moveTime,r.lateralVelocity];step(r,3);
 assert.deepEqual([r.distance,r.wheelTravel,r.x,r.clock,r.moveTime,r.lateralVelocity],hold);r.resume();step(r,.75);
 assert.equal(r.lane,0);assert.equal(new GameRun().wheelTravel,0);
});
test('bounded progressive difficulty and precision bands tighten within first route',()=>{
 const first=difficultyAt(0,0),mid=difficultyAt(115,20),late=difficultyAt(230,38),cap=difficultyAt(ROUTE_LENGTH*5,1000);
 assert.deepEqual([first.tier,mid.tier,late.tier],[0,1,2]);
 assert.ok(first.cruise<mid.cruise&&mid.cruise<late.cruise&&late.cruise<=MAX_CRUISE_SPEED);
 assert.equal(cap.cruise,MAX_CRUISE_SPEED);assert.ok(first.perfectHalf>mid.perfectHalf&&mid.perfectHalf>late.perfectHalf);
 assert.ok(first.greatHalf>mid.greatHalf&&mid.greatHalf>late.greatHalf);
 for(let d=0,prev=0;d<ROUTE_LENGTH;d+=.5){const q=difficultyAt(d,d/8);assert.ok(q.progress>=prev);prev=q.progress;}
 const r=new GameRun(),s=STOPS[0];r.distance=s.at-.66;r.speed=4;lane(r,s.lane);assert.equal(r.opportunity.grade,'perfect');
 r.clock=45;assert.equal(r.opportunity.grade,'great');assert.equal(r.deliver(),true);const e=r.drain().find(e=>e.type==='delivery');assert.equal(e.points,120);assert.ok(e.precision>0&&e.precision<1);
});
test('dog crosses laterally on its own clock while cyclist waits; cow remains stationary',()=>{
 const h=HAZARDS.find(h=>h.type==='dog'),r=new GameRun();
 r.distance=h.at-h.crossLead-.04;r.crossWait=7;let a=r.hazardMotion(h);
 assert.equal(a.stationary,true);assert.equal(a.active,true);assert.ok(Math.abs(a.x)>4.32);
 r.distance+=.05;step(r,.04);const fixed=r.distance,start=r.hazardMotion(h);
 assert.ok(r.dogCrossings.has('0:'+h.id));assert.ok(Math.abs(start.heading-Math.PI/2)<.001);
 let last=start.x,phase=start.phase;
 for(let i=0;i<Math.ceil(h.crossDuration/STEP_SECONDS)+15;i++){
  r.step(STEP_SECONDS);const m=r.hazardMotion(h);
  assert.equal(r.distance,fixed);assert.ok(Math.abs(m.delta-(h.at-fixed))<1e-8,'longitudinal pose is fixed');
  assert.ok(m.x>=last-1e-9&&m.x-last<.09,'continuous crossing, no teleport');
  assert.ok(m.phase>=phase);phase=m.phase;last=m.x;
 }
 const end=r.hazardMotion(h);assert.equal(end.phase,1);assert.equal(end.stationary,true);assert.equal(end.crossing,false);assert.ok(end.x>4.32);assert.ok(end.travel>9&&end.travel<9.5);
 for(const c of HAZARDS.filter(h=>h.type==='cow')){
  const a=hazardMotion(c,c.at-30,0),b=hazardMotion(c,c.at-5,11);
  assert.equal(a.stationary,true);assert.equal(b.stationary,true);assert.equal(a.x,b.x);assert.equal(a.travel,0);assert.equal(b.travel,0);assert.equal(a.delta-b.delta,25);
  assert.ok(Math.abs(a.heading)>.9,'grazing lateral silhouette');
 }
});
test('cow clearance brake stops before collider, keeps steering responsive and never damages the animal',()=>{
 const h=HAZARDS.find(h=>h.type==='cow'),r=new GameRun();r.distance=h.at-8.9;r.speed=MAX_CRUISE_SPEED;lane(r,h.lane);
 let braking=false,events=[];
 for(let i=0;i<150&&!braking;i++){r.step(STEP_SECONDS);events.push(...r.drain());braking=r.animalBrake==='0:'+h.id;}
 assert.equal(braking,true);assert.ok(events.some(e=>e.type==='hit'&&e.animal&&e.braked&&!e.hard));
 step(r,1.45);assert.ok(r.distance<=h.at-hazardHalfLength(h));assert.ok(r.speed<2);assert.equal(r.hardHits,0);assert.equal(r.pips,3);
 const pos=r.distance;assert.equal(r.laneShift(h.lane===-1?1:-1),true);
 step(r,2.3);assert.ok(r.distance>pos+1);assert.equal(r.animalBrake,null);assert.equal(r.drain().filter(e=>e.type==='hit'&&e.animal).length,0);
 assert.equal(r.hardHits,0);assert.equal(r.pips,3);
});
test('dog emergency brake cannot get stuck, dog clears the same collision pose without harm',()=>{
 const h=HAZARDS.find(h=>h.type==='dog'),r=new GameRun();r.clock=10;r.distance=h.at-5.2;r.speed=10;lane(r,0);r.dogCrossings.set('0:'+h.id,r.clock-h.crossDuration*.4);
 let sawBrake=false,minGap=99;const events=[];
 for(let i=0;i<120;i++){
  r.step(STEP_SECONDS);events.push(...r.drain());const p=r.hazardMotion(h);if(r.animalBrake){sawBrake=true;minGap=Math.min(minGap,p.delta);}
  if(Math.abs(r.x-p.x)<hazardHalfWidth(h)+.05&&p.delta>=0)assert.ok(p.delta>=hazardHalfLength(h),'no contact with animated crossing body');
 }
 assert.ok(sawBrake);assert.ok(minGap>=hazardHalfLength(h));assert.equal(r.pips,3);assert.equal(r.hardHits,0);assert.equal(events.filter(e=>e.braked&&e.id===h.id).length,1);assert.equal(r.animalBrake,null);
});
function simulate(assist){
 const r=new GameRun({assist,id:assist?'assist':'manual'}),events=[],speedMax=[0,0,0];
 for(let i=0;i<SHIFT_SECONDS/STEP_SECONDS&&r.state==='playing';i++){
  const next=r.nextStop;if(!next)break;
  let target=next.lane;const hazard=HAZARDS.find(h=>{const d=forwardDistance(r.distance,h.at);return d>=-2.4&&d<12&&h.lane===target;});
  if(hazard&&Math.abs(next.delta)>7)target=hazard.lane===0?-1:0;
  if(!r.moveTime&&r.lane!==target)r.laneShift(Math.sign(target-r.lane));
  r.step(STEP_SECONDS);if(!assist&&r.opportunity?.perfect)r.deliver();events.push(...r.drain());
  speedMax[r.difficulty.tier]=Math.max(speedMax[r.difficulty.tier],r.speed);
 }
 return {r,events,speedMax};
}
for(const assist of [false,true])test(`real 60Hz six-delivery shift remains balanced in ${assist?'assist':'manual'} mode`,()=>{
 const {r,events,speedMax}=simulate(assist);
 assert.equal(r.result.complete,true);assert.equal(r.result.count,6);assert.equal(r.result.hardHits,0);assert.equal(r.result.perfect,6);assert.ok(r.clock>35&&r.clock<75);
 assert.deepEqual(events.filter(e=>e.type==='stage').map(e=>e.tier),[1,2]);
 assert.ok(speedMax[0]<speedMax[1]&&speedMax[1]<speedMax[2]&&speedMax[2]<=MAX_CRUISE_SPEED);
 assert.ok(r.result.cleanPass>0&&r.result.nearMiss>0);
 assert.equal(r.result.cleanPass,r.result.cleanPasses*5);assert.equal(r.totalPoints,r.result.delivery+r.result.cleanPass+r.result.nearMiss);
 assert.equal(r.result.score,r.totalPoints+r.result.safety+r.result.time+r.result.completion);
 assert.ok(events.filter(e=>e.type==='cleanPass').every(e=>!['dog','cow'].includes(e.name)));
 assert.equal(new Set(events.filter(e=>e.type==='cleanPass'||e.type==='nearMiss').map(e=>e.id)).size,events.filter(e=>e.type==='cleanPass'||e.type==='nearMiss').length);
 console.log(assist?'assist':'manual',r.clock.toFixed(2)+' sec',r.result.score,'score',r.result.cleanPasses,'clean lines',speedMax.map(x=>x.toFixed(2)).join('/'),'m/s peaks');
});
