import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Character art is original procedural geometry. Rounded silhouettes, distinct
// accessories and readable faces use smooth normals, unlike the street batches.
export const CITIZENS = Object.freeze({
  chai:{skin:0xb87943,shirt:0xfff6df,pants:0x2d5594,hair:0x34251f,style:'lungi',accent:0xd5e4f3,headband:0xf4e6cc,towel:0xd34e45,stache:true,prop:'kettle',scale:1.08,build:1.25,headShape:[1.10,.93,1.02]},
  kirana:{skin:0xc88550,shirt:0xeed8ab,pants:0x514c42,hair:0x514e49,style:'collar',accent:0x277c94,towel:0xb5cadc,stache:true,glasses:true,prop:'bag',scale:1.07,build:1.38,headShape:[1.13,.96,1.02]},
  verma:{skin:0xc18b60,shirt:0xf1e1ba,pants:0x59656c,hair:0xbcb6a8,style:'vest',accent:0x527d87,glasses:true,stache:true,scale:1.04,headShape:[.91,1.09,.96]},
  press:{skin:0x9b593a,shirt:0x448cba,pants:0x263e58,hair:0x2b211d,style:'vest',accent:0xde5353,hat:'cap',prop:'papers',scale:1.13,build:.93,headShape:[.98,1.03,1.02]},
  phool:{skin:0xb97446,shirt:0xfffae9,pants:0x884d9a,hair:0x302226,style:'lungi',accent:0xe8bce6,headband:0xe4ac56,stache:true,prop:'garland',scale:1.13,build:.94,headShape:[.91,1.12,.98]},
  florist:{skin:0xb3714e,shirt:0xe34869,pants:0x1e9286,hair:0x352323,style:'sari',accent:0xf3b341,bun:true,bindi:true,prop:'garland',scale:1.04,build:1.48,headShape:[1.16,.91,1.04]},
  shopper:{skin:0xad6946,shirt:0x4d9ce3,pants:0x243b58,hair:0x372920,style:'shirt',accent:0xf3ba32,prop:'bag',scale:1.03},
  commuter:{skin:0xd5a27b,shirt:0xe67448,pants:0x445b5b,hair:0x352723,style:'shirt',accent:0xf1ddbd,glasses:true,prop:'bag',scale:1.07},
  resident:{skin:0xa66540,shirt:0x53ae91,pants:0x315e58,hair:0x362b2d,style:'sari',bun:true,accent:0xe7bb4f,scale:.99},
  student:{skin:0xc68754,shirt:0x6283cc,pants:0x334260,hair:0x261f29,style:'shirt',accent:0xd9644b,hat:'cap',scale:.97},
});
export function createCharacterArt(curved=m=>m){
  const geometry={
    smooth:new THREE.SphereGeometry(.5,16,12),
    detail:new THREE.SphereGeometry(.5,24,16),
    sculpt:new THREE.SphereGeometry(.5,32,20),
    softBox:new RoundedBoxGeometry(1,1,1,3,.22),
    round:new RoundedBoxGeometry(1,1,1,1,.20),
    box:new THREE.BoxGeometry(1,1,1),
    tube:new THREE.CylinderGeometry(.5,.5,1,14),
    skirt:new THREE.CylinderGeometry(.31,.5,1,18),
    cone:new THREE.ConeGeometry(.5,1,14),
    ring:new THREE.TorusGeometry(.5,.07,8,20),
    smile:new THREE.TorusGeometry(.5,.075,6,16,Math.PI*.72),
  };
  const materialCache=new Map();
  const mat=color=>{if(!materialCache.has(color))materialCache.set(color,curved(new THREE.MeshLambertMaterial({color,flatShading:false})));return materialCache.get(color);};
  const batchMat=curved(new THREE.MeshLambertMaterial({vertexColors:true,flatShading:false}));
  function piece(parent,kind,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const m=new THREE.Mesh(geometry[kind],mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);parent.add(m);return m;
  }
  function rod(parent,color,a,b,r=.07){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),m=piece(parent,'tube',color,...A.add(B).multiplyScalar(.5).toArray(),r*2,v.length(),r*2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
  }
  function bake(group,deep=false){
    group.updateMatrixWorld(true);
    const inverse=group.matrixWorld.clone().invert(), meshes=[];
    if(deep)group.traverse(o=>{if(o.isMesh)meshes.push(o);});else meshes.push(...group.children.filter(o=>o.isMesh));
    if(!meshes.length)return;
    const geos=meshes.map(m=>{
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
      const c=new Float32Array(g.attributes.position.count*3), col=m.material.color;
      const previous=g.getAttribute('color');
      for(let i=0;i<c.length;i+=3){
        if(previous&&m.material.vertexColors){const k=i/3;c[i]=previous.getX(k)*col.r;c[i+1]=previous.getY(k)*col.g;c[i+2]=previous.getZ(k)*col.b;}
        else col.toArray(c,i);
      }
      g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;
    });
    const g=mergeGeometries(geos);
    if(!g)throw new Error('Character geometry merge failed');
    for(const m of meshes)m.removeFromParent();
    if(deep)group.clear();
    group.add(new THREE.Mesh(g,batchMat));
    for(const g0 of geos)g0.dispose();
  }
  // The face looks toward local +Z. Features are geometry, not tiny texture details.
  function face(parent,spec,x=0,y=1.76,z=0){
    const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);
    const skin=spec.skin,hair=spec.hair||0x382624;
    piece(g,'detail',skin,0,0,0,.63,.69,.59);
    piece(g,'smooth',hair,0,.20,-.07,.67,.35,.59);
    piece(g,'smooth',hair,0,.04,-.19,.61,.51,.30);
    if(!spec.hat){
      piece(g,'smooth',hair,-.12,.235,.155,.34,.15,.24,0,0,.16);
      piece(g,'smooth',hair,.13,.225,.14,.32,.17,.23,0,0,-.22);
    }
    for(const s of [-1,1]){
      piece(g,'smooth',skin,s*.315,-.022,0,.14,.21,.16);
      piece(g,'smooth',0xb7654a,s*.343,-.025,.07,.07,.10,.032);
      piece(g,'smooth',0xfff4db,s*.137,.050,.254,.168,.161,.105);
      piece(g,'smooth',0x2e2220,s*.129,.045,.303,.082,.105,.036);
      piece(g,'smooth',0xffffff,s*.115,.072,.321,.025,.026,.018);
      piece(g,'round',hair,s*.137,.153,.255,.16,.052,.052,0,0,-s*.15);
      piece(g,'smooth',0xc77759,s*.213,-.082,.243,.095,.060,.026);
      if(spec.glasses)piece(g,'ring',0x243640,s*.139,.052,.322,.20,.19,.34);
    }
    if(spec.glasses)piece(g,'box',0x243640,0,.052,.329,.08,.025,.025);
    piece(g,'smooth',skin,0,-.048,.300,.127,.145,.15);
    if(spec.bindi)piece(g,'smooth',0xc81f36,0,.17,.294,.095,.095,.035);
    piece(g,'smile',0x733b2b,0,-.148,.257,.19,.10,.30,0,0,Math.PI*1.14);
    if(spec.stache)for(const s of [-1,1])piece(g,'smooth',hair,s*.064,-.111,.323,.153,.065,.047,0,0,-s*.12);
    if(spec.bun){piece(g,'smooth',hair,0,.035,-.34,.25,.28,.23);piece(g,'tube',spec.accent,.02,.06,-.36,.27,.042,.27);}
    if(spec.headband){
      piece(g,'tube',spec.headband,0,.19,-.025,.69,.080,.60,0,0,.075);
      piece(g,'round',spec.headband,0,.175,.265,.46,.069,.051,0,0,.075);
      piece(g,'round',0xf5dfc7,.29,.19,-.08,.13,.13,.17,0,0,.26);
    }
    if(spec.hat==='cap'){
      piece(g,'smooth',spec.accent,0,.255,-.012,.72,.27,.64);
      piece(g,'round',0x263e58,0,.205,.258,.63,.066,.35);
      piece(g,'round',0xfff4d6,0,.278,.306,.18,.09,.025);
    }else if(spec.hat==='helmet'){
      piece(g,'detail',spec.accent||0xffc34c,0,.205,-.04,.79,.40,.73);
      piece(g,'round',0x243844,0,.16,.266,.70,.074,.34);
      piece(g,'round',0xffe6a4,0,.399,-.04,.15,.025,.58);
      piece(g,'round',0xe96645,0,.15,-.379,.23,.085,.035);
      for(const s of [-1,1])piece(g,'round',0x1a4148,s*.31,.03,0,.042,.23,.075,0,0,s*.1);
    }
    bake(g);return g;
  }
  function prop(g,spec){
    const k=spec.prop;
    if(k==='cup'){piece(g,'tube',0xf7e6c3,.41,.96,.36,.22,.22,.22);piece(g,'tube',0x855336,.41,1.077,.36,.18,.018,.18);piece(g,'ring',0xffe8be,.53,.96,.36,.15,.16,.20);}
    if(k==='bag'){piece(g,'round',0xd3ad63,.40,.61,.14,.36,.44,.22);piece(g,'ring',0x65483d,.40,.87,.15,.20,.24,.30);piece(g,'box',0xf5dab1,.40,.62,.264,.20,.19,.016);}
    if(k==='papers'){for(let i=0;i<3;i++)piece(g,'round',0xf4e8ce,-.36,.93+i*.05,.32,.42,.06,.35,0,0,.07);piece(g,'box',0x34495a,-.36,1.095,.42,.30,.016,.07);}
    if(k==='flowers'){piece(g,'skirt',0xbe904b,.41,.78,.25,.48,.35,.50);for(let i=0;i<6;i++){let a=i*2.4;piece(g,'smooth',[0xffcc48,0xf87596,0xf6ebdc][i%3],.41+Math.cos(a)*.19,1.01+(.07*(i%2)),.25+Math.sin(a)*.14,.22,.22,.22);}}
    if(k==='kettle'){
      piece(g,'detail',0xb8c7c8,.48,.91,.32,.39,.36,.37);
      piece(g,'tube',0xaabcbf,.48,1.10,.32,.30,.05,.29);
      piece(g,'smooth',0x27383b,.48,1.15,.32,.10,.09,.1);
      rod(g,0xaabcbf,[.63,.92,.32],[.76,1.06,.35],.055);
      piece(g,'ring',0x35464b,.48,1.09,.31,.43,.40,.30);
    }
    if(k==='garland'){
      // Small high-contrast marigold garland, recognisable beside the white vest.
      for(let i=0;i<12;i++){const a=i*Math.PI/6;piece(g,'smooth',i%2?0xffaa24:0xffd047,.40+Math.cos(a)*.22,.88+Math.sin(a)*.31,.34,.17,.17,.17);}
      piece(g,'smooth',0x50864b,.40,.53,.34,.20,.13,.14);
    }
  }
  function citizen(role,{animated=false}={}){
    const s=CITIZENS[role];if(!s)throw new Error('Unknown citizen '+role);
    const root=new THREE.Group();root.name='citizen:'+role;root.scale.setScalar(s.scale);
    const body=new THREE.Group();root.add(body);
    piece(body,'smooth',s.pants,0,.75,0,.54,.28,.40);
    const build=s.build||1;
    piece(body,'round',s.shirt,0,1.12,0,.63*build,.69,.43*build);
    piece(body,'tube',s.skin,0,1.45,0,.21,.15,.20);
    // Role-specific clothing, secondary color and distinctive accessories.
    if(s.style==='lungi'){
      // The white banyan has a scooped neckline and bare shoulders.
      piece(body,'smooth',s.skin,0,1.405,.19,.31,.18,.15);
      piece(body,'skirt',s.pants,0,.54,0,.79*build,.79,.56*build);
      // Checked fabric is painted into the geometry (no external textures).
      const plaid=new THREE.CylinderGeometry(.31,.5,1,24,12);
      const positions=plaid.attributes.position, tint=new Float32Array(positions.count*3);
      const base=new THREE.Color(s.pants), stripe=new THREE.Color(s.accent);
      for(let i=0;i<positions.count;i++){
        const angle=Math.atan2(positions.getX(i),positions.getZ(i)), y=positions.getY(i);
        const vertical=Math.abs(Math.sin(angle*6))<.38,horizontal=Math.abs(Math.sin((y+.51)*Math.PI*5))<.42;
        base.clone().lerp(stripe,vertical&&horizontal?.88:vertical||horizontal?.59:0).toArray(tint,i*3);
      }
      // Use an indexed, smooth mesh and vertex colors; the art batch retains them.
      plaid.setAttribute('color',new THREE.BufferAttribute(tint,3));
      const cloth=new THREE.Mesh(plaid,batchMat);cloth.position.set(0,.54,0);cloth.scale.set(.804*build,.797,.573*build);body.add(cloth);
      piece(body,'tube',s.pants,0,.92,0,.68*build,.12,.50*build);
      piece(body,'round',s.accent,.07,.91,.25,.14,.14,.12,0,0,.34);
    }else if(s.style==='collar'){
      for(const k of [-1,1])piece(body,'round',0xf8e9c8,k*.12,1.40,.24*build,.22,.16,.07,0,0,k*.39);
      for(let i=0;i<3;i++)piece(body,'smooth',0x976b4c,0,1.26-i*.15,.233*build,.048,.048,.025);
      piece(body,'round',0x3a6779,.22,1.20,.225*build,.19,.16,.06);
    }else if(s.style==='apron'){
      piece(body,'round',s.accent,0,.99,.224,.43,.62,.06);
      piece(body,'round',0xf5e0b6,0,.93,.266,.25,.18,.027);
      for(const k of [-1,1])rod(body,s.accent,[k*.14,1.43,.15],[k*.19,1.20,.25],.033);
    }else if(s.style==='vest'){
      for(const k of [-1,1])piece(body,'round',s.accent,k*.18,1.13,.217,.25,.62,.065);
      for(const i of [0,1,2])piece(body,'smooth',0xe6caa0,.13,1.25-i*.15,.264,.055,.055,.035);
    }else if(s.style==='sari'){
      piece(body,'skirt',s.pants,0,.65,0,.80,.76,.55);
      piece(body,'tube',s.accent,0,.31,0,.78,.085,.54);
      rod(body,s.accent,[-.29,.82,.24],[.27,1.43,.25],.10);
      piece(body,'round',s.accent,.32,1.15,-.09,.20,.63,.20,0,0,-.09);
    }else{
      piece(body,'round',s.accent,0,1.33,.218,.47,.12,.045);
      piece(body,'box',0xf9e7ca,-.14,1.13,.23,.16,.14,.03);
    }
    if(s.towel){
      piece(body,'round',s.towel,-.28*build,1.29,.225*build,.19,.52,.08,0,0,-.12);
      for(let i=0;i<3;i++)piece(body,'box',0xffedd3,-.28*build,1.1+i*.13,.275*build,.18,.037,.019,0,0,-.12);
    }
    const head=face(body,s);if(s.headShape)head.scale.set(...s.headShape);
    bake(body);
    const legs=[],arms=[],propSide=s.prop==='papers'?-1:1;
    for(const k of [-1,1]){
      const leg=new THREE.Group();root.add(leg);leg.position.set(k*.15,.71,0);
      const bare=s.style==='lungi', cloth=bare?s.skin:s.pants;
      piece(leg,'smooth',cloth,0,-.145,0,.25,.40,.27);
      const knee=new THREE.Group();leg.add(knee);knee.position.y=-.31;
      piece(knee,'smooth',cloth,0,-.01,0,.24,.24,.24);
      piece(knee,'round',cloth,0,-.145,0,.21,.39,.23);
      const foot=new THREE.Group();knee.add(foot);foot.position.y=-.31;
      piece(foot,'round',bare?s.skin:0x293b40,0,-.027,.092,.25,.13,.37);
      if(bare){piece(foot,'round',0x61412d,0,-.067,.092,.27,.06,.39);piece(foot,'round',0x69412d,0,.015,.16,.25,.06,.11);}
      bake(leg);bake(knee);bake(foot);leg.knee=knee;leg.foot=foot;legs.push(leg);
      const arm=new THREE.Group();root.add(arm);arm.position.set(k*.35*build,1.34,0);
      piece(arm,'smooth',bare?s.skin:s.shirt,0,-.13,0,.26,.40,.27);
      const elbow=new THREE.Group();arm.add(elbow);elbow.position.y=-.29;
      piece(elbow,'smooth',s.skin,0,0,0,.20,.21,.21);
      piece(elbow,'round',s.skin,0,-.13,0,.18,.35,.19);
      const hand=new THREE.Group();elbow.add(hand);hand.position.set(0,-.29,.025);
      piece(hand,'smooth',s.skin,0,0,0,.20,.22,.20);
      if(s.prop&&k===propSide){
        const holder=new THREE.Group();hand.add(holder);
        // Existing prop mesh origins authored in body space. Rebase around its grip.
        const grip=s.prop==='papers'?[-.36,1.10,.32]:s.prop==='kettle'?[.48,1.23,.31]:s.prop==='garland'?[.40,1.20,.34]:[.40,.91,.15];
        holder.position.set(-grip[0],-grip[1],-grip[2]);prop(holder,s);bake(holder);
      }
      if(s.prop==='kettle'&&k!==propSide){
        piece(hand,'tube',0xc67542,0,.075,.12,.17,.18,.17);
        piece(hand,'tube',0x8d4d25,0,.166,.12,.14,.017,.14);
        piece(hand,'tube',0xe9b58a,0,.172,.12,.185,.025,.185);
      }
      arm.rotation.z=k*.12;elbow.rotation.x=-.14;bake(arm);bake(elbow);bake(hand);arm.elbow=elbow;arm.hand=hand;arms.push(arm);
    }
    if(!animated)bake(root,true);
    return {root,legs,arms,body,head,propSide,role};
  }
  function animal(kind){
    const root=new THREE.Group();root.name='animal:'+kind;
    const body=new THREE.Group();root.add(body);
    if(!['cow','dog'].includes(kind))throw new Error('Unknown animal '+kind);
    const cow=kind==='cow',coat=cow?0xfff1d9:0xcb8d45,dark=cow?0x76533c:0x9b592c;
    const height=cow?1.25:.76,length=cow?1.76:1.18,width=cow?.92:.56;
    piece(body,'detail',coat,0,height,0,width,cow?.86:.64,length);
    piece(body,'detail',coat,0,height+.04,length*.30,width*.84,cow?.75:.57,.78);
    if(cow){
      piece(body,'smooth',dark,-.39,height+.10,-.19,.34,.55,.69,0,0,.14);
      piece(body,'smooth',dark,.38,height-.04,.29,.31,.48,.56);
      piece(body,'smooth',dark,.08,height+.33,-.36,.65,.27,.64);
      piece(body,'detail',coat,0,height+.34,.33,.77,.54,.63);
      piece(body,'smooth',coat,0,height-.37,.06,.48,.29,.59);
    }else{
      piece(body,'smooth',0xffedc9,0,height-.10,.20,.48,.47,.73);
      piece(body,'smooth',dark,0,height+.23,-.11,.49,.16,.81);
    }
    const head=new THREE.Group();body.add(head);head.position.set(0,height+(cow?.34:.34),length*.42);
    piece(head,'detail',coat,0,.04,0,cow?.64:.49,cow?.64:.49,cow?.64:.48);
    piece(head,'detail',cow?0xe5a6a0:0xffefd4,0,-.15,cow?.30:.25,cow?.66:.37,cow?.31:.26,cow?.37:.38);
    if(cow){
      for(const k of [-1,1])piece(head,'smooth',0x54382f,k*.15,-.115,.472,.13,.073,.036,0,k*.2,k*.14);
      piece(head,'round',0x914b4e,0,-.235,.455,.31,.025,.027);
      piece(head,'smooth',dark,-.15,.17,.21,.24,.24,.19);
      piece(head,'round',0xc64c33,0,.19,.316,.06,.12,.026);
    }else{
      piece(head,'smooth',0x342822,0,-.10,.445,.21,.13,.12);
      piece(head,'round',0x593c32,0,-.19,.39,.23,.04,.05);
      piece(head,'smooth',0xe98487,0,-.24,.36,.12,.17,.10);
      piece(head,'smooth',0xfff2d0,0,.14,.216,.14,.26,.12);
    }
    for(const k of [-1,1]){
      const ex=k*(cow?.205:.142),ez=cow?.224:.177;
      piece(head,'smooth',0xfff9e1,ex,.075,ez,.14,.135,.09);
      piece(head,'smooth',0x372820,ex,.071,ez+.051,.085,.095,.030);
      piece(head,'smooth',0xffffff,ex-.025,.10,ez+.067,.024,.025,.014);
      if(cow){
        piece(head,'smooth',coat,k*.40,.036,-.01,.38,.18,.24,0,0,-k*.31);
        piece(head,'smooth',0xcb9283,k*.43,.033,.08,.28,.11,.071,0,0,-k*.31);
        rod(head,0x6a4b3c,[k*.20,.25,-.10],[k*.34,.42,-.13],.085);
        piece(head,'cone',0xc49a66,k*.36,.49,-.13,.15,.22,.15,0,0,-k*.25);
      }else{
        piece(head,'cone',dark,k*.19,.31,-.04,.29,.46,.24,0,0,-k*.26);
        piece(head,'cone',0xe3a68c,k*.19,.30,.063,.16,.31,.10,0,0,-k*.26);
      }
    }
    if(cow){
      piece(body,'tube',0xd9473a,0,height+.02,length*.47,.56,.11,.50,Math.PI/2);
      piece(body,'smooth',0xf4bd35,0,height-.25,length*.58,.24,.25,.22);
      piece(body,'tube',0x8a5d2b,0,height-.35,length*.58,.25,.035,.25);
    }
    const tail=new THREE.Group();body.add(tail);tail.position.set(0,height+.17,-length*.45);
    if(cow){
      rod(tail,coat,[0,0,0],[0,-.20,-.22],.063);rod(tail,coat,[0,-.20,-.22],[.06,-.59,-.31],.044);
      piece(tail,'smooth',dark,.06,-.64,-.32,.15,.22,.15);
    }else{
      rod(tail,coat,[0,0,0],[0,.19,-.23],.085);rod(tail,coat,[0,.19,-.23],[0,.38,-.29],.069);
      rod(tail,0xffefd4,[0,.38,-.29],[0,.45,-.19],.052);
    }
    bake(body);bake(head);bake(tail);
    const legs=[];
    for(const side of [-1,1])for(const front of [-1,1]){
      const l=new THREE.Group();root.add(l);
      const hip=height-(cow?.27:.20),upper=hip*.51,lower=hip*.43;
      l.position.set(side*width*.29,hip,front*length*.32);
      piece(l,'smooth',coat,0,-upper*.38,0,cow?.26:.22,upper*1.68,cow?.29:.25);
      const knee=new THREE.Group();l.add(knee);knee.position.y=-upper;
      piece(knee,'smooth',coat,0,0,0,cow?.20:.17,cow?.20:.17,cow?.21:.17);
      piece(knee,'round',cow?coat:0xffedce,0,-lower*.43,0,cow?.18:.145,lower*1.45,cow?.19:.17);
      const foot=new THREE.Group();knee.add(foot);foot.position.y=-lower;
      piece(foot,'round',cow?0x4b3830:dark,0,-.018,.057,cow?.24:.19,.18,cow?.34:.29);
      if(cow)piece(foot,'box',0x251e20,0,-.04,.226,.022,.075,.019);
      bake(l);bake(knee);bake(foot);legs.push({l,knee,foot,side,front});
    }
    return {root,body,head,tail,legs,kind};
  }
  function traffic(kind,variant=0,driver=null){
    if(!['rickshaw','scooter'].includes(kind))throw new Error('Unknown traffic '+kind);
    const root=new THREE.Group();root.name='traffic:'+kind;
    const body=new THREE.Group();root.add(body);
    const wheels=[];
    function wheel(x,y,z,r,w){
      const pivot=new THREE.Group();root.add(pivot);pivot.position.set(x,y,z);wheels.push(pivot);
      piece(pivot,'ring',0x273039,0,0,0,r*1.82,r*1.82,w*4,0,Math.PI/2);
      piece(pivot,'tube',0xa2afae,0,0,0,r*1.28,w*.85,r*1.28,0,0,Math.PI/2);
      piece(pivot,'tube',0x394b51,0,0,0,r*.35,w*1.05,r*.35,0,0,Math.PI/2);
      for(let i=0;i<4;i++)piece(pivot,'box',0xe1dcbe,0,Math.sin(i*Math.PI/2)*r*.40,Math.cos(i*Math.PI/2)*r*.40,w*1.1,.065,.065);
      bake(pivot);
    }
    if(kind==='rickshaw'){
      // Original Indian auto-rickshaw: smooth rounded canopy, open cabin,
      // three tyres, twin headlights, front mudguard and clearly visible driver.
      const green=variant%2?0x169356:0x08794b, yellow=0xffca32, trim=0x26353b;
      piece(body,'softBox',green,0,.68,-.14,1.84,.76,2.12);
      piece(body,'sculpt',green,0,.88,.58,1.64,1.00,1.20);
      piece(body,'softBox',trim,0,1.10,-.39,1.52,.20,1.16); // passenger seat
      piece(body,'round',trim,0,1.42,-.88,1.50,.67,.18);
      piece(body,'softBox',yellow,0,1.60,-1.00,1.82,1.0,.36); // rear canopy
      piece(body,'sculpt',yellow,0,2.16,-.24,1.97,.38,1.95); // rounded fabric roof
      piece(body,'softBox',yellow,0,2.05,-.23,1.87,.13,1.94);
      for(const k of [-1,1]){
        rod(body,trim,[k*.74,1.04,.64],[k*.77,2.08,.63],.055);
        rod(body,yellow,[k*.82,1.08,-.88],[k*.86,2.08,-.88],.065);
        rod(body,trim,[k*.78,1.57,.50],[k*.98,1.62,.68],.035);
        piece(body,'softBox',trim,k*.99,1.62,.68,.20,.24,.12);
        piece(body,'round',yellow,k*.88,.84,-.26,.037,.14,1.02);
        piece(body,'softBox',green,k*.82,.58,-.70,.30,.56,.83);
        piece(body,'round',trim,k*.59,.94,1.03,.39,.33,.13);
        piece(body,'sculpt',0xffedb5,k*.59,.94,1.114,.28,.25,.11);
        piece(body,'round',0xffb84d,k*.78,.91,1.02,.15,.19,.12);
      }
      // Windscreen as open aperture with frame and central wiper: no opaque face obstruction.
      rod(body,yellow,[-.77,2.08,.63],[.77,2.08,.63],.076);
      rod(body,trim,[-.74,1.08,.66],[.74,1.08,.66],.06);
      rod(body,trim,[.27,1.13,.69],[.49,1.52,.58],.023);
      piece(body,'sculpt',green,0,.56,1.01,.66,.43,.80); // curved front fender
      piece(body,'round',trim,0,.68,1.14,.47,.30,.15);
      piece(body,'round',0xf8ce41,0,.74,1.23,.38,.18,.04);
      for(let i=0;i<3;i++)piece(body,'box',0x334344,-.10+i*.10,.74,1.256,.055,.055,.018);
      // seated driver looking toward oncoming player
      if(!driver){
        piece(body,'softBox',0xc5a376,0,1.36,.45,.59,.53,.40);
        face(body,{skin:0xb97444,hair:0x322822,stache:true},0,1.73,.50);
        for(const k of [-1,1]){rod(body,0xcd9d70,[k*.26,1.47,.43],[k*.42,1.16,.74],.095);piece(body,'smooth',0xcd9d70,k*.42,1.16,.74,.20,.16,.20);}
      }
      rod(body,trim,[-.47,1.16,.74],[.47,1.16,.74],.045);
      wheel(-.79,.39,-.72,.39,.21);wheel(.79,.39,-.72,.39,.21);wheel(0,.39,1.01,.39,.21);
    }else{
      const paint=variant%2?0x3274b8:0x2468a6;
      // Compact scooter: curved front fairing, two wheels, lights and helmeted rider.
      piece(body,'softBox',paint,0,.62,.12,.73,.61,1.47);
      piece(body,'round',0x273d44,0,.93,-.37,.57,.20,.77);
      piece(body,'sculpt',paint,0,.94,.69,.79,.94,.57);
      piece(body,'round',0xf4e2b2,0,1.14,.93,.51,.29,.16);
      piece(body,'smooth',0xfff5c7,0,1.17,1.02,.34,.21,.14);
      piece(body,'round',0x344b53,0,.50,.99,.52,.13,.05);
      piece(body,'round',paint,0,.53,.71,.52,.26,.63);
      rod(body,0x2c4148,[-.55,1.32,.70],[.55,1.32,.70],.045);
      for(const k of [-1,1]){
        rod(body,0x34444b,[k*.47,1.32,.70],[k*.60,1.57,.78],.033);
        piece(body,'round',0x34444b,k*.66,1.58,.79,.25,.14,.08);
        piece(body,'round',0xffce62,k*.33,1.05,.94,.13,.09,.08);
        if(!driver){
          piece(body,'round',0x33465a,k*.23,.80,-.04,.23,.53,.31,0,0,k*.12);
          rod(body,0x896343,[k*.25,1.57,-.18],[k*.48,1.32,.69],.092);
          piece(body,'smooth',0xe1ac75,k*.48,1.32,.72,.18,.16,.17);
        }
      }
      if(!driver){
        piece(body,'round',variant%2?0x425477:0xe16b46,0,1.48,-.22,.65,.70,.47,-.12);
        face(body,{skin:0xd49a69,hair:0x352621,hat:'helmet',accent:variant%2?0x65a79d:0xf2cc5b},0,1.99,-.16);
      }
      wheel(0,.36,.74,.36,.19);wheel(0,.36,-.67,.36,.19);
    }
    bake(body,true);
    if(driver){
      const scale=kind==='rickshaw'?.70:.84;
      root.add(driver.root);driver.root.scale.setScalar(scale);
      driver.root.position.set(0,(kind==='rickshaw'?1.03:.98)-driver.meta.hipY*scale,kind==='rickshaw'?.28:-.32);
      driver.sample([{name:'Drive',time:0,weight:1}]);
    }
    return {root,body,wheels,kind,driver};
  }
  return {piece,rod,bake,face,citizen,animal,traffic};
}
