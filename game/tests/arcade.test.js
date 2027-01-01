import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GameRun,STOPS,HAZARDS,LANES,ROUTE_LENGTH,CRUISE_SPEED,START_SPEED,hazardDelta,hazardMotion,hazardHalfLength,difficultyAt} from '../src/core.js';
import {createCharacterArt,CITIZENS} from '../src/characters.js';
import {SceneView} from '../src/scene.js';

const tick=(r,n)=>{for(let i=0;i<n;i++)r.step(1/60);};
const inLane=(r,l)=>{r.lane=r.targetLane=l;r.x=LANES[l+1];r.moveTime=0;r.queued=0;};
test('arcade cruise progresses from a readable warm-up; timed delivery does not automatically slow',()=>{
  const r=new GameRun();assert.equal(r.speed,START_SPEED);assert.ok(difficultyAt(210,45).cruise>CRUISE_SPEED);tick(r,60);assert.ok(r.distance>7&&r.distance<10.6);
  r.distance=STOPS[0].at-11;inLane(r,-1);
  while(r.distance<STOPS[0].at-1)r.step(1/60);
  assert.ok(r.speed>8);assert.ok(r.opportunity);
});
test('two oncoming vehicle classes use a faster relative approach and repeat by lap; animals do not',()=>{
  for(const type of ['rickshaw','scooter']){
    const h=HAZARDS.find(h=>h.type===type&&h.approach);assert.ok(h);
    assert.equal(hazardDelta(h,h.at),0);
    assert.ok(hazardDelta(h,h.at-10)>10);
    assert.ok(hazardDelta(h,h.at-10)-hazardDelta(h,h.at-8)>2);
    assert.ok(Math.abs(hazardDelta(h,h.at+ROUTE_LENGTH-10)-hazardDelta(h,h.at-10))<.00001);
  }
  for(const type of ['dog','cow']){const h=HAZARDS.find(h=>h.type===type);assert.ok(!h.approach);assert.equal(hazardDelta(h,h.at-10),10);}
});
test('oncoming traffic costs one stability pip only in the occupied lane',()=>{
  const h=HAZARDS.find(h=>h.type==='rickshaw'&&h.approach);
  const r=new GameRun();r.distance=h.at-.5;inLane(r,h.lane);tick(r,12);assert.equal(r.hardHits,1);assert.equal(r.pips,2);assert.equal(r.drain().filter(e=>e.type==='hit').length,1);
  const safe=new GameRun();safe.distance=h.at-1;inLane(safe,0);tick(safe,18);assert.equal(safe.hardHits,0);
});
test('animal encounter triggers nonviolent emergency-brake event without duplicate hits',()=>{
  const h=HAZARDS.find(h=>h.type==='dog');const r=new GameRun();r.clock=8;r.distance=h.at-4.0;r.speed=9;inLane(r,0);r.dogCrossings.set('0:'+h.id,r.clock-h.crossDuration*.5);tick(r,10);
  const event=r.drain().find(e=>e.type==='hit');assert.equal(event.animal,true);assert.equal(event.braked,true);assert.equal(event.hard,false);assert.equal(event.id,h.id);assert.equal(r.pips,3);
  tick(r,90);assert.equal(r.hardHits,0);assert.equal(r.drain().filter(e=>e.type==='hit'&&e.animal).length,0);
});
test('v0.3 cast matches Indian character reference; no goat or chef',()=>{
 assert.ok(!HAZARDS.some(h=>h.type==='goat'));
 assert.ok(!STOPS.some(s=>s.id==='snack'));
 assert.equal(CITIZENS.chai.style,'lungi');assert.equal(CITIZENS.chai.prop,'kettle');
 assert.equal(CITIZENS.phool.prop,'garland');assert.equal(CITIZENS.florist.style,'sari');assert.equal(CITIZENS.florist.bindi,true);
 assert.equal(CITIZENS.kirana.glasses,true);assert.equal(CITIZENS.kirana.stache,true);
 assert.equal(STOPS.length,6);assert.ok(STOPS.find(s=>s.id==='florist'));
});
test('delivery event carries throw origin and exact customer target across a route loop',()=>{
  const r=new GameRun();const s=STOPS[0];r.distance=ROUTE_LENGTH+s.at-.25;inLane(r,s.lane);r.speed=4;
  assert.equal(r.deliver(),true);const e=r.drain().find(e=>e.type==='delivery');
  assert.equal(e.originX,LANES[0]);assert.equal(e.lane,-1);assert.equal(e.targetDistance,ROUTE_LENGTH+s.at);
});
test('all character variants retain geometric color detail after batching',()=>{
 const art=createCharacterArt();
 for(const role of Object.keys(CITIZENS)){
  const r=art.citizen(role);let draws=0,triangles=0,colors=new Set();
  r.root.traverse(o=>{if(o.isMesh){draws++;triangles+=o.geometry.attributes.position.count/3;const c=o.geometry.attributes.color;assert.ok(c);for(let i=0;i<c.count;i+=10)colors.add([c.getX(i),c.getY(i),c.getZ(i)].map(x=>x.toFixed(2)).join(','));}});
  assert.equal(draws,1);assert.ok(colors.size>=9);assert.ok(triangles<23000);
  const b=new THREE.Box3().setFromObject(r.root);assert.ok(b.max.y-b.min.y>1.9);
 }
 for(const kind of ['rickshaw','scooter'])assert.ok(art.traffic(kind).wheels.length>=2);
 for(const kind of ['dog','cow'])assert.equal(art.animal(kind).legs.length,4);
});
test('real Three.js scene construction and updates: paper flight, traffic, characters, replay reset',()=>{
 const previousWindow=globalThis.window,previousDocument=globalThis.document;
 const ctx={createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){}};
 globalThis.window={devicePixelRatio:1,addEventListener(){}};
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 try{
  const renderer={domElement:{addEventListener(){}},setClearColor(){},setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);},info:{render:{calls:0,triangles:0}}};
  const view=new SceneView({clientWidth:390,clientHeight:844,appendChild(){}},{quality:'auto',motion:false},{renderer});
  assert.equal(view.pads.length,6);assert.ok(view.streetPeople.length>=10);
  const r=new GameRun();r.distance=STOPS[0].at-.25;inLane(r,-1);r.speed=4;
  assert.equal(r.deliver(),true);const e=r.drain().find(e=>e.type==='delivery');view.throwPaper(e);
  view.update(r,.20,true);assert.equal(view.paper.visible,true);assert.ok(Number.isFinite(view.paper.position.x));
  assert.equal(view.player.cargo.filter(p=>p.visible).length,5);
  for(const leg of view.player.legs){assert.ok(Math.abs(leg.foot.position.y+view.player.rider.position.y-leg.pedal.position.y-.09)<.0001);assert.ok(Math.abs(leg.foot.position.z+view.player.rider.position.z-leg.pedal.position.z+.06)<.0001);}
  const oldSlots=view.streetPeople.filter(p=>p.tile>=3&&p.tile<=5).map(p=>[p,p.tile,p.rig.root]);r.distance+=12;view.update(r,.01,true);for(const [p,tile,root] of oldSlots){assert.equal(p.tile,tile);assert.equal(p.rig.root,root);}
  r.distance=STOPS[0].at-.25;view.update(r,0,true);
  const pad=view.pads[0];assert.equal(pad.pad.visible,false);assert.equal(pad.customer.visible,true);
  const projected=new THREE.Vector3(0,1.45,0).applyMatrix4(pad.customer.matrixWorld).project(view.camera);assert.ok(Math.abs(projected.x)<1&&Math.abs(projected.y)<1,'portrait delivery customer remains in frame');
  const car=view.obstacles.find(o=>o.h.type==='rickshaw'&&o.h.approach);
  r.distance=car.h.at-10;view.update(r,.20,true);const first=car.g.position.z;
  r.distance+=2;view.update(r,.20,true);assert.ok(car.g.position.z>first+2);
  view.update(r,.20,true);assert.equal(view.paper.visible,false);
  const animal=view.obstacles.find(o=>o.h.type==='dog');r.distance=animal.h.at-.1;view.update(r,0,true);const old=animal.g.position.x;
  view.yieldAnimal({animal:true,id:animal.h.id});view.update(r,.4,true);assert.equal(animal.g.position.x,old,'visual contact must not shove dog across lane');
  r.dogCrossings.set('0:'+animal.h.id,r.clock-1);r.clock+=.4;view.update(r,.4,true);assert.notEqual(animal.g.position.x,old,'dog crossing follows authoritative clock');
  view.resetEffects();assert.equal(view.player.cargo.filter(p=>p.visible).length,6);assert.equal(view.paper.visible,false);assert.equal(view.animalYield.size,0);
 }finally{globalThis.window=previousWindow;globalThis.document=previousDocument;}
});
