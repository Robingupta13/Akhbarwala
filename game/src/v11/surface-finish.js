/** Original hand-directed stylized surface library. Four channels: base-value,
 * roughness variation, relief and paint wear. No network or borrowed texture.
 * Periodic artwork is packed in 15 padded atlas cells; one 256x256 RGBA texture. */
import * as T from 'three';
export const FINISH_NAMES=['plaster','wood','cloth','skin','paper','paint','metal','rubber','glass','leaf','water','stone','ceramic','hair','soil'];
export const CELL=64, PAD=2, INTERIOR=CELL-2*PAD, SIZE=CELL*4;
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sin=Math.sin,cos=Math.cos,fract=x=>x-Math.floor(x);
function hash(x,y,s){return fract(sin(x*127.1+y*311.7+s*19.19)*43758.5453);}
function noise(u,v,n,seed){const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);let a=fract(x),b=fract(y);a=a*a*(3-2*a);b=b*b*(3-2*b);const h=(x,y)=>hash((x%n+n)%n,(y%n+n)%n,seed);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;}
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
export function finishPixel(kind,u,v){
 const m=noise(u,v,4,kind+7)-.5,n=noise(u,v,13,kind+13)-.5,f=noise(u,v,35,kind+31)-.5;
 let al=.5,rough=.5,h=.5,wear=0;
 switch(kind){
  case 0:{// chalk plaster: broad brush arcs, pooled pigment, small spalls
   const stroke=noise(fract(u*2),v,7,41)-.5,patch=smooth(.0,.26,m)-smooth(.0,.26,-m),chip=smooth(.31,.47,n+m*.2);
   al+=.20*m+.065*stroke+.045*patch+.13*n;rough+=.18*n;h+=.17*n+.05*f;wear=.55*chip;break;}
  case 1:{// layered stained timber, long curved grain and knots
   const g=sin(TAU*(u*9+.35*sin(TAU*v)+m*1.65+n*.17)),fine=sin(TAU*(u*24+n*1.15));
   al+=.14*g+.07*fine+.22*m+.055*n;rough+=.13*g;h+=.10*g+.045*fine;wear=.22*smooth(.28,.47,n);break;}
  case 2:{// woven fabric with alternating warp/weft and wider dyed folds
   const a=cos(TAU*u*24),b=cos(TAU*v*24),weave=a*b;
   al+=.14*weave+.19*m;rough+=.13*weave;h+=.16*weave+.05*n;wear=.12*smooth(.29,.48,n);break;}
  case 3:{// skin: soft peach tonal breakup, intentionally subtle microrelief
   al+=.15*m+.065*n;rough+=.12*m;h+=.035*f;break;}
  case 4:{// pressed paper fibers and layered pulp variation
   const fiber=sin(TAU*(u*22+v*3+n*.46));al+=.09*fiber+.12*m;rough+=.12*f;h+=.055*fiber;wear=.1*smooth(.32,.48,n);break;}
  case 5:{// painted enamel: brush strokes, scratches and small chips
   const scratch=smooth(.32,.47,n)*smooth(.58,.94,.5+.5*sin(TAU*(v*13+u*2)));
   al+=.13*m+.05*n;rough+=.13*m+.18*scratch;h+=.065*f;wear=.8*scratch;break;}
  case 6:{// brushed and hammered metal
   const brush=sin(TAU*(u*29+n*.5));al+=.095*brush+.16*m;rough+=.22*brush+.10*n;h+=.056*brush;wear=.15*smooth(.23,.48,n);break;}
  case 7:{// rubber: diagonal tread-like grooves and molded fine grain
   const g=sin(TAU*(u*7+v*3+.11*sin(TAU*v*2)));al+=.13*g+.12*m;rough+=.10*g;h+=.18*g+.045*f;wear=.28*smooth(.18,.48,m);break;}
  case 8:{// glass: faint broad swirls only; smooth specular surface
   al+=.045*m;rough+=.08*m;h=.5;wear=.035*smooth(.24,.48,m);break;}
  case 9:{// leaf and petal: branching radial veins and pigment pooling
   const vein=smooth(.82,.99,.5+.5*sin(TAU*(u*8+Math.abs(v-.5)*3+n*.15)));al+=.065*vein+.28*m+.10*n;rough+=.10*n;h+=.09*vein;break;}
  case 10:{// water: elongated small ripples
   const ripple=sin(TAU*(v*7+u*2+.4*sin(TAU*u)));al+=.07*ripple;rough+=.15*ripple;h+=.18*ripple;break;}
  case 11:{// sandstone: sediment bands, rounded mineral flecks
   const band=noise(u,fract(v*2),5,83)-.5;al+=.22*m+.12*band+.15*n;rough+=.19*n;h+=.15*n+.055*band;wear=.28*smooth(.21,.48,m);break;}
  case 12:{// glazed clay: concentric throwing marks and warm firing variation
   const g=sin(TAU*(v*13+.08*sin(TAU*u)));al+=.12*g+.17*m;rough+=.09*m;h+=.10*g;wear=.10*smooth(.27,.48,n);break;}
  case 13:{// stylized fur/hair: curved directional painted clumps, not static noise
   const g=sin(TAU*(u*12+.38*sin(TAU*v)+m*1.15+n*.32)),g2=sin(TAU*(u*27+v*5+m*.4+n*.5));
   al+=.085*g+.035*g2+.23*m+.07*n;rough+=.08*g;h+=.09*g+.03*g2;break;}
  case 14:{// dry earth and dusty grout
   al+=.22*m+.15*n+.08*f;rough+=.14*n;h+=.17*n+.06*f;wear=.35*smooth(.1,.48,m);break;}
 }
 return [al,rough,h,wear].map(x=>Math.round(clamp(x)*255));
}
export function createFinishAtlas(){
 const data=new Uint8Array(SIZE*SIZE*4);
 for(let k=0;k<16;k++)for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){
  // periodic gutters sample the opposite interior edge, avoiding atlas bleed.
  const u=((x-PAD+INTERIOR)%INTERIOR)/INTERIOR,v=((y-PAD+INTERIOR)%INTERIOR)/INTERIOR;
  const p=finishPixel(Math.min(14,k),u,v);data.set(p,((Math.floor(k/4)*CELL+y)*SIZE+k%4*CELL+x)*4);
 }
 const tex=new T.DataTexture(data,SIZE,SIZE,T.RGBAFormat,T.UnsignedByteType);
 tex.name='v11 original material-finish atlas';tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;
 return tex;
}
let cached;export function finishAtlas(){return cached??=createFinishAtlas();}
