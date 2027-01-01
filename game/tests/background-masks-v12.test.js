import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {applyBackgroundMask,backgroundGeometryFingerprint,decodeBackgroundMask,BACKGROUND_FINISH_MANIFEST as manifest} from '../src/v12/background-masks.js';
import {SURFACE,styleCharacterMesh} from '../src/v09/stylized.js';
import m05 from '../assets/characters/v05/manifest.json' with {type:'json'};
import m11 from '../assets/characters/v11/manifest.partial.json' with {type:'json'};

const loader = new GLTFLoader();
const roles = Object.keys(m05.assets).filter(role => !['courier','dog','cow'].includes(role));
async function gltf(role,version='v05'){
  const b = fs.readFileSync(new URL(`../assets/characters/${version}/${role}.glb`,import.meta.url));
  return [await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),''),b];
}
function mesh(g){let out=null;g.scene.traverse(o=>{if(o.isSkinnedMesh){assert.equal(out,null);out=o;}});assert.ok(out);return out;}

test('all 12 background roles have pinned explicit semantic masks matching their original GLB accessors and clips',async()=>{
  assert.deepEqual(Object.keys(manifest.assets).sort(),roles.sort());
  assert.deepEqual(manifest.surfaceIds,SURFACE);
  let count=0;
  for(const role of roles){
    const [g,b]=await gltf(role),o=mesh(g),geo=o.geometry,entry=manifest.assets[role];
    assert.equal(createHash('sha256').update(b).digest('hex'),entry.sourceGLBSha256,role);
    assert.deepEqual(g.animations.map(a=>a.name),m05.assets[role].clips,role);
    assert.equal(geo.getAttribute('position').count,entry.vertexCount,role);
    assert.equal(backgroundGeometryFingerprint(geo),entry.positionColorFNV1a,role);
    assert.ok(entry.match.maxPositionErrorMetres<.000003&&entry.match.maxLinearPaintError<.000003,role);
    const old={...geo.attributes}; const index=geo.index;
    assert.equal(geo.getAttribute('_finish_id'),undefined,role);
    const a=applyBackgroundMask(geo,role);
    assert.ok(a&&a.count===entry.vertexCount,role);
    assert.equal(applyBackgroundMask(geo,role),a,role);
    assert.equal(geo.index,index,role);
    for(const [k,v] of Object.entries(old)) assert.equal(geo.attributes[k],v,`${role} ${k} preserved`);
    const hist={};const names=Object.fromEntries(Object.entries(SURFACE).map(([k,v])=>[v,k]));
    for(let i=0;i<a.count;i++){const name=names[a.getX(i)];assert.ok(name);hist[name]=(hist[name]||0)+1;}
    assert.deepEqual(hist,entry.regions,role);
    for(const kind of ['cloth','skin','hair','glass','rubber'])assert.ok(hist[kind]>0,`${role} ${kind}`);
    styleCharacterMesh(o,role);
    const profile=geo.getAttribute('surfaceProfile');
    assert.ok(profile);
    for(let i=0;i<a.count;i++)assert.equal(profile.getZ(i),a.getX(i),role);
    count+=a.count;
  }
  assert.equal(count,Object.values(manifest.assets).reduce((n,a)=>n+a.vertexCount,0));
});

test('authored role-specific accessories are not inferred from colour',()=>{
  const e=manifest.assets;
  assert.ok(e.chai.regions.metal>0&&e.chai.regions.ceramic>0);
  assert.ok(e.press.regions.paper>0);
  assert.ok(e.phool.regions.leaf>0&&e.florist.regions.wood>0&&e.florist.regions.leaf>0);
  assert.ok(e.resident.regions.paint>0&&e.resident.regions.metal>0);
  assert.ok(e.scooter_rider.regions.paint>0);
  assert.ok(e.commuter.parts['spectacle rims']>0);
  assert.notDeepEqual(decodeBackgroundMask(e.florist),decodeBackgroundMask(e.resident));
});

test('sidecar rejects reordered/modified assets and preserves hero/animal explicit masks',async()=>{
  const [g]=await gltf('chai'),o=mesh(g);
  const changed=o.geometry.clone(),p=changed.getAttribute('position');
  p.setX(0,p.getX(0)+.00001); // same count, different exported order/data
  assert.equal(applyBackgroundMask(changed,'chai'),null);
  assert.equal(changed.getAttribute('_finish_id'),undefined);
  assert.equal(applyBackgroundMask(o.geometry,'kirana'),null);
  for(const role of ['courier','dog','cow']){
    assert.ok(m11[role]);
    const [g11]=await gltf(role,'v11'),o11=mesh(g11);
    const a=o11.geometry.getAttribute('_finish_id');
    assert.ok(a);
    assert.equal(applyBackgroundMask(o11.geometry,role),a);
  }
});
