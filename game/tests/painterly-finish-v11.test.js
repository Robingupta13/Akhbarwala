import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SURFACE,styleCharacterMesh,styleMaterial} from '../src/v09/stylized.js';
import {finishAtlas,finishPixel,FINISH_NAMES,CELL,SIZE,INTERIOR,PAD} from '../src/v11/surface-finish.js';
import {cavity,piece,bake} from '../src/v09/materials.js';
import meta from '../assets/characters/v11/manifest.partial.json' with {type:'json'};
test('15 distinct authored finish cells, periodic gutters, repeatable channel data',()=>{
 const tex=finishAtlas(),d=tex.image.data;assert.equal(d.length,SIZE*SIZE*4);assert.equal(FINISH_NAMES.length,Object.keys(SURFACE).length);
 const sig=new Set();for(let k=0;k<15;k++){
  const c=[];for(let i=0;i<10;i++)c.push(...finishPixel(k,i/11,(i*3%11)/11));sig.add(c.join(','));
  // padded repeat seam for every row and RGBA channel
  const off=(x,y)=>((Math.floor(k/4)*CELL+y)*SIZE+k%4*CELL+x)*4;
  for(let y=0;y<CELL;y++)assert.deepEqual([...d.slice(off(0,y),off(0,y)+4)],[...d.slice(off(INTERIOR,y),off(INTERIOR,y)+4)]);
 }
 assert.equal(sig.size,15);assert.equal(finishAtlas(),tex);assert.equal(tex.colorSpace,T.NoColorSpace);assert.equal(tex.generateMipmaps,false);
});
test('explicit GLB finish IDs survive loader and override color heuristics on courier, dog and cow',async()=>{
 for(const role of Object.keys(meta)){
  const b=fs.readFileSync(new URL('../assets/characters/v11/'+role+'.glb',import.meta.url)),g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  assert.deepEqual(g.animations.map(x=>x.name),meta[role].clips);
  g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const mask=o.geometry.getAttribute('_finish_id'),p=o.geometry.attributes.position;assert.equal(mask.count,p.count);const ids=new Set();styleCharacterMesh(o,role);const profile=o.geometry.attributes.surfaceProfile;for(let i=0;i<mask.count;i++){const id=mask.getX(i);assert.ok(Number.isInteger(id)&&id>=0&&id<15);ids.add(id);assert.equal(profile.getZ(i),id);}
   assert.deepEqual([...ids].map(i=>FINISH_NAMES[i]).sort(),meta[role].finishMask.regions);assert.ok(ids.has(SURFACE.hair)&&ids.has(SURFACE.glass));
  });
 }
});
test('authored cavity is preserved after merging and shader uses relief, finish atlas and separate physical channels',()=>{
 const group=new T.Group();cavity(piece(group,'round',0xe2c9a3,0,1,0,1,1,1,0,0,0,'stone'),.52);piece(group,'round',0x995530,1.5,1,0,1,1,1,0,0,0,'wood');bake(group);
 const a=group.children[0].geometry.attributes.surfaceProfile;let inset=0,normal=0;
 for(let i=0;i<a.count;i++){if(a.getZ(i)===SURFACE.stone){assert.ok(a.getW(i)<.53);inset++;}if(a.getZ(i)===SURFACE.wood){assert.ok(a.getW(i)>.76);normal++;}}
 assert.ok(inset>0&&normal>0);
 const material=styleMaterial(new T.MeshStandardMaterial(),{vertex:true});const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.artFinishAtlas.value,finishAtlas());for(const term of ['finishTriplanar','finish.g','finish.b','finish.a','dFdx(hh)','litEdge','wrapSheen','metalnessFactor=clamp'])assert.ok(shader.fragmentShader.includes(term),term);
});
