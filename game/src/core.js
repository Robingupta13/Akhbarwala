import {DELIVERY_TIMING,CRASH_TIMING} from './v14-recovery.js';
/** Engine-independent rules. Distances are metres, times seconds. No rendering, DOM or audio. */
export const LANES = [-2.65, 0, 2.65];
export const ROUTE_LENGTH = 292;
export const SHIFT_SECONDS = 180;
export const STEP_SECONDS = 1/60; // fixed simulation step; independent of render rate
export const CRUISE_SPEED = 10.6; // mid-shift reference; actual cruise rises gradually with progression
export const START_SPEED = 8.0;
export const MAX_CRUISE_SPEED = 12.2;
export const LANE_SHIFT_SECONDS = .62; // a planted, readable lateral manoeuvre
export const DRIVE_ACCEL = 2.8; // metres/sec²
export const SERVICE_BRAKE = 6.8;
export const EMERGENCY_BRAKE = 10.0;
const CROSS_CURB = 4.68;
export const STOPS = Object.freeze([
  { id:'chai', name:'Chai stall', lane:-1, at:34, base:100 },
  { id:'kirana', name:'Kirana shop', lane:1, at:76, base:100 },
  { id:'verma', name:'Verma residence', lane:-1, at:122, base:100 },
  { id:'press', name:'News counter', lane:1, at:166, base:100, fragile:true },
  { id:'phool', name:'Flower seller', lane:-1, at:214, base:100 },
  { id:'florist', name:'Marigold stall', lane:1, at:259, base:100, priority:85 },
]);
export const HAZARDS = Object.freeze([
  {id:'cones-1',type:'cone',lane:0,at:28,hard:false},
  {id:'hole-1',type:'manhole',lane:1,at:47,hard:true},
  {id:'auto-early',type:'rickshaw',lane:-1,at:55,hard:true,approach:.70},
  {id:'puddle-1',type:'puddle',lane:-1,at:62,hard:false},
  {id:'dog-1',type:'dog',lane:0,at:68,hard:true,animal:true,crossDirection:1,crossLead:25,crossDuration:3.8},
  {id:'scooter-early',type:'scooter',lane:-1,at:85,hard:true,approach:.86},
  {id:'cart-1',type:'cart',lane:0,at:94,hard:true,moves:true},
  {id:'auto-1',type:'rickshaw',lane:1,at:109,hard:true,approach:.80},
  {id:'dog-2',type:'dog',lane:1,at:132,hard:true,animal:true,crossDirection:-1,crossLead:25,crossDuration:3.9},
  {id:'hole-2',type:'manhole',lane:0,at:141,hard:true},
  {id:'gate-1',type:'gate',lane:-1,at:151,hard:true},
  {id:'cow-1',type:'cow',lane:-1,at:176,hard:true,animal:true,heading:Math.PI*.42},
  {id:'puddle-2',type:'puddle',lane:0,at:185,hard:false},
  {id:'cow-2',type:'cow',lane:1,at:191,hard:true,animal:true,heading:-Math.PI*.43},
  {id:'scooter-1',type:'scooter',lane:1,at:200,hard:true,approach:1.05},
  {id:'dog-3',type:'dog',lane:-1,at:224,hard:true,animal:true,crossDirection:1,crossLead:26,crossDuration:3.7},
  {id:'hole-3',type:'manhole',lane:0,at:231,hard:true},
  {id:'auto-3',type:'rickshaw',lane:-1,at:239,hard:true,approach:.96},
  {id:'cones-2',type:'cone',lane:1,at:245,hard:false},
  {id:'dog-4',type:'dog',lane:0,at:269,hard:true,animal:true,crossDirection:-1,crossLead:27,crossDuration:3.6},
  {id:'crate-1',type:'crate',lane:-1,at:277,hard:true},
]);
export const PINK_HAZARDS=Object.freeze(HAZARDS.map(h=>Object.freeze(h.type==='cow'?{...h,type:'camel',crossDirection:h.lane<0?1:-1,crossLead:38,crossDuration:6.8}:h.id==='cones-1'||h.id==='cones-2'?{...h,type:'pottery',hard:false}:h.id==='cart-1'?{...h,type:'textilecart',hard:true}:h.id==='crate-1'||h.id==='gate-1'?{...h,type:'camelbarrier',hard:true}:h)));
export const PINK_STOP_NAMES=Object.freeze({chai:'Kulhad chai seller',kirana:'Blue pottery merchant',verma:'Haveli resident',press:'Mithai sweet vendor',phool:'Pagdi & textile seller',florist:'Bangle and flower seller'});
export const CROSSING_WAIT=3.5;
export const CROSSING = 105; // a guaranteed safe automated stop at the zebra crossing
export const PAD_HALF = 2.8;
export const RECIPIENT_SECONDS=2.6;
export const recipientLead=speed=>Math.max(15,Math.min(24,speed*1.8));
export const MEDALS = Object.freeze({bronze:750,silver:1350,gold:2200}); // provisional 6-stop calibration
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=x=>x*x*(3-2*x);
const smoother=x=>x*x*x*(10+x*(-15+6*x));
const smootherDerivative=x=>30*x*x*(1-x)*(1-x);
const approachValue=(from,to,maxDelta)=>from<to?Math.min(from+maxDelta,to):Math.max(from-maxDelta,to);
const stageNames=['Warm-up','Traffic rhythm','Market rush'];
/** Progression rises during the first route, not only after a missed delivery.
 * Clock is a secondary driver, capped at 60 seconds; no random obstacle spikes. */
export function difficultyAt(distance=0,clock=0){
  const progress=clamp(Math.max(distance/(ROUTE_LENGTH*.9),clock/60),0,1);
  const tier=progress<.31?0:progress<.65?1:2;
  return {tier,name:stageNames[tier],progress,cruise:8.5+(MAX_CRUISE_SPEED-8.5)*ease(progress),perfectHalf:.70-.075*tier,greatHalf:1.40-.175*tier,deliveryCap:4.2+.175*tier};
}
export function lapAt(distance){return Math.floor(distance/ROUTE_LENGTH);}
export function routeAt(distance){return distance-lapAt(distance)*ROUTE_LENGTH;}
export function forwardDistance(from,at){let d=at-routeAt(from);if(d < -PAD_HALF)d+=ROUTE_LENGTH;return d;}
function occurrence(h,distance){
  let lap=lapAt(distance),offset=h.at-routeAt(distance);
  if(offset < -10){offset+=ROUTE_LENGTH;lap++;}
  return {lap,offset,key:lap+':'+h.id};
}
// Oncoming cars move toward the bicycle in route space. Animals are not
// oncoming traffic: the cow stays put and the dog crosses at fixed route s.
export function hazardDelta(h,distance){return occurrence(h,distance).offset*(1+(h.approach||0));}
export function hazardHalfLength(h){return ({rickshaw:1.65,scooter:1.35,cow:1.65,camel:1.75,dog:.84,textilecart:1.25,pottery:1.0,camelbarrier:1.1}[h.type]||1.05);}
export function hazardHalfWidth(h){return ({rickshaw:1.24,scooter:.88,cow:1.31,camel:1.35,dog:.77,manhole:.86,textilecart:1.12,pottery:1.05,camelbarrier:1.08}[h.type]||.95);}
/** Authoritative motion; heading is renderer yaw offset from its +Z/oncoming
 * basis. active is never a hide flag (parked dogs stay visible on the curb).
 * A run's crossing start timestamps keep the dog walking when the rider stops.
 * Stateless callers retain a deterministic distance-based preview. */
export function hazardMotion(h,distance,clock=0,dogCrossings=null){
  const {lap,offset,key}=occurrence(h,distance),delta=offset*(1+(h.approach||0));
  let x=LANES[h.lane+1],heading=h.heading||0,travel=Math.max(0,distance)*(h.approach||0),phase=0,crossing=false,stationary=!h.approach&&!h.moves,lateralVelocity=0;
  const longitudinalVelocity=h.approach? -h.approach:0; // longitudinal route travel per metre rider progress
  if(h.type==='dog'||h.type==='camel'){
    const dir=h.crossDirection||1,duration=h.crossDuration||3.8,lead=h.crossLead||25,start=dogCrossings?.get(key);
    if(start!==undefined)phase=clamp((clock-start)/duration,0,1);
    else if(!dogCrossings)phase=clamp((lead-offset)/(duration*9.5),0,1);
    // Smootherstep leaves the curb with deliberate weight and settles gradually.
    // Only the crossing itself updates travel; zero velocity before/after.
    const t=smoother(phase);x=dir*(-CROSS_CURB+2*CROSS_CURB*t);heading=dir*Math.PI/2;travel=2*CROSS_CURB*t;
    crossing=phase>0&&phase<1;stationary=!crossing;lateralVelocity=dir*2*CROSS_CURB*smootherDerivative(phase)/duration;
  }else if(h.moves){x+=Math.sin(clock*.9)*.44;lateralVelocity=.396*Math.cos(clock*.9);stationary=false;}
  return {delta,x,heading,travel,stationary,crossing,active:true,phase,lateralVelocity,longitudinalVelocity,key,lap};
}
// Legacy signature remains valid for static/vehicle lanes. Distance is needed
// for lateral dogs; renderer should use run.hazardMotion(h), not this helper.
export function hazardX(h,clock,distance=null,dogCrossings=null){return distance===null?LANES[h.lane+1]+(h.moves?Math.sin(clock*.9)*.44:0):hazardMotion(h,distance,clock,dogCrossings).x;}
export const WARNING_SECONDS=3.30;
/** Time-to-contact uses collider edge and relative progress. Predicted dog
 * crossing at arrival supplements the current curb pose without teleporting. */
export function hazardCue(h,distance,speed,clock=0,x=0,dogCrossings=null){
  const motion=hazardMotion(h,distance,clock,dogCrossings),relative=1+(h.approach||0);
  const conservative=Math.max(.4,Math.max(speed,MAX_CRUISE_SPEED)),seconds=Math.max(0,(motion.delta-hazardHalfLength(h))/(conservative*relative));
  let predictedX=motion.x;
  if(h.type==='dog'||h.type==='camel'){
    const duration=h.crossDuration||3.8,lead=h.crossLead||25,start=dogCrossings?.get(motion.key);
    const timeAtContact=Math.max(0,(h.at-routeAt(distance)+(motion.lap-lapAt(distance))*ROUTE_LENGTH)/Math.max(3,speed));
    const untilStart=Math.max(0,(motion.delta-lead)/Math.max(3,speed));
    const phase=start!==undefined?clamp((clock+timeAtContact-start)/duration,0,1):clamp((timeAtContact-untilStart)/duration,0,1);
    predictedX=(h.crossDirection||1)*(-CROSS_CURB+2*CROSS_CURB*smoother(phase));
  }
  const lateral=Math.abs(motion.x-x),predictedLateral=Math.abs(predictedX-x);
  return {h,delta:motion.delta,seconds,lateral,predictedX,visible:motion.delta>-.4&&seconds<=WARNING_SECONDS,threat:Math.min(lateral,predictedLateral)<=hazardHalfWidth(h)+.55};
}
export function deliveryPoints(base,streak,perfect,priorityOnTime){
  return Math.floor(base*(4+Math.min(streak,4))/4)+(perfect?50:0)+(priorityOnTime?30:0);
}
export function calculateResult(run){
  const complete=run.completed.size===STOPS.length;
  const delivery=run.points, nearMiss=run.nearMissPoints||0, cleanPass=run.cleanPassPoints||0, time=Math.floor(clamp(run.remaining,0,60))*15;
  const safety=run.hardHits===0?300:0, completion=complete?200:0;
  const score=Math.max(0,delivery+nearMiss+cleanPass+time+safety+completion);
  let medal=null;
  if(run.completed.size>=Math.ceil(STOPS.length*.6)){
    if(complete&&run.hardHits<=1&&score>=MEDALS.gold)medal='Gold';
    else if(score>=MEDALS.silver)medal='Silver';
    else if(score>=MEDALS.bronze)medal='Bronze';
  }
  const baseXP=20*run.completed.size, medalXP=({Bronze:50,Silver:100,Gold:150}[medal]||0);
  return Object.freeze({id:run.id,complete,count:run.completed.size,score,delivery,nearMiss,cleanPass,cleanPasses:run.cleanPasses||0,skillChain:run.bestSkillChain||0,time,safety,completion,medal,
    coins:Math.min(Math.floor(score/100),complete?50:10),
    baseXP,medalXP,xp:baseXP+medalXP,hardHits:run.hardHits,perfect:run.perfect});
}
let nextId=0;
export class GameRun {
  constructor({assist=false,id,level='dilli',restartOnCrash=true}={}){
    this.id=id||globalThis.crypto?.randomUUID?.()||`run-${Date.now()}-${++nextId}`;
    this.assist=assist;this.level=level;this.restartOnCrash=restartOnCrash;this.cargoLost=false;this.stops=STOPS;this.hazards=level==='pink'?PINK_HAZARDS:HAZARDS;this.recipientWindows=new Map(); this.state='playing'; this.clock=0; this.remaining=SHIFT_SECONDS;
    this.distance=0;this.wheelTravel=0;this.speed=START_SPEED;this.lane=0;this.x=0;this.targetLane=0;this.moveFrom=0;this.moveTime=0;this.moveDuration=LANE_SHIFT_SECONDS;this.queued=0;
    this.lateralVelocity=0;this.steer=0;this.lean=0;this.acceleration=0;this.brake=0;this.difficulty=difficultyAt();this.animalBrake=null;this.animalBrakeAge=0;this.dogCrossings=new Map();
    this.completed=new Set();this.passed=new Set();this.hitKeys=new Set();this.crossings=new Set();
    this.points=0;this.nearMissPoints=0;this.cleanPassPoints=0;this.cleanPasses=0;this.skillChain=0;this.bestSkillChain=0;this.clearedKeys=new Set();this.streak=0;this.perfect=0;this.hardHits=0;this.pips=3;
    this.crash=null;this.pendingDelivery=null;this.finishAfterRecovery=false;this.recover=0;this.immune=0;this.cooldown=0;this.crossWait=0;this.events=[];this.result=null;
  }
  emit(type,data={}){this.events.push({type,...data});}
  drain(){const out=this.events;this.events=[];return out;}
  pause(){if(this.state==='playing'){this.state='paused';this.queued=0;this.emit('pause');}}
  resume(){if(this.state==='paused'){this.state='playing';this.queued=0;this.emit('resume');}}
  laneShift(dir){
    if(this.state!=='playing'||![-1,1].includes(dir)||this.crash||(this.recover>0&&!this.animalBrake))return false;
    if(this.moveTime>0){if(!this.queued)this.queued=dir;return false;}
    let next=this.lane+dir;
    if(next < -1 || next > 1){this.emit('boundary');return false;}
    this.targetLane=next;this.moveFrom=this.x;this.moveDuration=LANE_SHIFT_SECONDS;this.moveTime=this.moveDuration;this.emit('lane',{lane:next});return true;
  }
  /** Normalize one simulation tick of discrete steering edges. Opposites cancel. */
  applySteering(left,right){
    if(Boolean(left)===Boolean(right))return false;
    return this.laneShift(left?-1:1);
  }
  hazardMotion(h,distance=this.distance,clock=this.clock){return hazardMotion(h,distance,clock,this.dogCrossings);}
  hazardCue(h){return hazardCue(h,this.distance,this.speed,this.clock,this.x,this.dogCrossings);}
  get totalPoints(){return this.points+this.nearMissPoints+this.cleanPassPoints;}
  get papersRemaining(){return this.cargoLost?0:STOPS.length-this.completed.size;}
  get nextStop(){
    return this.stops.filter(s=>!this.completed.has(s.id)).map(s=>{
      let delta=forwardDistance(this.distance,s.at),lap=Math.floor((this.distance+delta-s.at+.01)/ROUTE_LENGTH),key=lap+':'+s.id;
      if(this.passed.has(key)){delta+=ROUTE_LENGTH;lap++;key=lap+':'+s.id;}
      return {...s,name:this.level==='pink'?PINK_STOP_NAMES[s.id]:s.name,delta,key,targetDistance:this.distance+delta};
    }).sort((a,b)=>a.delta-b.delta)[0]||null;
  }
  get deliveryWindow(){
    const s=this.nextStop;if(!s||s.delta < -PAD_HALF||this.pendingDelivery||this.crash)return null;
    const started=this.recipientWindows.get(s.key);if(started===undefined)return null;
    const elapsed=Math.max(0,this.clock-started),remaining=Math.max(0,RECIPIENT_SECONDS-elapsed);
    return remaining>0?{id:s.id,key:s.key,started,elapsed,remaining,fraction:remaining/RECIPIENT_SECONDS}:null;
  }
  syncRecipientWindow(){
    const s=this.nextStop;if(!s||this.pendingDelivery||this.crash)return;
    if(s.delta<=recipientLead(this.speed)&&s.delta>=-PAD_HALF&&!this.recipientWindows.has(s.key)){
      this.recipientWindows.set(s.key,this.clock);this.emit('recipientOpen',{id:s.id,seconds:RECIPIENT_SECONDS});
    }
    const started=this.recipientWindows.get(s.key);
    if(started!==undefined&&this.clock-started>=RECIPIENT_SECONDS){
      this.passed.add(s.key);this.recipientWindows.delete(s.key);this.streak=0;this.emit('miss',{name:s.name,reason:'time'});
    }
  }
  get opportunity(){
    const s=this.nextStop;
    if(!s||s.delta<-PAD_HALF||this.state!=='playing'||this.recover>0||this.cooldown>0||this.pendingDelivery||this.crash)return null;
    const win=this.deliveryWindow;
    // Historical injected poses / replays can validate close to the stop; live input
    // calls syncRecipientWindow first, so normal gameplay uses only the actual timer.
    if(!win&&Math.abs(s.delta)>PAD_HALF)return null;
    if(this.lane!==s.lane||this.moveTime>0||Math.abs(this.x-LANES[s.lane+1])>.25)return null;
    const diff=difficultyAt(this.distance,this.clock),error=Math.abs(s.delta),precision=win?Math.max(0,1-Math.abs(win.elapsed-1.15)/1.45):clamp(1-error/PAD_HALF,0,1);
    const perfect=win?win.elapsed>=.65&&win.elapsed<=1.65:error<=diff.perfectHalf;
    const great=win?win.elapsed>=.3&&win.elapsed<=2.1:error<=diff.greatHalf;
    return {...s,phase:win?1-win.fraction:clamp((PAD_HALF-s.delta)/(PAD_HALF*2),0,1),precision,perfect,perfectHalf:diff.perfectHalf,greatHalf:diff.greatHalf,grade:perfect?'perfect':great?'great':'good'};
  }
  // The live game calls tapRecipient with the ID of the actual highlighted
  // person. Keep deliver() as an immediate legacy/test entry point.
  tapRecipient(id){
    if(this.state!=='playing'||this.pendingDelivery||this.crash)return false;
    this.syncRecipientWindow();const s=this.opportunity;
    if(!s||s.id!==id){this.emit('invalid',{reason:id!==this.nextStop?.id?'TAP THE RED TIMER':!this.deliveryWindow?'APPROACH THE RECIPIENT':'STEER TO THE RECIPIENT SIDE'});return false;}
    const event={id:s.id,name:s.name,lane:s.lane,originX:this.x,originDistance:this.distance,targetDistance:s.targetDistance,grade:s.grade,perfect:s.perfect,started:this.clock,arrive:DELIVERY_TIMING.arrive+Math.min(.45,Math.max(0,s.delta-8)*.018),staged:true};
    this.pendingDelivery={s,event,started:this.clock};
    this.emit('throw',event);return true;
  }
  deliver(){
    if(this.state!=='playing')return false;
    const s=this.opportunity;
    if(!s){this.emit('invalid',{reason:'LINE UP WITH THE RECIPIENT'});return false;}
    return this.completeDelivery(s,false);
  }
  completeDelivery(s,staged){
    if(this.completed.has(s.id))return false;
    const priorityOnTime=Boolean(s.priority&&this.clock<=s.priority);
    if(s.priority&&!priorityOnTime)this.streak=0;
    const add=deliveryPoints(s.base,this.streak,s.perfect,priorityOnTime)+(s.grade==='great'?20:0);
    this.points+=add;this.streak++;this.completed.add(s.id);this.recipientWindows.delete(s.key);this.cooldown=.35;
    if(s.perfect)this.perfect++;
    this.emit('delivery',{id:s.id,name:s.name,points:add,perfect:s.perfect,priorityOnTime,precision:s.precision,grade:s.grade,streak:this.streak,lane:s.lane,originX:this.x,originDistance:this.distance,targetDistance:s.targetDistance??this.distance+s.delta,staged});
    if(this.completed.size===STOPS.length){if(this.crash)this.finishAfterRecovery=true;else this.finish();}
    return true;
  }
  advanceDelivery(){
    if(this.pendingDelivery&&this.clock-this.pendingDelivery.started>=(this.pendingDelivery.event.arrive??DELIVERY_TIMING.arrive)){
      const {s}=this.pendingDelivery;this.pendingDelivery=null;this.completeDelivery(s,true);
    }
  }
  beginCrash(h,side){
    if(this.crash)return;
    if(this.pendingDelivery&&(this.restartOnCrash||this.clock-this.pendingDelivery.started<DELIVERY_TIMING.release)){
      const id=this.pendingDelivery.s.id;this.pendingDelivery=null;this.emit('throwCancelled',{id});
    }
    const duration=this.restartOnCrash?3.35:(h.hard?CRASH_TIMING.hard:CRASH_TIMING.soft);
    const papersLost=this.papersRemaining;
    if(this.restartOnCrash){this.cargoLost=true;this.recipientWindows.clear();this.emit('papersScattered',{count:papersLost,side,distance:this.distance,x:this.x});}
    const nearest=LANES.reduce((best,v,i)=>Math.abs(v-this.x)<Math.abs(LANES[best]-this.x)?i:best,1)-1;
    this.crash={age:0,duration,side,hard:h.hard,fromX:this.x,lane:nearest,papersLost};
    this.recover=duration;this.immune=duration+.8;this.speed=0;this.brake=1;
    this.moveTime=0;this.queued=0;this.lateralVelocity=0;this.steer=0;this.lean=0;
  }
  finish(){
    if(this.result)return this.result;
    this.state='results';this.result=calculateResult(this);this.emit('finish',{result:this.result});return this.result;
  }
  step(dt){
    if(this.state!=='playing')return;
    dt=clamp(dt,0,.05);if(dt<=0)return;
    const previousClock=this.clock,previousX=this.x,previousSpeed=this.speed;
    this.clock+=dt;this.remaining=Math.max(0,this.remaining-dt);
    this.cooldown=Math.max(0,this.cooldown-dt);this.immune=Math.max(0,this.immune-dt);
    this.recover=Math.max(0,this.recover-dt);this.crossWait=Math.max(0,this.crossWait-dt);
    if(this.crash){
      const c=this.crash;c.age=Math.min(c.duration,c.age+dt);this.speed=0;this.brake=1;this.acceleration=0;
      const u=clamp((c.age/c.duration-.76)/.24,0,1);
      this.x=c.fromX+(LANES[c.lane+1]-c.fromX)*ease(u);
      if(c.age>=c.duration&&this.restartOnCrash){const events=this.events,attempt=this.id;Object.assign(this,new GameRun({level:this.level,assist:this.assist,restartOnCrash:true}));this.events=events;this.emit('restarted',{previousAttempt:attempt});return;}
      if(c.age>=c.duration){this.x=LANES[c.lane+1];this.lane=this.targetLane=c.lane;this.crash=null;this.recover=0;this.emit('recovered');}
      if(!this.restartOnCrash)this.advanceDelivery();this.syncRecipientWindow();if(!this.crash&&this.finishAfterRecovery){this.finishAfterRecovery=false;this.finish();}
      else if(!this.remaining)this.finish();return;
    }
    if(this.moveTime>0){
      this.moveTime=Math.max(0,this.moveTime-dt);
      const t=1-this.moveTime/this.moveDuration;
      this.x=this.moveFrom+(LANES[this.targetLane+1]-this.moveFrom)*smoother(t);
      if(this.moveTime===0){this.lane=this.targetLane;this.x=LANES[this.lane+1];const q=this.queued;this.queued=0;if(q)this.laneShift(q);}
    }
    // The lane's continuous path has zero acceleration/velocity at the ends;
    // visual steering follows physical lateral motion, not a binary lane flag.
    this.lateralVelocity=(this.x-previousX)/dt;
    this.steer=approachValue(this.steer,clamp(Math.atan2(this.lateralVelocity,Math.max(3,this.speed))*.54,-.32,.32),dt*2.7);
    this.lean=approachValue(this.lean,clamp(-this.lateralVelocity*.039,-.28,.28),dt*2.3);
    const before=this.distance,local=routeAt(before),lap=lapAt(before);
    const difficulty=difficultyAt(before,this.clock);
    if(difficulty.tier!==this.difficulty.tier)this.emit('stage',difficulty);
    this.difficulty=difficulty;
    // Start dogs well ahead; their independent clock continues while the
    // bicycle is stopped. No periodic repeat/teleport within the same lap.
    for(const h of this.hazards){
      if(h.type!=='dog'&&h.type!=='camel')continue;
      const occ=occurrence(h,before);
      if(occ.offset<=(h.crossLead||25)&&occ.offset>=-2&&!this.dogCrossings.has(occ.key))this.dogCrossings.set(occ.key,previousClock);
    }
    // Explicit clearance braking stops short of a cow/dog, never visually
    // shoves an animal away. Controls stay live, so the rider can steer out.
    let brakeTarget=null;
    for(const h of this.hazards){
      if(!h.animal)continue;
      const m=this.hazardMotion(h,before,this.clock);
      const safetyGap=hazardHalfLength(h)+.42,clear=m.delta-safetyGap;
      if(clear<-.65||clear>Math.max(3.0,this.speed*this.speed/(2*EMERGENCY_BRAKE)+2.1))continue;
      // Check imminent dog exit as well as current body, to avoid braking
      // for a dog already safely on the curb.
      const tApproach=Math.max(0,(m.delta+hazardHalfLength(h))/Math.max(2,this.speed));
      const mFuture=this.hazardMotion(h,before,this.clock+tApproach),side0=this.x-m.x,side1=this.x-mFuture.x;
      const sweptGap=side0*side1<=0?0:Math.min(Math.abs(side0),Math.abs(side1));
      if(sweptGap>hazardHalfWidth(h)+.38)continue;
      if(!brakeTarget||m.delta<brakeTarget.motion.delta)brakeTarget={h,motion:m,clear};
    }
    if(brakeTarget){
      const {h,motion:m}=brakeTarget;
      if(this.animalBrake!==m.key){
        this.animalBrake=m.key;this.animalBrakeAge=0;
        if(!this.hitKeys.has(m.key)){
          this.hitKeys.add(m.key);this.skillChain=0;this.streak=0;this.queued=0;
          this.emit('hit',{name:h.type,hard:false,braked:true,pips:this.pips,animal:true,id:h.id,side:Math.sign(this.x-m.x)||Math.sign(h.lane)||1});
        }
      }
      this.animalBrakeAge+=dt;
      // A stationary cow cannot clear the road itself. If ignored for two
      // seconds, a low-speed safety bypass keeps the accessible game moving.
      if(h.type==='cow'&&this.animalBrakeAge>2.1&&this.moveTime===0&&Math.abs(this.x-m.x)<hazardHalfWidth(h)+.38){
        const dir=h.lane===-1?1:h.lane===1?-1:(this.lane===-1?1:-1);
        this.laneShift(dir);
      }
    }else{this.animalBrake=null;this.animalBrakeAge=0;}
    const steeringCost=Math.min(1.15,Math.abs(this.lateralVelocity)*.14);
    let wanted=this.recover>0?2:Math.max(5,difficulty.cruise-steeringCost);
    // Timed delivery never sets a speed cap. Only hazards, turns and safety braking affect speed.
    // One finite automatic pedestrian wait per lap; cruise ramps down before it.
    if(!this.crossings.has(lap)&&local>=CROSSING-18&&local<CROSSING-5)wanted=Math.min(wanted,Math.sqrt(2*SERVICE_BRAKE*Math.max(.1,CROSSING-5-local)));
    if(local >= CROSSING-5 && local < CROSSING && !this.crossings.has(lap)){
      this.crossings.add(lap);this.crossWait=CROSSING_WAIT;this.emit('crossing');
    }
    if(brakeTarget)wanted=Math.min(wanted,Math.sqrt(2*EMERGENCY_BRAKE*Math.max(0,brakeTarget.clear-.18)));
    const brakeRate=brakeTarget?EMERGENCY_BRAKE:SERVICE_BRAKE;
    this.speed=this.crossWait>0?0:approachValue(this.speed,wanted,dt*(wanted>this.speed?DRIVE_ACCEL:brakeRate));
    let advance=this.speed*dt;
    if(brakeTarget){
      // A fixed physics stop-line handles even directly injected test poses,
      // but never subtracts distance or teleports the cyclist backwards.
      advance=Math.min(advance,Math.max(0,brakeTarget.clear-.025));
      if(advance<.00001)this.speed=0;
    }
    this.acceleration=(this.speed-previousSpeed)/dt;this.brake=clamp(-this.acceleration/EMERGENCY_BRAKE,0,1);
    this.distance+=advance;this.wheelTravel+=Math.hypot(advance,this.x-previousX);
    const after=this.distance;
    for(const h of this.hazards){
      if(h.animal)continue; // separately handled as non-contact clearance
      const a=this.hazardMotion(h,before,previousClock),b=this.hazardMotion(h,after,this.clock);
      const key=a.key,halfLength=hazardHalfLength(h);
      if(this.hitKeys.has(key)||a.delta < -halfLength||b.delta>halfLength||a.key!==b.key)continue;
      // Sweep lateral position over the frame; prevents ghosting on rapid
      // switches and uses the exact same motion object as the renderer.
      const side0=previousX-a.x,side1=this.x-b.x,sweep=side0*side1<=0?0:Math.min(Math.abs(side0),Math.abs(side1));
      if(sweep>hazardHalfWidth(h))continue;
      this.hitKeys.add(key);
      if(this.immune>0)continue;
      if(h.hard){
        this.hardHits++;this.pips--;this.streak=0;this.skillChain=0;this.beginCrash(h,Math.sign(this.x-b.x)||Math.sign(h.lane)||1);
        this.emit('hit',{name:h.type,hard:true,pips:this.pips,animal:false,id:h.id,side:Math.sign(this.x-b.x)||Math.sign(h.lane)||1});
        if(!this.restartOnCrash&&this.pips<=0){this.pips=1;this.remaining=Math.max(0,this.remaining-12);this.emit('checkpoint');}
      }else{this.beginCrash(h,Math.sign(this.x-b.x)||1);this.skillChain=0;this.emit('hit',{name:h.type,hard:false,id:h.id,side:Math.sign(this.x-b.x)||1});}
    }
    // One clean-line reward per nearby hard obstacle; close-call rewards only
    // for moving vehicles, never animals. No reward for steering into danger.
    for(const h of this.hazards){
      if(h.animal||!h.hard)continue;
      const a=this.hazardMotion(h,before,previousClock),b=this.hazardMotion(h,after,this.clock),key=a.key;
      if(this.clearedKeys.has(key)||a.key!==b.key||a.delta< -hazardHalfLength(h)||b.delta>= -hazardHalfLength(h))continue;
      this.clearedKeys.add(key);
      const gap=Math.abs(this.x-b.x)-hazardHalfWidth(h),side=Math.sign(this.x-b.x)||1;
      if(this.hitKeys.has(key)||this.recover||gap<.15||gap>4.8)continue;
      this.skillChain++;this.bestSkillChain=Math.max(this.bestSkillChain,this.skillChain);
      if(h.approach&&gap>=.35&&gap<=1.55){this.nearMissPoints+=15;this.emit('nearMiss',{id:h.id,name:h.type,points:15,chain:this.skillChain,side});}
      else {this.cleanPassPoints+=5;this.cleanPasses++;this.emit('cleanPass',{id:h.id,name:h.type,points:5,chain:this.skillChain,side});}
    }
    this.advanceDelivery();this.syncRecipientWindow();
    if(this.remaining>0&&this.assist&&this.opportunity?.perfect)this.deliver();
    for(const s of STOPS){
      const key=`${lap}:${s.id}`, exit=lap*ROUTE_LENGTH+s.at+PAD_HALF;
      if(!this.completed.has(s.id)&&this.pendingDelivery?.s.id!==s.id&&!this.passed.has(key)&&before<=exit&&this.distance>exit){
        this.passed.add(key);this.recipientWindows.delete(key);this.streak=0;this.emit('miss',{name:s.name});
      }
    }
    if(this.remaining<=0)this.finish();
  }
}
export function commitResult(profile,result){
  if(profile.processed.includes(result.id))return profile;
  return {...profile,coins:profile.coins+result.coins,xp:profile.xp+result.xp,
    best:Math.max(profile.best,result.score),processed:[...profile.processed,result.id].slice(-100)};
}
export const defaultProfile=()=>({coins:0,xp:0,best:0,processed:[]});
