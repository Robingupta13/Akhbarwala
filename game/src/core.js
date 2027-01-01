/** Engine-independent rules. Distances are metres, times seconds. No rendering, DOM or audio. */
export const LANES = [-2.65, 0, 2.65];
export const ROUTE_LENGTH = 292;
export const SHIFT_SECONDS = 180;
export const STEP_SECONDS = 1/60; // fixed simulation step; independent of render rate
export const CRUISE_SPEED = 10.6; // 38.2 km/h arcade cruise; slows automatically for deliveries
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
  {id:'auto-early',type:'rickshaw',lane:-1,at:55,hard:true,approach:.76},
  {id:'puddle-1',type:'puddle',lane:-1,at:62,hard:false},
  {id:'dog-1',type:'dog',lane:0,at:68,hard:true,approach:.28,animal:true},
  {id:'scooter-early',type:'scooter',lane:-1,at:85,hard:true,approach:1.0},
  {id:'cart-1',type:'cart',lane:0,at:94,hard:true,moves:true},
  {id:'auto-1',type:'rickshaw',lane:1,at:109,hard:true,approach:.80},
  {id:'dog-2',type:'dog',lane:1,at:132,hard:true,approach:.25,animal:true},
  {id:'hole-2',type:'manhole',lane:0,at:141,hard:true},
  {id:'gate-1',type:'gate',lane:-1,at:151,hard:true},
  {id:'cow-1',type:'cow',lane:-1,at:176,hard:true,approach:.13,animal:true},
  {id:'puddle-2',type:'puddle',lane:0,at:185,hard:false},
  {id:'cow-2',type:'cow',lane:-1,at:191,hard:true,approach:.15,animal:true},
  {id:'scooter-1',type:'scooter',lane:1,at:200,hard:true,approach:1.0},
  {id:'dog-3',type:'dog',lane:-1,at:224,hard:true,approach:.29,animal:true},
  {id:'hole-3',type:'manhole',lane:0,at:231,hard:true},
  {id:'auto-3',type:'rickshaw',lane:-1,at:239,hard:true,approach:.88},
  {id:'cones-2',type:'cone',lane:1,at:245,hard:false},
  {id:'dog-4',type:'dog',lane:0,at:269,hard:true,approach:.24,animal:true},
  {id:'crate-1',type:'crate',lane:-1,at:277,hard:true},
]);
export const CROSSING_WAIT=3.5;
export const CROSSING = 105; // a guaranteed safe automated stop at the zebra crossing
export const PAD_HALF = 2.8;
export const MEDALS = Object.freeze({bronze:750,silver:1350,gold:2200}); // provisional 6-stop calibration
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=x=>x*x*(3-2*x);
export function lapAt(distance){return Math.floor(distance/ROUTE_LENGTH);}
export function routeAt(distance){return distance-lapAt(distance)*ROUTE_LENGTH;}
export function forwardDistance(from,at){let d=at-routeAt(from); if(d < -PAD_HALF) d+=ROUTE_LENGTH; return d;}
// Oncoming traffic meets the rider at authored distance, moving towards +Z at a
// fraction of bicycle travel. This keeps encounters fair and reproducible even
// after automatic delivery slowdowns or crossing stops; visuals and collision share this mapping.
export function hazardDelta(h,distance){let delta=h.at-routeAt(distance);if(delta < -10)delta+=ROUTE_LENGTH;return delta*(1+(h.approach||0));}
export function hazardHalfLength(h){return ({rickshaw:1.65,scooter:1.35,cow:1.4,dog:.84}[h.type]||1.05);}
export function hazardHalfWidth(h){return ({rickshaw:1.24,scooter:.88,cow:1.03,dog:.77,manhole:.86}[h.type]||.95);}
// Time-to-contact uses relative speed and the collider edge (not display distance).
// Use the maximum cruise rate as a conservative warning horizon even while braking.
export const WARNING_SECONDS=3.25;
export function hazardCue(h,distance,speed,clock=0,x=0){
  const delta=hazardDelta(h,distance),relative=1+(h.approach||0);
  const seconds=Math.max(0,(delta-hazardHalfLength(h))/Math.max(.4,Math.max(speed,12.2)*relative));
  const lateral=Math.abs(hazardX(h,clock)-x);
  return {h,delta,seconds,lateral,visible:delta>-.4&&seconds<=WARNING_SECONDS,threat:lateral<=hazardHalfWidth(h)+.55};
}
export function hazardX(h,clock){return LANES[h.lane+1]+(h.moves? Math.sin(clock*.9)*.44:0);}
export function deliveryPoints(base,streak,perfect,priorityOnTime){
  return Math.floor(base*(4+Math.min(streak,4))/4)+(perfect?50:0)+(priorityOnTime?30:0);
}
export function calculateResult(run){
  const complete=run.completed.size===STOPS.length;
  const delivery=run.points, nearMiss=run.nearMissPoints||0, time=Math.floor(clamp(run.remaining,0,60))*15;
  const safety=run.hardHits===0?300:0, completion=complete?200:0;
  const score=Math.max(0,delivery+nearMiss+time+safety+completion);
  let medal=null;
  if(run.completed.size>=Math.ceil(STOPS.length*.6)){
    if(complete&&run.hardHits<=1&&score>=MEDALS.gold)medal='Gold';
    else if(score>=MEDALS.silver)medal='Silver';
    else if(score>=MEDALS.bronze)medal='Bronze';
  }
  const baseXP=20*run.completed.size, medalXP=({Bronze:50,Silver:100,Gold:150}[medal]||0);
  return Object.freeze({id:run.id,complete,count:run.completed.size,score,delivery,nearMiss,time,safety,completion,medal,
    coins:Math.min(Math.floor(score/100),complete?50:10),
    baseXP,medalXP,xp:baseXP+medalXP,hardHits:run.hardHits,perfect:run.perfect});
}
let nextId=0;
export class GameRun {
  constructor({assist=false,id}={}){
    this.id=id||globalThis.crypto?.randomUUID?.()||`run-${Date.now()}-${++nextId}`;
    this.assist=assist; this.state='playing'; this.clock=0; this.remaining=SHIFT_SECONDS;
    this.distance=0;this.speed=CRUISE_SPEED;this.lane=0;this.x=0;this.targetLane=0;this.moveFrom=0;this.moveTime=0;this.queued=0;
    this.completed=new Set();this.passed=new Set();this.hitKeys=new Set();this.crossings=new Set();
    this.points=0;this.nearMissPoints=0;this.clearedKeys=new Set();this.streak=0;this.perfect=0;this.hardHits=0;this.pips=3;
    this.recover=0;this.immune=0;this.cooldown=0;this.crossWait=0;this.events=[];this.result=null;
  }
  emit(type,data={}){this.events.push({type,...data});}
  drain(){const out=this.events;this.events=[];return out;}
  pause(){if(this.state==='playing'){this.state='paused';this.queued=0;this.emit('pause');}}
  resume(){if(this.state==='paused'){this.state='playing';this.queued=0;this.emit('resume');}}
  laneShift(dir){
    if(this.state!=='playing'||![-1,1].includes(dir)||this.recover>0)return false;
    if(this.moveTime>0){if(!this.queued)this.queued=dir;return false;}
    let next=this.lane+dir;
    if(next < -1 || next > 1){this.emit('boundary');return false;}
    this.targetLane=next;this.moveFrom=this.x;this.moveTime=.32;this.emit('lane',{lane:next});return true;
  }
  /** Normalize one simulation tick of discrete steering edges. Opposites cancel. */
  applySteering(left,right){
    if(Boolean(left)===Boolean(right))return false;
    return this.laneShift(left?-1:1);
  }
  get papersRemaining(){return STOPS.length-this.completed.size;}
  get nextStop(){
    return STOPS.filter(s=>!this.completed.has(s.id)).map(s=>({...s,delta:forwardDistance(this.distance,s.at)})).sort((a,b)=>a.delta-b.delta)[0]||null;
  }
  get opportunity(){
    const s=this.nextStop;
    if(!s || Math.abs(s.delta)>PAD_HALF || this.state!=='playing'||this.recover>0||this.cooldown>0) return null;
    if(this.speed>(s.fragile?3.5:5)+.001)return null;
    if(this.lane!==s.lane || this.moveTime>0 || Math.abs(this.x-LANES[s.lane+1])>.25)return null;
    return {...s,phase:clamp((PAD_HALF-s.delta)/(PAD_HALF*2),0,1),perfect:Math.abs(s.delta)<=PAD_HALF*.25};
  }
  deliver(){
    if(this.state!=='playing') return false;
    const s=this.opportunity;
    if(!s){this.emit('invalid',{reason:this.nextStop&&Math.abs(this.nextStop.delta)<=PAD_HALF?'LINE UP WITH THE GLOWING LANE':'WAIT FOR THE DELIVERY ZONE'});return false;}
    const priorityOnTime=Boolean(s.priority&&this.clock<=s.priority);
    if(s.priority&&!priorityOnTime)this.streak=0;
    const add=deliveryPoints(s.base,this.streak,s.perfect,priorityOnTime);
    this.points+=add;this.streak++;this.completed.add(s.id);this.cooldown=.35;
    if(s.perfect)this.perfect++;
    this.emit('delivery',{id:s.id,name:s.name,points:add,perfect:s.perfect,priorityOnTime,streak:this.streak,lane:s.lane,originX:this.x,originDistance:this.distance,targetDistance:this.distance+s.delta});
    if(this.completed.size===STOPS.length)this.finish();
    return true;
  }
  finish(){
    if(this.result)return this.result;
    this.state='results';this.result=calculateResult(this);this.emit('finish',{result:this.result});return this.result;
  }
  step(dt){
    if(this.state!=='playing')return;
    dt=clamp(dt,0,.05);
    this.clock+=dt;this.remaining=Math.max(0,this.remaining-dt);
    this.cooldown=Math.max(0,this.cooldown-dt);this.immune=Math.max(0,this.immune-dt);
    this.recover=Math.max(0,this.recover-dt);this.crossWait=Math.max(0,this.crossWait-dt);
    if(this.moveTime>0){
      this.moveTime=Math.max(0,this.moveTime-dt);
      this.x=this.moveFrom+(LANES[this.targetLane+1]-this.moveFrom)*ease(1-this.moveTime/.32);
      if(this.moveTime===0){this.lane=this.targetLane;this.x=LANES[this.lane+1];let q=this.queued;this.queued=0;if(q)this.laneShift(q);}
    }
    const before=this.distance, local=routeAt(before), lap=lapAt(before);
    const stop=this.nextStop;
    let wanted=this.recover>0?2:Math.min(12.2,CRUISE_SPEED+this.distance/240);
    if(stop&&Math.abs(stop.delta)<16)wanted=Math.min(wanted,stop.fragile?2.9:4.2);
    // This crossing has one finite auto-wait per lap; never asks the player to brake.
    if(!this.crossings.has(lap)&&local>=CROSSING-14&&local<CROSSING-5)wanted=Math.min(wanted,Math.max(2.5,(CROSSING-5-local)*1.12));
    if(local >= CROSSING-5 && local < CROSSING && !this.crossings.has(lap)){
      this.crossings.add(lap); this.crossWait=CROSSING_WAIT; this.emit('crossing');
    }
    if(this.crossWait>0){this.speed=0;}else this.speed+=(wanted-this.speed)*Math.min(1,dt*7);
    this.distance+=this.speed*dt;
    for(const h of HAZARDS){
      const at=lap*ROUTE_LENGTH+h.at, key=`${lap}:${h.id}`;
      const approach=1+(h.approach||0), halfLength=hazardHalfLength(h);
      if(this.hitKeys.has(key)||(at-before)*approach < -halfLength||(at-this.distance)*approach>halfLength)continue;
      if(Math.abs(this.x-hazardX(h,this.clock))>hazardHalfWidth(h))continue;
      this.hitKeys.add(key);
      if(this.immune>0)continue;
      if(h.hard){
        this.hardHits++;this.pips--;this.streak=0;this.recover=1.1;this.immune=1.65;this.queued=0;
        this.emit('hit',{name:h.type,hard:true,pips:this.pips,animal:Boolean(h.animal),id:h.id,side:Math.sign(this.x-hazardX(h,this.clock))||Math.sign(h.lane)||1});
        if(this.pips<=0){this.pips=1;this.remaining=Math.max(0,this.remaining-12);this.distance+=3;this.x=0;this.lane=0;this.targetLane=0;this.moveTime=0;this.emit('checkpoint');}
      }else{this.recover=.7;this.immune=.7;this.emit('hit',{name:h.type,hard:false,id:h.id,side:Math.sign(this.x-hazardX(h,this.clock))||1});}
    }
    // Reward safely clearing a nearby moving vehicle; never incentivize close
    // encounters with people or animals. One event per hazard per lap.
    for(const h of HAZARDS){
      if(!h.approach||h.animal)continue;
      const key=lap+':'+h.id,at=lap*ROUTE_LENGTH+h.at,edge=at+hazardHalfLength(h)/(1+h.approach);
      if(this.clearedKeys.has(key)||!(before<=edge&&this.distance>edge))continue;
      this.clearedKeys.add(key);
      const gap=Math.abs(this.x-hazardX(h,this.clock))-hazardHalfWidth(h);
      if(!this.hitKeys.has(key)&&!this.recover&&gap>=.35&&gap<=1.55){this.nearMissPoints+=15;this.emit('nearMiss',{id:h.id,name:h.type,points:15,side:Math.sign(this.x-hazardX(h,this.clock))||1});}
    }
    if(this.remaining>0&&this.assist&&this.opportunity?.perfect)this.deliver();
    for(const s of STOPS){
      const key=`${lap}:${s.id}`, exit=lap*ROUTE_LENGTH+s.at+PAD_HALF;
      if(!this.completed.has(s.id)&&!this.passed.has(key)&&before<=exit&&this.distance>exit){
        this.passed.add(key);this.streak=0;this.emit('miss',{name:s.name});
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
