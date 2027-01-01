/** v0.9 original art shading library.
 * MeshStandard/Physical GGX lighting remains intact; we add soft illustrative
 * banding, material-specific microfinish, local cavity, and a restrained rim.
 * No external textures, proprietary shader or reference-game assets.
 */
import * as T from 'three';
import {finishAtlas} from '../v11/surface-finish.js';
import {applyBackgroundMask} from '../v12/background-masks.js';
export const SURFACE=Object.freeze({plaster:0,wood:1,cloth:2,skin:3,paper:4,paint:5,metal:6,rubber:7,glass:8,leaf:9,water:10,stone:11,ceramic:12,hair:13,soil:14});
const PROFILES=Object.freeze({
 plaster:[.86,0,0],wood:[.77,0,1],cloth:[.88,0,2],skin:[.57,0,3],paper:[.92,0,4],paint:[.40,.08,5],metal:[.31,.72,6],rubber:[.94,0,7],glass:[.20,.08,8],leaf:[.73,0,9],water:[.21,.15,10],stone:[.91,0,11],ceramic:[.42,.03,12],hair:[.66,0,13],soil:[.99,0,14]
});
export const profile=(name='plaster')=>PROFILES[name]||PROFILES.plaster;
const color=new T.Color();
export function inferSurface(hex,rough=.86,metal=0){
 color.set(hex);const r=color.r,g=color.g,b=color.b;
 if(metal>.24)return 'metal';
 if(rough<.37)return 'glass';
 if(rough<.63)return 'paint';
 if(Math.max(r,g,b)<.065)return 'rubber';
 if(g>r*1.20&&g>b*1.16)return 'leaf';
 if(r>g*1.5&&g>b*1.2&&r<.42)return 'wood';
 if(r>.57&&g>.53&&b>.32)return 'stone';
 return 'plaster';
}
let heroPaint=null;
export function setHeroPaintTextures(albedo,finish){heroPaint=albedo&&finish?{albedo,finish}:null;}
export function heroPaintReady(){return Boolean(heroPaint);}
export const ART_TIME={value:0},ART_MOTION={value:1},ART_DETAIL={value:1},ART_NIGHT={value:0};
const vertHeader=`
varying vec3 vArtPos;
varying vec3 vArtNormal;
varying vec4 vArtSurface;
uniform float artTime, artMotion;
uniform vec4 artProfile;
#ifdef ART_UNIQUE_HERO
 varying vec2 vHeroUV;
#endif
#ifdef ART_VERTEX_PROFILE
 attribute vec4 surfaceProfile;
#endif
#ifdef ART_WIND
 attribute float windWeight;
#endif
`;
const vertexBody=`
vArtPos=position;
vArtNormal=normalize(normal);
#ifdef ART_UNIQUE_HERO
 vHeroUV=uv;
#endif
#ifdef ART_VERTEX_PROFILE
 vArtSurface=surfaceProfile;
#else
 vArtSurface=artProfile;
#endif
#ifdef ART_WIND
 float w=windWeight*artMotion;
 float phase=position.x*.47+position.z*.32;
 #ifdef USE_INSTANCING
  phase+=instanceMatrix[3].x*.081+instanceMatrix[3].z*.063;
 #endif
 transformed.x+=w*(sin(artTime*1.8+phase)*.095+sin(artTime*3.15+phase*4.)*.023);
 transformed.z+=w*cos(artTime*1.34+phase*1.6)*.062;
#endif
`;
const fragHeader=`
varying vec3 vArtPos;
varying vec3 vArtNormal;
varying vec4 vArtSurface;
uniform float artTime, artMotion, artDetail, artRim, artNight;
uniform sampler2D artFinishAtlas;
#ifdef ART_UNIQUE_HERO
 varying vec2 vHeroUV;
 uniform sampler2D artHeroAlbedo;
 uniform sampler2D artHeroFinish;
#endif
float artKind(float k){return 1.0-step(.1,abs(floor(vArtSurface.z+.5)-k));}
// Local/rest-space triplanar mapping keeps the paint attached to skinned and
// instanced geometry. Padded atlas cells prevent sampling neighbouring materials.
vec4 finishTap(vec2 uv,float id){
 vec2 tile=vec2(mod(id,4.),floor(id/4.));
 return texture2D(artFinishAtlas,(tile*64.+vec2(2.5)+fract(uv)*60.)/256.);
}
vec4 finishTriplanar(vec3 p,vec3 n,float id){
 vec3 w=pow(abs(normalize(n)),vec3(5.));w/=max(dot(w,vec3(1.)),.0001);
 return finishTap(p.yz,id)*w.x+finishTap(p.xz,id)*w.y+finishTap(p.xy,id)*w.z;
}
float artBand(float n){return .42+.18*smoothstep(.05,.23,n)+.19*smoothstep(.40,.59,n)+.21*smoothstep(.73,.91,n);}
`;
const paintDiffuse=`
float stone=artKind(0.)+artKind(11.)+artKind(14.);
float cloth=artKind(2.),skin=artKind(3.),wood=artKind(1.),paper=artKind(4.),leaf=artKind(9.),hair=artKind(13.);
float painted=artKind(5.),metal=artKind(6.),rubber=artKind(7.),glass=artKind(8.),ceramic=artKind(12.);
float finishId=clamp(floor(vArtSurface.z+.5),0.,14.);
float texScale=mix(1.2,3.9,clamp(cloth+skin+hair+rubber+paper,0.,1.));
float artFade=1.-smoothstep(.045,.16,length(fwidth(vArtPos))*texScale);
vec4 finish=vec4(.5,.5,.5,0.);
if(artDetail>.3)finish=mix(finish,finishTriplanar(vArtPos*texScale,vArtNormal,finishId),artFade);
float broad=(sin(vArtPos.y*2.7+sin(vArtPos.x*1.6)*.65)+sin(vArtPos.z*2.2-vArtPos.x*1.3))*.5;
// Broad painted light/dark masses, restrained at the character face and glass.
float contrast=stone*.62+wood*.70+cloth*.48+skin*.24+paper*.33+leaf*.47+hair*.45+painted*.52+metal*.29+rubber*.41+ceramic*.46+glass*.10;
float value=(finish.r-.5)*contrast*artDetail+broad*(stone*.055+cloth*.027+hair*.033+painted*.028);
vec3 heroPacked=vec3(.72,1.,.5);
float heroCoverage=0.;
#ifdef ART_UNIQUE_HERO
 vec4 authoredPaint=texture2D(artHeroAlbedo,vHeroUV);
 heroCoverage=authoredPaint.a;
 heroPacked=texture2D(artHeroFinish,vHeroUV).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb,authoredPaint.rgb,heroCoverage);
#endif
vec3 base=diffuseColor.rgb;
diffuseColor.rgb=base*clamp(1.+value,.76,1.24);
// Warm dusty chips on painted surfaces only; darkened pigment in plaster cavities.
float wear=finish.a*artDetail;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(base,vec3(.55,.39,.24),.34),wear*(painted*.34+stone*.17+rubber*.07));
diffuseColor.rgb*=mix(.58,1.,clamp(vArtSurface.w,0.,1.))*mix(1.,heroPacked.g,heroCoverage);
`;
const outputLook=`
float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
float rim=pow(1.-facing,2.9);
float nDot=0.65;
#if NUM_DIR_LIGHTS > 0
 nDot=clamp(dot(normal,directionalLights[0].direction),0.,1.);
#endif
// Gentle three-step stylized light response blended into physical diffuse.
// Warm sun and teal fill are retained, with no heavy ink outline.
float band=artBand(nDot);
float original=.42+.58*nDot;
outgoingLight*=mix(1.,band/max(original,.34),.36);
float shadowAccent=1.-smoothstep(.0,.65,nDot);
outgoingLight*=mix(vec3(1.),vec3(.91,.98,1.06),shadowAccent*.40);
float rimMask=(.35+.65*(1.-nDot))*artRim;
outgoingLight+=rim*rimMask*(vec3(.19,.36,.42)*(.36+.64*clamp(dot(diffuseColor.rgb,vec3(.333)),0.,1.)));
outgoingLight+=artKind(3.)*rim*.032*vec3(1.,.46,.22);
// Restrained wrap sheen for fabric/fur and bevel-facing warm accents. Keep
// eyes, skin and enamel glossy rather than applying a generic rim everywhere.
float wrapSheen=artKind(2.)*.055+artKind(13.)*.075;
outgoingLight+=artNight*artKind(8.)*smoothstep(1.65,2.2,vArtPos.y)*vec3(.50,.20,.045);
outgoingLight+=rim*wrapSheen*diffuseColor.rgb*vec3(1.15,.92,.72);
float litEdge=pow(clamp(1.-facing,0.,1.),2.4)*smoothstep(.42,.90,nDot);
outgoingLight+=litEdge*(artKind(5.)*.10+artKind(6.)*.12+artKind(11.)*.045)*vec3(1.,.78,.48);
`;
/** Attach a custom shader to any Standard/Physical material. Explicit profile
 * attribute preserves per-surface roughness and metallic values in a batch.
 */
export function styleMaterial(material,{kind='plaster',vertex=false,wind=false,rim=.40,uniqueHero=false}={}){
 if(!material?.isMeshStandardMaterial)return material;
 if(material.userData.artStyle)return material;
 const p=profile(kind);uniqueHero=Boolean(uniqueHero&&heroPaint);material.userData.artStyle={kind,vertex,wind,rim,uniqueHero};material.userData.surfaceKind=kind;
 material.roughness=p[0];material.metalness=p[1];material.envMapIntensity=kind==='metal'?.57:kind==='paint'?.33:kind==='water'?.56:.18;
 material.onBeforeCompile=shader=>{
  shader.uniforms.artNight=ART_NIGHT;shader.uniforms.artTime=ART_TIME;shader.uniforms.artMotion=ART_MOTION;shader.uniforms.artDetail=ART_DETAIL;shader.uniforms.artRim={value:rim};
  shader.uniforms.artFinishAtlas={value:finishAtlas()};
  if(uniqueHero){shader.uniforms.artHeroAlbedo={value:heroPaint.albedo};shader.uniforms.artHeroFinish={value:heroPaint.finish};}
  shader.uniforms.artProfile={value:new T.Vector4(...p,1)};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+(vertex?'#define ART_VERTEX_PROFILE\n':'')+(wind?'#define ART_WIND\n':'')+(uniqueHero?'#define ART_UNIQUE_HERO\n':'')+vertHeader).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertexBody);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+(uniqueHero?'#define ART_UNIQUE_HERO\n':'')+fragHeader).replace('#include <color_fragment>','#include <color_fragment>\n'+paintDiffuse)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(vArtSurface.x,heroPacked.r,heroCoverage) + (finish.g-.5)*.18*artDetail,.10,1.);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(vArtSurface.y,0.,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   // Derivative height perturbation: relief from the authored texture, not geometry displacement.
   if(artDetail>.5){
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
     vec3 r1=cross(sy,normal),r2=cross(normal,sx);
     float det=dot(sx,r1),hh=(finish.b-.5+(heroPacked.b-.5)*heroCoverage)*(.006+artKind(11.)*.003+artKind(1.)*.004+artKind(7.)*.002)*(1.-artKind(8.))*(1.-artKind(3.)*.8);
     vec3 bump=abs(det)*normal-sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2);
     normal=length(bump)>.000001?normalize(bump):normal;
   }
   if(artKind(10.)>.5){float wave=sin(vArtPos.x*18.+artTime*1.9*artMotion)*.036+cos(vArtPos.y*23.-artTime*2.3*artMotion)*.023;normal=normalize(normal+vec3(wave,wave*.46,0.));}`)
   .replace('#include <opaque_fragment>',outputLook+'\n#include <opaque_fragment>');
 };
 material.customProgramCacheKey=()=>`art12:${kind}:${vertex}:${wind}:${rim}:${uniqueHero}`;
 material.needsUpdate=true;return material;
}
export function artMaterial(kind,colorValue,options={}){const p=profile(kind);return styleMaterial(new T.MeshStandardMaterial({color:colorValue,roughness:p[0],metalness:p[1],...options}),{kind});}
// Assign explicit vertex profiles before batching. The fourth component is a
// baked local cavity/grounding factor; runtime depth AO handles inter-mesh contact.
export function surfaceAttribute(geometry,kind='plaster',cavity=()=>1){
 const pos=geometry.attributes.position,p=profile(kind),arr=new Float32Array(pos.count*4);
 for(let i=0;i<pos.count;i++){arr.set(p,i*4);arr[i*4+3]=cavity(pos.getX(i),pos.getY(i),pos.getZ(i),i);}
 geometry.setAttribute('surfaceProfile',new T.BufferAttribute(arr,4));return geometry;
}
const tmp=new T.Color(),mapped=new T.Color();
export function characterKind(role,y,r,g,b){
 // The source GLB carries authored vertex paint. Convert to sRGB for region
 // categorization, using role and anatomical height rather than a global tint.
 tmp.setRGB(r,g,b,T.LinearSRGBColorSpace);mapped.copy(tmp);mapped.convertLinearToSRGB();({r,g,b}=mapped);
 if(role==='cow'||role==='dog'||role==='camel'){if(Math.max(r,g,b)<.35)return y>.55?'glass':'rubber';if(r>.65&&g<.65&&b>g*.78)return 'skin';return 'hair';}
 if(Math.max(r,g,b)<.27)return 'hair';
 const warm=r>g*1.19&&g>b*1.16&&r>.41&&g<.74;
 const cap=role==='courier'&&y>2.25;
 if(!cap&&warm&&(y>1.66||Math.abs(r-g)>.14&&y>.76&&y<1.51)){
  // Khaki fabric is yellower than skin; preserve its cloth profile.
  if(role==='courier'&&g>b*1.37&&r/g<1.38&&y<1.66)return 'cloth';
  return 'skin';
 }
 if(r>g*1.65&&r>b*1.50&&y<1.7)return 'cloth';
 if(y<.17)return 'rubber';
 if(r>.85&&g>.83&&b>.72&&y>1.7)return 'ceramic';
 return 'cloth';
}
export function styleCharacterMesh(mesh,role='courier'){
 const g=mesh.geometry,p=g.attributes.position,colors=g.attributes.color;
 if(!p)return;if(!colors){const n=(mesh.material.name||'').toLowerCase();const kind=n.includes('woven')||n.includes('braid')||n.includes('tassel')?'cloth':n.includes('eye')?'glass':n.includes('hooves')?'rubber':'skin';mesh.material=styleMaterial(mesh.material.clone(),{kind,rim:.65});mesh.castShadow=true;mesh.receiveShadow=true;return;}
 const arr=new Float32Array(p.count*4),mask=applyBackgroundMask(g,role);
 const names=Object.keys(SURFACE);
 for(let i=0;i<p.count;i++){
  const explicit=mask&&mask.count===p.count?names[Math.round(mask.getX(i))]:null;
  const kind=explicit||characterKind(role,p.getY(i),colors.getX(i),colors.getY(i),colors.getZ(i)),v=profile(kind);arr.set(v,i*4);arr[i*4+3]=.96;
 }
 g.setAttribute('surfaceProfile',new T.BufferAttribute(arr,4));
 const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 const next=mats.map(m=>styleMaterial(m.clone(),{kind:'cloth',vertex:true,uniqueHero:role==='courier'&&Boolean(g.attributes.uv),rim:role==='courier'?.94:.63}));
 mesh.material=Array.isArray(mesh.material)?next:next[0];
 mesh.castShadow=true;mesh.receiveShadow=true;
}
