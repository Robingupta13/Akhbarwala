import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {SURFACE,styleMaterial,surfaceAttribute,profile,characterKind} from '../src/v09/stylized.js';
import {ArtRenderPipeline} from '../src/v09/render-pipeline.js';
import {FollowCamera,riderBounds,projectBounds} from '../src/v09/camera.js';

test('v09 uses different roughness, metal response and cavity by surface; shader retains standard physical lighting',()=>{
 const names=Object.keys(SURFACE);assert.equal(names.length,15);
 assert.ok(profile('skin')[0]<profile('cloth')[0]);assert.ok(profile('metal')[1]>.5);assert.ok(profile('rubber')[0]>.9);
 const geo=surfaceAttribute(new T.BoxGeometry(), 'wood',()=>.8);
 assert.equal(geo.attributes.surfaceProfile.count,geo.attributes.position.count);
 assert.ok(Math.abs(geo.attributes.surfaceProfile.getW(0)-.8)<.0001);
 const mat=styleMaterial(new T.MeshStandardMaterial(),{vertex:true,wind:true,kind:'leaf',rim:.8});
 const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 mat.onBeforeCompile(shader);
 for(const term of ['surfaceProfile','windWeight','instanceMatrix','artMotion'])assert.ok(shader.vertexShader.includes(term));
 for(const term of ['roughnessFactor=clamp','metalnessFactor=clamp','artBand','artRim','outgoingLight+=','lights_physical_fragment'])assert.ok(shader.fragmentShader.includes(term),term);
 assert.ok(shader.fragmentShader.indexOf('outgoingLight+=')<shader.fragmentShader.indexOf('#include <opaque_fragment>'));
});
test('HDR render pipeline allocates scaled depth and bloom targets, executes expected passes and degrades gracefully',()=>{
 let count=0,current=null;
 const r={isWebGLRenderer:true,capabilities:{isWebGL2:true},extensions:{has:()=>true},info:{render:{calls:12,triangles:2048}},getRenderTarget:()=>current,setRenderTarget:t=>{current=t;},clear(){},render(){count++;}};
 const pipe=new ArtRenderPipeline(r);pipe.configure('high');pipe.resize(390,844,.8);assert.equal(pipe.world.width,312);assert.equal(pipe.a.width,78);assert.equal(pipe.world.depthTexture.image.width,312);
 pipe.render(new T.Scene(),new T.PerspectiveCamera());assert.equal(count,5);assert.equal(pipe.stats.drawCalls,16);assert.equal(current,null);assert.ok(pipe.stats.ao&&pipe.stats.bloom);
 pipe.configure('low');count=0;pipe.render(new T.Scene(),new T.PerspectiveCamera());assert.equal(count,2);assert.equal(pipe.stats.ao,false);assert.equal(pipe.stats.bloom,false);pipe.dispose();
 const fallback=new ArtRenderPipeline({...r,extensions:{has:()=>false}});count=0;fallback.render(new T.Scene(),new T.PerspectiveCamera());assert.equal(count,1);assert.equal(fallback.stats.hdr,false);
});
test('larger v09 rider envelope is completely framed at narrow mobile, tablet and wide screen',()=>{
 for(const aspect of [.36,.46,.75,1,1.33,1.78,2.33]){const c=new T.PerspectiveCamera(),follow=new FollowCamera(c);for(let i=0;i<100;i++){const d=i*2.2,x=2.65*Math.sin(i*.37);follow.update(d,x,12,.05,{aspect});const b=projectBounds(c,riderBounds(d,x));assert.ok(b.minX>=-1&&b.maxX<=1&&b.minY>=-1&&b.maxY<=1,JSON.stringify({aspect,b}));}}
});
