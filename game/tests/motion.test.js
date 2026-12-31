import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {animateCitizen,animateAnimal,pedalKnee,stride,TAU} from '../src/animation/motion.js';
import {createCharacterArt} from '../src/characters.js';
import {CRUISE_SPEED,STOPS,GameRun,LANES} from '../src/core.js';
test('cruise increases by at least 25%, and cargo is consumed only by accepted throws',()=>{
 const run=new GameRun();assert.ok(CRUISE_SPEED>=8.2*1.25);assert.equal(run.papersRemaining,6);
 assert.equal(run.deliver(),false);assert.equal(run.papersRemaining,6);
 const stop=STOPS[0];run.distance=stop.at;run.speed=4;run.lane=run.targetLane=stop.lane;run.x=LANES[stop.lane+1];
 assert.equal(run.deliver(),true);assert.equal(run.papersRemaining,5);assert.equal(run.deliver(),false);assert.equal(run.papersRemaining,5);
 assert.equal(new GameRun().papersRemaining,6);
});
test('pedal IK preserves two segment lengths in sagittal plane, in all crank poses',()=>{
 const hip=[.17,.02,0];
 for(let i=0;i<36;i++){
  const a=i*TAU/36,ankle=[.29,.52+.17*Math.sin(a)-1.19+.09,.12+.17*Math.cos(a)-.18];
  const knee=pedalKnee(hip,ankle,.44,.44);
  assert.ok(Math.abs(Math.hypot(knee[1]-hip[1],knee[2]-hip[2])-.44)<.0001);
  assert.ok(Math.abs(Math.hypot(knee[1]-ankle[1],knee[2]-ankle[2])-.44)<.0001);
  assert.ok(knee[2]<hip[2]);
 }
});
test('citizen articulated joints, props attached to hands, independent vendor poses and reduced motion',()=>{
 const art=createCharacterArt(),tea=art.citizen('chai',{animated:true}),flower=art.citizen('phool',{animated:true});
 const prop=tea.arms[1].hand.children.find(x=>x.isGroup);assert.ok(prop);tea.root.updateMatrixWorld(true);
 const p=prop.getWorldPosition(new THREE.Vector3());animateCitizen(tea,.62);animateCitizen(flower,.62);assert.notEqual(tea.arms[1].elbow.rotation.x,flower.arms[1].elbow.rotation.x);
 assert.ok(prop.getWorldPosition(new THREE.Vector3()).distanceTo(p)>.02);
 animateCitizen(tea,1.3,{walking:true});assert.notEqual(tea.legs[0].rotation.x,tea.legs[1].rotation.x);
 animateCitizen(tea,1.3,{walking:true,reduced:true});assert.equal(tea.legs[0].rotation.x,0);assert.equal(tea.legs[0].knee.rotation.x,0);
 assert.ok(stride(.82*TAU).knee>.6);
});
test('cow walks in four beats, dog trots in diagonal pairs; head and tail are free joints',()=>{
 const art=createCharacterArt(),dog=art.animal('dog'),cow=art.animal('cow');
 animateAnimal(dog,.21,{time:1});animateAnimal(cow,.21,{time:1});
 assert.equal(dog.legs[0].l.rotation.x,dog.legs[3].l.rotation.x);
 assert.notEqual(cow.legs[0].l.rotation.x,cow.legs[3].l.rotation.x);
 assert.notEqual(dog.legs[0].l.rotation.x,dog.legs[1].l.rotation.x);
 assert.notEqual(dog.tail.rotation.y,0);assert.notEqual(cow.head.rotation.x,0);
 animateAnimal(dog,.21,{reduced:true});assert.equal(dog.legs[0].l.rotation.x,0);assert.equal(dog.tail.rotation.y,0);
});
