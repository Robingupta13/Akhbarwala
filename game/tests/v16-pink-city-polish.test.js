import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {GameRun,STOPS,LANES,recipientLead,RECIPIENT_SECONDS,STEP_SECONDS,PINK_HAZARDS} from '../src/core.js';
import {crashPose} from '../src/v14-recovery.js';
import {regionRole,vendorRole,PINK_ROLES,cityPalette} from '../src/v16/region.js';
import {SkinnedCast} from '../src/animation/skinned-cast.js';
import meta from '../assets/characters/v16/camel-meta.json' with {type:'json'};
import region from '../assets/characters/v16/regional-meta.json' with {type:'json'};
const tick=(r,n)=>{for(let i=0;i<n;i++)r.step(STEP_SECONDS);};
test('v16 both hard and soft impacts empty actual cargo, scatter once, lock controls and restart the same city',()=>{
 for(const level of ['dilli','pink'])for(const hard of [true,false]){
  const r=new GameRun({level});r.completed.add('chai');r.points=100;r.distance=42;const id=r.id;
  r.beginCrash({hard},1);assert.equal(r.papersRemaining,0);assert.equal(r.crash.papersLost,5);assert.equal(r.deliveryWindow,null);
  assert.equal(r.drain().filter(e=>e.type==='papersScattered'&&e.count===5).length,1);
  assert.equal(r.laneShift(-1),false);assert.equal(r.tapRecipient('kirana'),false);
  tick(r,120);assert.equal(r.distance,42);assert.equal(r.papersRemaining,0);
  tick(r,90);assert.notEqual(r.id,id);assert.equal(r.level,level);assert.equal(r.papersRemaining,6);assert.equal(r.completed.size,0);assert.equal(r.points,0);assert.ok(r.distance<2);assert.equal(r.crash,null);assert.equal(r.drain().filter(e=>e.type==='restarted').length,1);
 }
});
test('v16 red target window only opens near actual recipient, no advance timer or slow-down',()=>{
 const r=new GameRun();r.distance=0;r.syncRecipientWindow();assert.equal(r.deliveryWindow,null);
 r.distance=STOPS[0].at-recipientLead(r.speed)-.1;r.syncRecipientWindow();assert.equal(r.deliveryWindow,null);
 r.distance+=.12;r.syncRecipientWindow();assert.equal(r.deliveryWindow.remaining,RECIPIENT_SECONDS);const speed=r.speed;tick(r,30);assert.ok(r.speed>=speed);assert.equal(r.deliveryWindow.id,'chai');
 r.beginCrash({hard:true},1);assert.equal(r.deliveryWindow,null);
});
test('v16 fall choreography has launched body, low ground contact, braced rise and remount',()=>{
 const d=3.35,air=crashPose(.1*d,d,1),down=crashPose(.32*d,d,1),rise=crashPose(.69*d,d,1),end=crashPose(d,d,1);
 assert.ok(air.bodyY>1.5);assert.ok(down.bodyY<.4&&Math.abs(down.bikeRoll)>1.3);assert.ok(rise.bodyY>down.bodyY);assert.equal(end.phase,'ride');assert.equal(end.blend,0);
});
test('v16 all human roles have dedicated original region assets, city palettes and market role distribution differ',()=>{
 for(const role of PINK_ROLES){assert.ok(region[regionRole('pink',role)]);assert.equal(regionRole('dilli',role),role);}
 assert.equal(new Set(Array.from({length:6},(_,i)=>vendorRole(Math.floor(i/2),i%2?1:-1))).size,6);
 assert.notDeepEqual(cityPalette('pink'),cityPalette('dilli'));
});
test('v16 fused sculpt GLB is skinned and animated; camel uses true crossing travel rather than gliding',async()=>{
 const b=fs.readFileSync(new URL('../assets/characters/v16/camel.glb',import.meta.url)),cast=await SkinnedCast.parse({camel:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},m=>m,{camel:meta});
 const rig=cast.instantiate('camel');assert.ok(meta.sculptVertices>15000);assert.ok(rig.bones.size>=19);assert.ok(rig.actions.has('Walk'));assert.ok(rig.actions.has('Look'));
 rig.sample([{name:'Walk',time:0,weight:1}]);const a=rig.bones.get('FLshin').quaternion.clone();rig.sample([{name:'Walk',time:.35,weight:1}]);assert.ok(a.angleTo(rig.bones.get('FLshin').quaternion)>.04);
 const r=new GameRun({level:'pink'}),h=PINK_HAZARDS.find(h=>h.type==='camel');r.hazards=[h];r.distance=h.at-h.crossLead;tick(r,90);assert.ok(r.hazardMotion(h).crossing);assert.ok(r.hazardMotion(h).travel>0);
});
