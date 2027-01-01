// Original Rajasthan-inspired market kit. All modules share the existing painted PBR pipeline.
import * as T from 'three';
import {piece,arch,rod,bake,label,rnd,cavity,mat} from '../v09/materials.js';
import {vendorCart} from '../v09/props.js';
const rose=[0xd98583,0xe4a092,0xc97478,0xe9ad99,0xe7a393,0xd08b82],ivory=0xffdfb3,shadow=0x573e55,blue=0x276eaa;
function window(g,x,y,z,w,h){
 arch(g,ivory,x,y,z,w+.24,h+.16,.09);const inset=arch(g,shadow,x,y+.08,z+.10,w,h-.03,.055);inset.material=mat(shadow,.28,0,'glass');
 for(let i=0;i<5;i++)rod(g,0xe1bc96,[x-w*.37+i*w*.185,y+.11,z+.18],[x-w*.37+i*w*.185,y+h*.61,z+.18],.025);
 for(let j=0;j<3;j++)piece(g,'box',ivory,x,y+.20+j*h*.17,z+.20,w*.86,.034,.06);
}
function chhatri(g,x,y,z,r){
 for(let a=0;a<8;a++){const t=a*Math.PI/4;rod(g,ivory,[x+Math.cos(t)*r*.74,y,z+Math.sin(t)*r*.74],[x+Math.cos(t)*r*.74,y+r*.9,z+Math.sin(t)*r*.74],.055);}
 piece(g,'cyl',0xe5a18d,x,y+r*.92,z,r*2.08,.16,r*2.08);
 piece(g,'sphere',0xc57470,x,y+r*1.08,z,r*1.83,r*1.1,r*1.83);
 piece(g,'cyl',ivory,x,y+r*1.66,z,.12,.22,.12);piece(g,'sphere',0xfbd084,x,y+r*1.80,z,.14,.18,.14);
}
export function pinkFacade(v,seed,dist){
 const g=new T.Group(),c=rose[v%rose.length],h=dist==='heritage'?8:dist==='park'?4.8:5.5+v%3*.65;
 piece(g,'round',c,0,h/2,-2.1,6.55,h,4.2,0,0,0,'plaster');
 for(const y of [.2,2.4,h-.20,h+.06])piece(g,'round',ivory,0,y,.025,6.64,.13,.24,0,0,0,'plaster');
 for(let j=0;j<3;j++){
  const x=(j-1)*2.05;window(g,x,.30,.03,1.54,1.95);
  piece(g,'round',c,x,3.15,.16,1.78,1.42,.47,0,0,0,'plaster');
  piece(g,'round',ivory,x,2.45,.34,1.95,.21,.66);
  for(let k=0;k<3;k++)window(g,x+(k-1)*.52,2.64,.40,.40,1.25);
  piece(g,'round',ivory,x,4.00,.38,1.94,.18,.68);
  if(h>6){window(g,x,4.38,.04,1.22,1.46);}
  for(let k=0;k<4;k++)piece(g,'round',ivory,x-.65+k*.43,h-.47,.14,.16,.16,.11,0,0,Math.PI/4);
 }
 if(v%2===0||dist==='heritage'){chhatri(g,-2.15,h,-.8,.77);chhatri(g,2.15,h,-.8,.77);}
 else for(let x=-2.8;x<3;x+=.70)piece(g,'round',ivory,x,h+.20,-.03,.32,.47,.33);
 if(dist!=='residential'){
  const titles=['NEELI POTTERY','PAGDI BAZAAR','KESAR CHAI','BANGLE HOUSE','HAVELI STORES','GULAB PRESS'];
  label(g,titles[v%6],'PINK CITY',0,2.15,.30,3.65,.47,'#743b51','#ffe1ae');
  for(let j=0;j<8;j++)piece(g,'round',j%2?ivory:0xa84b58,-2.8+j*.80,1.92,.62,.78,.10,1.05,.17,0,0,'cloth');
 }
 return bake(g);
}
export function pinkSkyline(v){const g=new T.Group(),h=6+v%4*1.3;piece(g,'round',rose[v%6],0,h/2,-2.2,7.0,h,4.4);for(let x=-3;x<=3;x+=.76)piece(g,'box',ivory,x,h+.26,.0,.34,.52,.46);chhatri(g,0,h,-.8,1.15);return bake(g);}
function pot(g,x,z,scale=1,c=blue){const geo=new T.LatheGeometry([[0,0],[.22,0],[.34,.16],[.37,.39],[.25,.58],[.17,.65],[.22,.71],[.18,.76],[.13,.72],[.13,.55]].map(([a,b])=>new T.Vector2(a,b)),24);const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.85}));m.position.set(x,.03,z);m.scale.setScalar(scale);g.add(m);for(let i=0;i<8;i++){const a=i*Math.PI/4;piece(g,'sphere',ivory,x+Math.sin(a)*.337*scale,.39*scale,z+Math.cos(a)*.337*scale,.09*scale,.12*scale,.09*scale);}}
export function pinkObstacle(h){const g=new T.Group();
 if(h.type==='pottery'){pot(g,-.48,0,1.20,0xbe7148);pot(g,.40,.18,.9,0xe3a36f);pot(g,0,-.45,.75,blue);}
 else if(h.type==='textilecart'){piece(g,'round',0x804c36,0,.65,0,1.55,.24,1.32);for(const x of [-.73,.73]){piece(g,'cyl',0x3a3637,x,.38,0,.70,.14,.70,0,0,Math.PI/2);piece(g,'cyl',0xd4aa71,x,.38,0,.41,.17,.41,0,0,Math.PI/2);}for(let i=0;i<5;i++)piece(g,'round',[0xd9496b,0xf8b643,0x147d8b,0x702c85,0xf5d4a1][i],0,.84+i*.12,0,1.4-i*.08,.13,1.12,0,0,(i-2)*.025,'cloth');}
 else{for(const x of [-.70,.70]){rod(g,0x714c31,[x,.02,-.12],[x,1.06,0],.10);piece(g,'round',0xb48153,x,.10,0,.44,.14,.55);}piece(g,'round',0xd59d5f,0,.69,0,1.65,.31,.15);for(let i=0;i<5;i++)piece(g,'box',i%2?ivory:0xaf5453,-.64+i*.32,.69,.087,.20,.20,.022,0,0,.45);}
 return bake(g);
}
export function pinkVendor(id){
 if(!['kirana','phool','florist','press'].includes(id))return vendorCart(id);
 const g=new T.Group();piece(g,'round',0x9c5d44,0,.62,0,1.75,1.05,.96);
 piece(g,'round',ivory,0,1.17,0,1.88,.12,1.04);
 for(const x of [-.79,.79])rod(g,0x754a39,[x,1.16,-.35],[x,2.17,-.35],.046);
 for(let j=0;j<6;j++)piece(g,'round',j%2?0xf9dcad:0xd34e68,-.76+j*.30,2.15,.03,.30,.11,1.12,.12,0,0,'cloth');
 if(id==='kirana'){for(let i=0;i<3;i++){const p=new T.Group();pot(p,-.56+i*.56,0,.72,blue);p.position.y=1.24;g.add(p);}}
 if(id==='phool')for(let i=0;i<6;i++)piece(g,'round',[0xd8315b,0xf4bd3c,0x188c93][i%3],-.48+(i%2)*.96,1.27+Math.floor(i/2)*.11,.03,.79,.105,.72,0,0,0,'cloth');
 if(id==='press'){for(let j=0;j<3;j++){piece(g,'round',0xd8c3a1,-.54+j*.54,1.26,0,.48,.085,.70);for(let x=0;x<3;x++)for(let z=0;z<3;z++){const k=j===0?'sphere':j===1?'ring':'round';piece(g,k,[0xf4b03c,0xed8b27,0xf5e5bd][j],-.70+j*.54+x*.16,1.36,-.23+z*.23,.15,.13,.15,j===1?Math.PI/2:0);}}
 for(const x of [-.89,.89]){rod(g,0xd8ae70,[x,1.18,.5],[x,1.69,.46],.026);rod(g,0xd8ae70,[x,1.69,.46],[x,1.83,-.43],.026);}
 rod(g,0xd8ae70,[-.89,1.69,.46],[.89,1.69,.46],.025);
 const glass=new T.Mesh(new T.PlaneGeometry(1.76,.47),new T.MeshPhysicalMaterial({color:0xc6e2db,transparent:true,opacity:.16,roughness:.19,side:T.DoubleSide,depthWrite:false}));glass.position.set(0,1.44,.485);glass.userData.keep=true;g.add(glass);
 }
  if(id==='florist')for(let i=0;i<7;i++){piece(g,'ring',[0xe64f69,0xebb440,0x149b8d][i%3],-.65+i*.21,1.46,0,.30,.30,.32,0,0,0,'metal');}
 label(g,id==='kirana'?'BLUE POTTERY':id==='phool'?'PAGDI & TEXTILES':id==='press'?'MITHAI & LADDOO':'BANGLES & FLOWERS','',0,.73,.50,1.56,.26,'#713f4c','#fff0cf');return bake(g);
}
export function nightAmount(mode,seconds){return mode==='night'?1:mode==='cycle'?.5-.5*Math.cos(seconds*Math.PI/90):0;}
