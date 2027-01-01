import test from 'node:test';
import assert from 'node:assert/strict';
import {GameRun,STOPS,HAZARDS,LANES,ROUTE_LENGTH,LANE_SHIFT_SECONDS,deliveryPoints,calculateResult,commitResult,defaultProfile,forwardDistance} from '../src/core.js';
const tick=(run,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)run.step(1/60);};
const align=(run,lane)=>{while(run.lane!==lane){run.laneShift(Math.sign(lane-run.lane));tick(run,LANE_SHIFT_SECONDS+.04);}};
function atStop(run,stop,delta=0){run.distance=stop.at-delta;run.lane=stop.lane;run.targetLane=stop.lane;run.x=LANES[stop.lane+1];run.moveTime=0;run.recover=0;run.cooldown=0;run.speed=stop.fragile?3:5;}
test('one-action start, auto-ride and 180 second clock',()=>{const r=new GameRun();assert.equal(r.state,'playing');tick(r,1);assert.ok(r.distance>4.9);assert.ok(Math.abs(r.remaining-179)<.001)});
test('lane shift eases one slot and rejects edges',()=>{const r=new GameRun();assert.equal(r.laneShift(-1),true);tick(r,.15);assert.ok(r.x<0&&r.x>LANES[0]);tick(r,LANE_SHIFT_SECONDS-.15+.04);assert.equal(r.lane,-1);assert.equal(r.laneShift(-1),false)});
test('valid perfect delivery scores once; early and wrong-lane handoffs do not reset streak',()=>{const r=new GameRun();assert.equal(r.deliver(),false);atStop(r,STOPS[0]);assert.equal(r.opportunity.perfect,true);assert.equal(r.deliver(),true);assert.equal(r.points,150);assert.equal(r.streak,1);assert.equal(r.deliver(),false);assert.equal(r.streak,1)});
test('normal precision and documented scoring arithmetic',()=>{assert.equal(deliveryPoints(100,2,true,true),230);assert.equal(deliveryPoints(100,8,false,false),200);const r=new GameRun();atStop(r,STOPS[0],2.5);assert.equal(r.opportunity.perfect,false);r.deliver();assert.equal(r.points,100)});
test('assisted delivery auto-commits only in the correct lane',()=>{let r=new GameRun({assist:true});r.distance=STOPS[0].at;r.step(1/60);assert.equal(r.completed.size,0);atStop(r,STOPS[0],.5);r.step(1/60);assert.equal(r.completed.size,1)});
test('missed delivery resets streak and returns next lap',()=>{const r=new GameRun();r.streak=3;r.distance=STOPS[0].at+2.79;r.step(.05);assert.equal(r.streak,0);assert.ok(forwardDistance(r.distance,STOPS[0].at)>250);r.distance=ROUTE_LENGTH+STOPS[0].at;assert.equal(r.nextStop.id,STOPS[0].id)});
test('open manhole is a hard obstruction; recovery immunity prevents repeat cost',()=>{const r=new GameRun(),h=HAZARDS.find(h=>h.type==='manhole');r.distance=h.at-.5;r.x=LANES[h.lane+1];r.lane=h.lane;r.streak=2;tick(r,.1);assert.equal(r.hardHits,1);assert.equal(r.pips,2);assert.equal(r.streak,0);tick(r,.5);assert.equal(r.hardHits,1)});
test('soft cone contact slows without losing stability',()=>{const r=new GameRun(),h=HAZARDS.find(h=>h.type==='cone');r.distance=h.at-.5;r.x=LANES[h.lane+1];r.lane=h.lane;tick(r,.1);assert.equal(r.hardHits,0);assert.equal(r.pips,3);assert.ok(r.recover>0)});
test('pedestrian crossing safely waits and resumes automatically',()=>{const r=new GameRun();r.distance=100;tick(r,.1);assert.equal(r.speed,0);assert.ok(r.crossWait>0);tick(r,4);assert.ok(r.speed>0);assert.ok(r.distance>100)});
test('pause freezes simulation and clock; resume continues',()=>{const r=new GameRun();tick(r,2);r.pause();const d=r.distance,t=r.remaining;tick(r,5);assert.equal(r.distance,d);assert.equal(r.remaining,t);r.resume();tick(r,1);assert.ok(r.distance>d)});
test('last required handoff immediately finalizes deterministic rewards',()=>{const r=new GameRun();for(const s of STOPS){atStop(r,s);assert.equal(r.deliver(),true);}assert.equal(r.state,'results');const a=r.result;assert.equal(a.count,6);assert.equal(a.complete,true);assert.equal(a.medal,'Gold');assert.equal(a.xp,270);assert.equal(r.finish(),a);assert.equal(a.score,a.delivery+a.nearMiss+a.cleanPass+a.time+a.safety+a.completion)});
test('timeout below minimum has no medal; coin cap; profile commit idempotent',()=>{const r=new GameRun();r.remaining=.01;tick(r,.1);assert.equal(r.result.complete,false);assert.equal(r.result.medal,null);let p=commitResult(defaultProfile(),r.result);assert.deepEqual(commitResult(p,r.result),p);assert.equal(p.processed.length,1)});
test('gold requires all deliveries and at most one hard hit',()=>{const r=new GameRun();for(const s of STOPS)r.completed.add(s.id);r.points=2000;r.hardHits=2;assert.equal(calculateResult(r).medal,'Silver')});
test('three hard hits restore a stability pip with time penalty',()=>{const r=new GameRun();r.pips=1;const h=HAZARDS.find(h=>h.type==='manhole');r.distance=h.at-.5;r.x=LANES[h.lane+1];r.lane=h.lane;tick(r,.05);assert.equal(r.pips,1);assert.ok(r.remaining<168);assert.ok(r.drain().some(e=>e.type==='checkpoint'))});

test('simultaneous shift edges cancel and no held repeat is needed',()=>{const r=new GameRun();assert.equal(r.applySteering(true,true),false);assert.equal(r.lane,0);assert.equal(r.applySteering(false,true),true);tick(r,LANE_SHIFT_SECONDS+.04);assert.equal(r.lane,1)});
test('fragile handoff requires the automatically safe speed cap',()=>{const r=new GameRun(),s=STOPS.find(s=>s.fragile);for(const other of STOPS.filter(x=>x.at<s.at))r.completed.add(other.id);atStop(r,s);r.speed=5;assert.equal(r.opportunity,null);r.speed=3.5;assert.ok(r.opportunity)});
for(const assist of [false,true])test(`six-stop route is reachable with ${assist?'two-button assist':'manual delivery'} at real simulation steps`,()=>{
  const r=new GameRun({assist});
  for(let i=0;i<180*60&&r.state==='playing';i++){
    const next=r.nextStop;let lane=next?.lane??0;
    const hazard=HAZARDS.find(h=>{const d=forwardDistance(r.distance,h.at);return d>=-2.4&&d<12&&h.lane===lane;});
    if(hazard&&Math.abs(next.delta)>7)lane=hazard.lane===0?-1:0;
    if(!r.moveTime&&r.lane!==lane)r.laneShift(Math.sign(lane-r.lane));
    r.step(1/60);
    if(!assist&&r.opportunity?.perfect)r.deliver();
  }
  assert.equal(r.result?.complete,true);assert.equal(r.result.count,6);assert.equal(r.result.hardHits,0);
  assert.equal(r.result.xp,r.result.baseXP+r.result.medalXP);
});
