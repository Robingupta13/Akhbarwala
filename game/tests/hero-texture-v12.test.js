import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {styleCharacterMesh,setHeroPaintTextures,heroPaintReady} from '../src/v09/stylized.js';
import meta from '../assets/characters/v12/manifest.partial.json' with {type:'json'};
const dir=new URL('../assets/characters/v12/',import.meta.url);
test('v12 courier has unique UV atlas, explicit material IDs, 19 bones and original 14 clips',async()=>{
 const b=fs.readFileSync(new URL('courier.glb',dir));const data=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 assert.deepEqual(data.animations.map(a=>a.name),meta.courier.clips);assert.ok(meta.courier.triangles>=36000&&meta.courier.triangles<38000);let skins=0;
 data.scene.traverse(o=>{if(!o.isSkinnedMesh)return;skins++;assert.equal(o.skeleton.bones.length,19);let uv=o.geometry.getAttribute('uv');assert.equal(uv.count,o.geometry.getAttribute('position').count);assert.equal(o.geometry.getAttribute('_finish_id').count,uv.count);for(let i=0;i<uv.count;i++){assert.ok(uv.getX(i)>=-.001&&uv.getX(i)<=1.001);assert.ok(uv.getY(i)>=-.001&&uv.getY(i)<=1.001);}});
 assert.ok(skins>0);
 const sizes=[['courier_albedo_2048.png',2048],['courier_finish_1024.png',1024]];
 for (const [name,size] of sizes){const png=fs.readFileSync(new URL(name,dir));assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.ok(png.length>10000);}
 const m=JSON.parse(fs.readFileSync(new URL('courier_paint_metrics.json',dir),'utf8'));assert.ok(m.uvCoverage>.15&&m.uvCoverage<1);assert.equal(m.triangles,meta.courier.triangles);
 const tex=new T.DataTexture(),f=new T.DataTexture();setHeroPaintTextures(tex,f);
 try{data.scene.traverse(o=>{if(!o.isSkinnedMesh)return;styleCharacterMesh(o,'courier');const sh={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};o.material.onBeforeCompile(sh);
 assert.ok(o.material.userData.artStyle.uniqueHero);assert.ok(heroPaintReady());assert.equal(sh.uniforms.artHeroAlbedo.value,tex);assert.equal(sh.uniforms.artHeroFinish.value,f);assert.match(sh.fragmentShader,/#define ART_UNIQUE_HERO/);assert.match(sh.fragmentShader,/heroPacked\.r/);});}
 finally{setHeroPaintTextures(null,null);}
});
