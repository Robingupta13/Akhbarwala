import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {FollowCamera,projectBounds,riderBounds} from '../src/v08/camera.js';
import {frame,grade,slope,DISTRICTS,districtAt} from '../src/v08/route.js';
import {ribbon} from '../src/v08/street.js';
import {HAZARDS,GameRun,hazardCue,WARNING_SECONDS,CROSSING_WAIT,CROSSING,LANES,STEP_SECONDS} from '../src/core.js';
test('all six districts have distinct identities, continuous route grades and aligned ribbon vertices',()=>{
 assert.equal(new Set(DISTRICTS.map(d=>districtAt((d.start+d.end)/2))).size,6);
 const mat=new T.MeshStandardMaterial(),m=ribbon(13.1,14.4,-4.32,4.32,.0,mat);
 assert.ok(Math.abs(m.geometry.attributes.position.getY(0)-grade(13.1))<.0001);
 assert.ok(Math.abs(m.geometry.attributes.position.getY(m.geometry.attributes.position.count-1)-grade(14.4))<.0001);
 for(let d=0;d<292;d+=.7)assert.ok(Math.abs(slope(d))<.065);
});
test('rider full-body envelope stays within frame during lane switches at mobile and desktop aspect ratios',()=>{
 for(const aspect of [.40,390/844,414/736,768/1024,1,16/9,2.4])for(const reduced of [true,false]){
   const camera=new T.PerspectiveCamera(),f=new FollowCamera(camera);let min=1,max=-1;
   for(let i=0;i<1000;i++){
    let d=i*.19,lane=2.65*Math.sin(i*.10);
    if(i%111===0)f.impulse(1,.21);
    const b=f.update(d,lane,12.2,1/60,{aspect,reduced});
    assert.ok(b.minX>-.97&&b.maxX<.97&&b.minY>-.97&&b.maxY<.97,`clipped at ${aspect}, ${d} ${JSON.stringify(b)}`);
    min=Math.min(min,b.minY);max=Math.max(max,b.maxY);
   }
 }
});
test('warning horizon includes all approaching hazards at least three seconds before contact',()=>{
 for(const h of HAZARDS){const d=h.at-3.15*12.2;const q=hazardCue(h,d,12.2,0,LANES[h.lane+1]);assert.ok(q.visible,h.id);const predicted=hazardCue(h,d,12.2,0,h.type==='dog'?q.predictedX:LANES[h.lane+1]);assert.ok(predicted.threat,h.id);assert.ok(q.seconds<=WARNING_SECONDS);}
});
test('crossing duration, advance warning and zero speed at crossing',()=>{
 const r=new GameRun({restartOnCrash:false});r.distance=CROSSING-13;let before=r.speed;for(let i=0;i<1200&&r.crossWait===0;i++)r.step(STEP_SECONDS);
 assert.ok(r.crossWait>3.4);assert.equal(r.speed,0);assert.ok(r.distance<CROSSING-4.5);const d=r.distance;
 for(let i=0;i<180;i++)r.step(STEP_SECONDS);assert.equal(r.distance,d);assert.equal(CROSSING_WAIT,3.5);
});
test('near-miss reward is single-shot and excluded for animals',()=>{
 const r=new GameRun();r.distance=54.6;r.speed=12.2;r.x=0;r.lane=r.targetLane=0;for(let i=0;i<30;i++)r.step(STEP_SECONDS);
 assert.equal(r.nearMissPoints,15);assert.equal(r.drain().filter(e=>e.type==='nearMiss').length,1);
 r.distance=67;r.x=-2.65;r.lane=-1;for(let i=0;i<30;i++)r.step(STEP_SECONDS);assert.equal(r.nearMissPoints,15);
});
