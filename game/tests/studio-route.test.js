import test from 'node:test';
import assert from 'node:assert/strict';
import {frame,heading,curvature,ROAD_HALF,CHUNK,animalCycles,cadence} from '../src/v07/route.js';
import {HAZARDS} from '../src/core.js';
test('new winding route has unit tangents, continuous positions and safe curvature',()=>{for(let s=-20;s<900;s+=.5){const a=frame(s),b=frame(s+.5),r=frame(s,ROAD_HALF);assert.ok(Math.abs(Math.hypot(a.tx,a.tz)-1)<1e-9);assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-.5)<1e-7);assert.ok(Math.abs(Math.hypot(r.x-a.x,r.z-a.z)-ROAD_HALF)<1e-8);assert.ok(Math.abs(curvature(s))*ROAD_HALF<.2);assert.ok(Number.isFinite(heading(s)));}});
test('tile seams use the same frame; animal stride and crank speed track travel',()=>{for(let s=CHUNK;s<300;s+=CHUNK){const a=frame(s-.0001),b=frame(s+.0001);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.00021);}assert.ok(cadence(10)<cadence(0));for(const h of HAZARDS.filter(h=>h.animal)){if(h.type==='cow'){assert.equal(animalCycles(h,h.at-12),0);assert.equal(animalCycles(h,h.at+5),0);}else{assert.equal(animalCycles(h,h.at-35),0);assert.ok(animalCycles(h,h.at-12)>0);assert.ok(animalCycles(h,h.at-3)>animalCycles(h,h.at-12));}}});
