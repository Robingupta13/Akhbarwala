/** Emit the actual expanded Three.js standard shader variants, including art hooks.
 * Run after npm ci: node tools/material-authoring/export-shaders.mjs /tmp/shaders */
import fs from 'node:fs';
import * as T from '../../game/node_modules/three/build/three.module.js';
import {WebGLProgram} from '../../game/node_modules/three/src/renderers/webgl/WebGLProgram.js';
import {styleMaterial,setHeroPaintTextures} from '../../game/src/v09/stylized.js';
setHeroPaintTextures(new T.DataTexture(),new T.DataTexture());
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
for(const [name,opts,p] of [
 ['courier',{kind:'cloth',vertex:true,rim:.94},{skinning:true,vertexColors:true}],
 ['courier-v12-unique',{kind:'cloth',vertex:true,rim:.94,uniqueHero:true},{skinning:true,vertexColors:true}],
 ['foliage',{kind:'leaf',vertex:true,wind:true,rim:.55},{instancing:true,vertexColors:true,doubleSided:true}],
 ['architecture',{kind:'plaster',vertex:true},{vertexColors:true}],
 ['glass',{kind:'glass'},{doubleSided:true}],
 ['water',{kind:'water'},{doubleSided:true}],
]){
 const m=styleMaterial(new T.MeshStandardMaterial(),opts),shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader);
 const params={...shader,defines:{STANDARD:''},shaderName:name,shaderType:'MeshStandardMaterial',precision:'highp',vertexNormals:true,hasPositionAttribute:true,
  numSunLights:0,numDirLights:2,numSpotLights:0,numSpotLightMaps:0,numRectAreaLights:0,numPointLights:0,numHemiLights:1,numSunLightShadows:0,numDirLightShadows:1,numSpotLightShadows:0,numSpotLightShadowsWithMaps:0,numPointLightShadows:0,numLightProbeGrids:0,numClippingPlanes:0,numClipIntersection:0,morphTargetsCount:0,
  shadowMapEnabled:true,shadowMapType:T.PCFShadowMap,opaque:true,toneMapping:T.NeutralToneMapping,outputColorSpace:T.SRGBColorSpace,
  envMap:true,envMapPMREM:true,envMapSize:256,envMapMaxLod:8,useFog:true,fog:true,...p};
 const gl={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createProgram:()=>({}),createShader:type=>({type}),shaderSource:(s,str)=>fs.writeFileSync(out+'/'+name+(s.type===35633?'.vert':'.frag'),str),compileShader(){},attachShader(){},bindAttribLocation(){},linkProgram(){}};
 new WebGLProgram({getContext:()=>gl},name,params,{});
}
