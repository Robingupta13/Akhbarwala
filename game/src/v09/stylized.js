/** v0.9 original art shading library.
 * MeshStandard/Physical GGX lighting remains intact; we add soft illustrative
 * banding, material-specific microfinish, local cavity, and a restrained rim.
 * No external textures, proprietary shader or reference-game assets.
 */
import * as T from 'three';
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
export const ART_TIME={value:0},ART_MOTION={value:1},ART_DETAIL={value:1};
const vertHeader=`
varying vec3 vArtPos;
varying vec4 vArtSurface;
uniform float artTime, artMotion;
uniform vec4 artProfile;
#ifdef ART_VERTEX_PROFILE
 attribute vec4 surfaceProfile;
#endif
#ifdef ART_WIND
 attribute float windWeight;
#endif
`;
const vertexBody=`
vArtPos=position;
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
varying vec4 vArtSurface;
uniform float artTime, artMotion, artDetail, artRim;
float artKind(float k){return 1.0-step(.46,abs(vArtSurface.z-k));}
float artHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float artNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(artHash(i),artHash(i+vec3(1,0,0)),f.x),mix(artHash(i+vec3(0,1,0)),artHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(artHash(i+vec3(0,0,1)),artHash(i+vec3(1,0,1)),f.x),mix(artHash(i+vec3(0,1,1)),artHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float artBand(float n){return .42+.18*smoothstep(.05,.23,n)+.19*smoothstep(.40,.59,n)+.21*smoothstep(.73,.91,n);}
`;
const paintDiffuse=`
float stone=artKind(0.)+artKind(11.)+artKind(14.);
float cloth=artKind(2.),skin=artKind(3.),wood=artKind(1.),paper=artKind(4.),leaf=artKind(9.),hair=artKind(13.);
float broad=0.,grain=0.;if(artDetail>.3){broad=artNoise(vArtPos*3.1)-.5;grain=artNoise(vArtPos*24.)-.5;}
vec3 texPos=vArtPos*vec3(4.,34.,4.);
float woodgrain=0.;if(wood>.1&&artDetail>.3)woodgrain=sin(vArtPos.y*46.+artNoise(texPos)*4.+sin(vArtPos.x*13.))*.5;
float thread=sin(vArtPos.x*160.)*sin(vArtPos.y*160.)*sin(vArtPos.z*160.);
float threadsFade=1.-smoothstep(.016,.045,length(fwidth(vArtPos)));
float vary=(stone*(broad*.105+grain*.055)+wood*(woodgrain*.075+broad*.08)+cloth*(grain*.08+thread*.045*threadsFade)+paper*(grain*.06)+leaf*(broad*.13+grain*.055)+hair*grain*.035+skin*broad*.027)*artDetail;
diffuseColor.rgb*=clamp(1.+vary,.78,1.21);
diffuseColor.rgb*=mix(.75,1.,clamp(vArtSurface.w,0.,1.));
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
outgoingLight+=artKind(3.)*rim*.022*vec3(1.,.46,.22);
`;
/** Attach a custom shader to any Standard/Physical material. Explicit profile
 * attribute preserves per-surface roughness and metallic values in a batch.
 */
export function styleMaterial(material,{kind='plaster',vertex=false,wind=false,rim=.40}={}){
 if(!material?.isMeshStandardMaterial)return material;
 if(material.userData.artStyle)return material;
 const p=profile(kind);material.userData.artStyle={kind,vertex,wind,rim};material.userData.surfaceKind=kind;
 material.roughness=p[0];material.metalness=p[1];material.envMapIntensity=kind==='metal'?.57:kind==='paint'?.33:kind==='water'?.56:.18;
 material.onBeforeCompile=shader=>{
  shader.uniforms.artTime=ART_TIME;shader.uniforms.artMotion=ART_MOTION;shader.uniforms.artDetail=ART_DETAIL;shader.uniforms.artRim={value:rim};
  shader.uniforms.artProfile={value:new T.Vector4(...p,1)};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+(vertex?'#define ART_VERTEX_PROFILE\n':'')+(wind?'#define ART_WIND\n':'')+vertHeader).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertexBody);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+fragHeader).replace('#include <color_fragment>','#include <color_fragment>\n'+paintDiffuse)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(vArtSurface.x + (artDetail>.5?(artNoise(vArtPos*16.)-.5)*.055:0.),.10,1.);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(vArtSurface.y,0.,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(artKind(10.)>.5){float wave=sin(vArtPos.x*18.+artTime*1.9*artMotion)*.036+cos(vArtPos.y*23.-artTime*2.3*artMotion)*.023;normal=normalize(normal+vec3(wave,wave*.46,0.));}`)
   .replace('#include <opaque_fragment>',outputLook+'\n#include <opaque_fragment>');
 };
 material.customProgramCacheKey=()=>`art09:${kind}:${vertex}:${wind}:${rim}`;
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
 if(role==='cow'||role==='dog'){if(Math.max(r,g,b)<.35)return y>.55?'glass':'rubber';if(r>.65&&g<.65&&b>g*.78)return 'skin';return 'hair';}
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
 if(!p||!colors)return;
 const arr=new Float32Array(p.count*4);
 for(let i=0;i<p.count;i++){
  const kind=characterKind(role,p.getY(i),colors.getX(i),colors.getY(i),colors.getZ(i)),v=profile(kind);arr.set(v,i*4);arr[i*4+3]=.96;
 }
 g.setAttribute('surfaceProfile',new T.BufferAttribute(arr,4));
 const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 const next=mats.map(m=>styleMaterial(m.clone(),{kind:'cloth',vertex:true,rim:role==='courier'?.94:.63}));
 mesh.material=Array.isArray(mesh.material)?next:next[0];
 mesh.castShadow=true;mesh.receiveShadow=true;
}
