// Canvas compatibility renderer. Same deterministic simulation, controls and routes.
// Intentionally distinct from the full skinned WebGL renderer; no GPU is required.
import {STOPS,HAZARDS,LANES,ROUTE_LENGTH,routeAt,hazardDelta,hazardX,hazardCue} from '../core.js';
import {frame,districtAt} from './route.js';
const PI=Math.PI, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),palette=['#ffcf76','#da8675','#92c6b3','#f2d4a2','#a5b9d7','#eab596'];
export class CompatScene{
 constructor(container,settings){this.settings=settings;this.container=container;this.canvas=document.createElement('canvas');container.replaceChildren(this.canvas);this.ctx=this.canvas.getContext('2d');if(!this.ctx)throw Error('Canvas unavailable');this.mode='compatibility';this.performance={fps:0,mode:'Canvas 2D'};this.intervals=[];this.elapsed=0;this.throwState=null;this.spark=0;this.broken=new Set();this.yields=new Map();this.resize();window.addEventListener('resize',()=>this.resize());this.update(null,0,false);}
 resize(){this.w=this.container.clientWidth||innerWidth;this.h=this.container.clientHeight||innerHeight;this.applyQuality();}
 applyQuality(){const ratio=Math.min(devicePixelRatio||1,this.settings.quality==='low'?1:1.5);this.canvas.width=Math.round(this.w*ratio);this.canvas.height=Math.round(this.h*ratio);this.canvas.style.width=this.w+'px';this.canvas.style.height=this.h+'px';this.ctx.setTransform(ratio,0,0,ratio,0,0);this.needsDraw=true;}
 resetEffects(){this.throwState=null;this.spark=0;this.broken.clear();this.yields.clear();}
 throwPaper(e){this.throwState={...e,age:0};}
 burst(){this.spark=.65;}
 impact(e,run){if(e.animal)this.yields.set(e.id,this.elapsed);else if(e.name==='crate'||e.name==='cart')this.broken.add(Math.floor(run.distance/ROUTE_LENGTH)+':'+e.id);this.spark=.4;}
 nearMiss(){this.spark=.65;}
 measure(dt){if(dt>0&&dt<.7){this.intervals.push(dt);if(this.intervals.length>100)this.intervals.shift();const a=[...this.intervals].sort((a,b)=>a-b);this.performance.fps=Math.round(a.length/a.reduce((s,v)=>s+v,0));this.performance.p95=Math.round(a[Math.floor((a.length-1)*.95)]*1000);}}
 update(run,dt,active){
  const c=this.ctx,w=this.w,h=this.h,portrait=h>w,d=run?.distance||0,x=run?.x||0,clock=run?.clock||0;this.elapsed+=dt;const horizon=h*(portrait?.37:.36), focal=Math.min(w*1.00,h*.86),cam=frame(d-7.8,x,3.7),yaw=frame(d-2).yaw,tx=-Math.sin(yaw),tz=-Math.cos(yaw),nx=Math.cos(yaw),nz=-Math.sin(yaw);
  const proj=(s,l=0,y=0)=>{const p=frame(s,l,y),dx=p.x-cam.x,dz=p.z-cam.z,z=dx*tx+dz*tz,k=focal/Math.max(.5,z);return [w*.5+(dx*nx+dz*nz)*k,horizon+(cam.y-p.y)*k,k,z];};
  const poly=(pts,col)=>{if(!pts.every(p=>p[3]===undefined||p[3]>.35))return;c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();};
  const ellipse=(x,y,a,b,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,2*PI);c.fill();};
  const rect=(x,y,a,b,col,r=0)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,a,b,r);c.fill();};
  const line=(x,y,X,Y,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
  const sky=c.createLinearGradient(0,0,0,horizon+100);sky.addColorStop(0,'#169fbd');sky.addColorStop(.65,'#91d8d9');sky.addColorStop(1,'#ffe3ae');c.fillStyle=sky;c.fillRect(0,0,w,h);ellipse(w*.84,h*.18,Math.min(w,h)*.085,Math.min(w,h)*.085,'#fff3ba');
  for(let j=0;j<8;j++){const f=((j*.173+d*.0009)%1.12)*w;ellipse(f,horizon*.43+(j%3)*h*.018,w*.087,h*.015,'#e8f3d988');ellipse(f+w*.04,horizon*.42+(j%3)*h*.018,w*.069,h*.012,'#fff2d780');}
  c.fillStyle='#e6b985';c.fillRect(0,horizon,w,h-horizon);
  for(let j=0;j<23;j++){const f=((j*47-d*.12)%(w+100)+w+100)%(w+100)-50,ww=22+(j%5)*10,hh=28+(j%7)*8;rect(f,horizon-hh,ww,hh+3,j%2?'#d1c7a8':'#c2c4b1',2);if(j%5===0)rect(f+ww*.3,horizon-hh-5,ww*.35,6,'#c0c1ae');}

  for(let z=100;z>-8;z-=2){let s=d+z,t=s-2,side1=proj(s,-4.32),side2=proj(s,4.32),side3=proj(t,4.32),side4=proj(t,-4.32);poly([proj(s,-7),proj(s,7),proj(t,7),proj(t,-7)],'#c97458');poly([side1,side2,side3,side4],Math.floor(s/2)%2?'#656e77':'#68717a');for(const side of [-1,1]){poly([proj(s,side*4.32,.13),proj(s,side*4.57,.13),proj(t,side*4.57,.13),proj(t,side*4.32,.13)],Math.floor(s/2)%2?'#eeb544':'#284346');}
  if(Math.floor(s/2)%3!==1)for(const l of [-1.33,1.33])poly([proj(s,l-.04,.02),proj(s,l+.04,.02),proj(t+.72,l+.04,.02),proj(t+.72,l-.04,.02)],'#f6e6b7');}
  const actors=[];
  const architecture=(s,side,i)=>{const district=districtAt(s);if(district==='park'){for(let j=0;j<2;j++){const q=proj(s+j*4.8,side*6.5),k=q[2];line(q[0],q[1],q[0],q[1]-3.7*k,'#705343',.24*k);for(let n=0;n<6;n++)ellipse(q[0]+Math.sin(n*2.4)*k,q[1]-(3.6+.7*Math.sin(n*3))*k,1.35*k,.85*k,i%4===0?'#de7398':n%2?'#659951':'#367d54');}return;}const level=district==='residential'?4.6:district==='temple'?3.9:district==='modern'?8.4:6.0;const a=proj(s,side*6.5),b=proj(s+9.5,side*6.5),A=proj(s,side*6.5,level+(i%3)),B=proj(s+9.5,side*6.5,level+(i%3)),col=district==='heritage'?'#e8c08e':district==='temple'?'#edb67f':district==='modern'?'#96b9c5':palette[Math.abs(i+side*3)%palette.length];if(a[3]<.5||b[3]<.5)return;poly([a,b,B,A],col);
   poly([proj(s,side*6.49,2.2),proj(s+9.5,side*6.49,2.2),proj(s+9.5,side*6.49,2.45),proj(s,side*6.49,2.45)],'#f5dfb1');
   for(let j=0;j<4;j++){const ss=s+.65+j*2.18;for(let yy=3.1;yy<level-.1+(i%3);yy+=1.65){poly([proj(ss,side*6.46,yy),proj(ss+1.32,side*6.46,yy),proj(ss+1.32,side*6.46,yy+1.23),proj(ss,side*6.46,yy+1.23)],'#365661');poly([proj(ss+.12,side*6.45,yy+.12),proj(ss+1.20,side*6.45,yy+.12),proj(ss+1.20,side*6.45,yy+.27),proj(ss+.12,side*6.45,yy+.27)],'#e8bc80');}}
   for(let j=0;j<3;j++){let ss=s+.3+j*3.1;poly([proj(ss,side*6.45,.25),proj(ss+2.7,side*6.45,.25),proj(ss+2.7,side*6.45,1.95),proj(ss,side*6.45,1.95)],'#264b55');for(let n=0;n<5;n++){let st=ss+n*.54;poly([proj(st,side*6.5,2.8),proj(st+.52,side*6.5,2.8),proj(st+.52,side*5.27,2.3),proj(st,side*5.27,2.3)],n%2?'#fff0cb':side<0?'#d84c4e':'#278e89');}}
   if(i%3===0){const p=proj(s+1,side*5.4),k=p[2];rect(p[0]-.23*k,p[1]-.25*k,.46*k,.25*k,'#b97a55',.07*k);ellipse(p[0],p[1]-.44*k,.33*k,.26*k,'#438d6c');}};
  const start=Math.floor((d-6)/10)*10;for(let s=start;s<d+90;s+=10){const i=Math.floor(s/10);for(const side of [-1,1])actors.push({s:s+5,draw:()=>architecture(s,side,i)});}
  const object=(s,l,kind,role)=>{const p=proj(s,l),[X,Y,k]=p;if(p[3]<.5)return;const draw=(fn)=>{c.save();c.translate(X,Y);c.scale(k,k);fn();c.restore();};draw(()=>{
    ellipse(0,.055,kind==='auto'?1.12:kind==='cow'?.85:.65,.19,'#283d4580'); 
    if(kind==='building')return;
    if(kind==='auto'){
      rect(-.83,-1.73,1.66,1.40,'#167c54',.25);rect(-.90,-2.15,1.80,.52,'#ffca35',.22);
      rect(-.67,-1.82,1.34,.73,'#27444c',.10);ellipse(0,-1.43,.24,.29,'#a87955');ellipse(0,-1.65,.18,.10,'#392f26');rect(-.30,-1.32,.60,.37,'#c5ad7e',.10);
      line(-.67,-1.86,-.59,-1.12,'#f8c238',.11);line(.67,-1.86,.59,-1.12,'#f8c238',.11);
      rect(-.18,-.68,.36,.67,'#27363b',.15);rect(-.43,-.81,.86,.40,'#14865b',.18);ellipse(0,-.89,.19,.18,'#263b3e');ellipse(0,-.89,.14,.14,'#fff2b9');
      rect(-.16,-.63,.32,.12,'#f1c347',.03);ellipse(-.91,-1.51,.13,.12,'#40585b');ellipse(.91,-1.51,.13,.12,'#40585b');
    }
    else if(kind==='dog'||kind==='cow'){
      const cow=kind==='cow',sz=cow?1.26:.72,coat=cow?'#f4dfc3':'#bd783f',dark=cow?'#9b725c':'#784a2d',foot=cow?'#54453d':'#ffeaca';
      const phase=(role?.travel??d*.2)/(cow?.8:.66)*2*PI; c.scale(sz,sz);
      ellipse(0,-.72,.43,.40,coat);if(cow){ellipse(-.13,-.98,.35,.24,coat);ellipse(-.29,-.75,.16,.23,dark);}
      for(let j=0;j<4;j++){const x=(j%2?-1:1)*(j<2?.25:.19),p=phase+(cow?j*PI/2:(j===0||j===3?0:PI)),swing=Math.max(0,Math.sin(p)),fy=-.025-swing*.20,fx=x+.055*Math.cos(p);line(x,-.63,fx,-.32-swing*.10,coat,.16);line(fx,-.32-swing*.10,fx,fy,dark,.115);ellipse(fx,fy,.10,.055,foot);}
      if(cow){line(-.19,-1.25,-.36,-1.48,'#dfb987',.10);line(.19,-1.25,.36,-1.48,'#dfb987',.10);ellipse(-.36,-1.18,.18,.09,coat);ellipse(.36,-1.18,.18,.09,coat);}
      else{poly([[-.29,-1.06],[-.39,-1.44],[-.10,-1.24]],dark);poly([[.29,-1.06],[.39,-1.44],[.10,-1.24]],dark);poly([[-.29,-1.17],[-.35,-1.36],[-.18,-1.24]],'#d9a18f');poly([[.29,-1.17],[.35,-1.36],[.18,-1.24]],'#d9a18f');}
      ellipse(0,-1.10,.34,.31,coat);
      for(const x of [-.13,.13]){ellipse(x,-1.16,.083,.088,'#fff6e3');ellipse(x,-1.16,.049,.059,'#392b29');ellipse(x-.018,-1.19,.016,.017,'#fff');}
      ellipse(0,-.95,cow?.25:.18,.13,cow?'#cf9b90':'#ffe9c9');
      if(cow){ellipse(-.105,-.95,.035,.025,'#7a4c44');ellipse(.105,-.95,.035,.025,'#7a4c44');}else ellipse(0,-.99,.084,.050,'#3a2c25');
    }
    else if(kind==='scooter'){rect(-.51,-1.22,1.02,.82,'#e57c54',.21);rect(-.18,-.55,.36,.56,'#23363d',.12);ellipse(0,-1.24,.19,.16,'#fff6d5');rect(-.31,-2.0,.62,.87,'#334f70',.2);ellipse(0,-2.15,.31,.32,'#e9b742');line(-.29,-1.67,-.55,-1.23,'#ad694c',.18);line(.29,-1.67,.55,-1.23,'#ad694c',.18);}
    else if(kind==='person'){const colors={chai:'#f5efe3',kirana:'#488d85',verma:'#9375b5',press:'#dc9665',phool:'#e4b24f',florist:'#e54e84'};let body=colors[role]||'#5d9baf',fat=role==='florist'?1.18:.82;rect(-.58,-1.1,1.16,.93,body,.12);ellipse(0,-1.40,.34*fat,.37,'#ad7047');ellipse(0,-1.65,.35*fat,.17,'#31323c');ellipse(-.12,-1.40,.033,.04,'#27272e');ellipse(.12,-1.40,.033,.04,'#27272e');if(role==='florist'){ellipse(0,-1.50,.055,.055,'#d83a3c');line(-.32,-1.16,.35,-.42,'#ffcb50',.13);}else line(-.24,-1.33,.24,-1.33,'#4a322c',.055);line(-.39,-.96,-.61,-.63,'#ad7047',.15);line(.39,-.96,.56,-.71+Math.sin(clock*3)*.09,'#ad7047',.15);line(-.23,-.2,-.26,0,'#4a4744',.2);line(.23,-.2,.26,0,'#4a4744',.2);}
    else if(kind==='cart'){rect(-.9,-.82,1.8,.58,role==='florist'?'#e98a57':'#639c83',.05);ellipse(-.63,-.13,.23,.23,'#36464a');ellipse(.63,-.13,.23,.23,'#36464a');line(-.78,-.88,-.78,-1.75,'#715147',.07);line(.78,-.88,.78,-1.75,'#715147',.07);rect(-1.04,-1.81,2.08,.24,'#eeb84e',.07);for(let j=0;j<6;j++)ellipse(-.7+j*.27,-.87,.16,.16,role==='chai'?'#b1794a':j%2?'#eea32c':'#ee635d');}
    else if(kind==='hole'){ellipse(0,-.01,.76,.25,'#afa096');ellipse(0,-.02,.64,.18,'#182d37');}
    else if(kind==='puddle'){ellipse(0,0,.87,.31,'#5896a5');ellipse(-.44,-.05,.43,.19,'#5896a5');ellipse(.17,-.12,.40,.22,'#5896a5');ellipse(-.2,-.04,.35,.045,'#c9e2db');}
    else if(kind==='cone'){poly([[-.32,-.1],[.32,-.1],[.12,-.82],[-.12,-.82]],'#ef8c41');rect(-.21,-.39,.42,.12,'#fff0c8');rect(-.42,-.12,.84,.13,'#38434b');}
    else{rect(-.72,-.85,1.44,.84,'#b88a50',.045);line(-.66,-.78,.66,-.1,'#785842',.09);line(.66,-.78,-.66,-.1,'#795d43',.09);}
   });};
  for(const s of STOPS){let delta=s.at-routeAt(d);if(delta<-10)delta+=ROUTE_LENGTH;if(delta>65)continue;let at=d+delta,side=s.lane;actors.push({s:at,draw:()=>{object(at,side*5.55,'cart',s.id);object(at-.8,side*4.98,'person',s.id);if(run?.nextStop?.id===s.id||!run&&s.id==='chai'){let [X,Y,k]=proj(at-.8,side*4.98,2.15);ellipse(X,Y,.27*k,.34*k,'#e44946');rect(X-.13*k,Y-.1*k,.26*k,.20*k,'#fff1ce',.04*k);poly([[X-.18*k,Y+.17*k],[X+.18*k,Y+.17*k],[X,Y+.42*k]],'#e44946');}}});}
  for(const h of HAZARDS){const delta=hazardDelta(h,d);if(delta>88||delta<-6||this.broken.has(Math.floor(d/ROUTE_LENGTH)+':'+h.id))continue;let l=hazardX(h,clock),age=this.elapsed-(this.yields.get(h.id)??-100);if(age>=0&&age<1.7)l+=(h.lane===1?1:-1)*age*1.8;actors.push({s:d+delta,draw:()=>object(d+delta,l,{rickshaw:'auto',manhole:'hole'}[h.type]||h.type,{travel:d*h.approach})});}
  const next=run?.nextStop;if(next&&next.delta<27){const s=d+next.delta,side=LANES[next.lane+1];poly([proj(s-2.8,side-.88,.04),proj(s-2.8,side+.88,.04),proj(s+2.8,side+.88,.04),proj(s+2.8,side-.88,.04)],'rgba(86,235,203,.30)');}
  actors.sort((a,b)=>b.s-a.s);for(const a of actors)a.draw();
  const [X,Y,K]=proj(d,x);const k=Math.min(K,Math.min(w,h)*.135);if(K>0){c.save();c.translate(clamp(w*.5+(X-w*.5)*.27,w*.24,w*.76),Math.min(Y,h*.77));c.scale(k,k);let t=active?d*4:0,bob=this.settings.motion?0:Math.sin(t)*.017;
   ellipse(0,.12,.82,.23,'#273f4c85');line(-.04,-.05,-.04,-1.14,'#202d39',.31);line(-.05,-.14,-.05,-1.03,'#6b7880',.08);line(0,-.44,0,-1.5,'#526d67',.15);line(-.44,-1.10,.44,-1.10,'#4b5359',.13);line(-.29,-.97,-.23+Math.sin(t)*.1,-.36,'#a37b52',.22);line(.29,-.97,.23-Math.sin(t)*.1,-.36,'#a37b52',.22);rect(-.45,-1.59+bob,.9,.82,'#c6a06b',.22);line(-.35,-1.48,-.52,-1.28,'#aa734b',.19);line(.35,-1.48,.52,-1.28,'#aa734b',.19);line(-.52,-1.28,-.43,-1.09,'#b67f51',.14);line(.52,-1.28,.43,-1.09,'#b67f51',.14);ellipse(0,-1.86+bob,.34,.37,'#b77b50');ellipse(0,-2.02+bob,.38,.21,'#a67e45');rect(-.38,-2.05+bob,.76,.12,'#80603d',.05);line(-.39,-1.55,.32,-.83,'#864d3d',.10);rect(-.40,-.98,.80,.13,'#794737',.04);rect(-.56,-.71,1.12,.12,'#36514d',.04);let n=run?.papersRemaining??6;for(let i=0;i<n;i++){rect(-.48,-.79-i*.049,.96,.062,i%2?'#e8dec6':'#fff3d6',.02);}line(-.26,-.73,-.26,-.77-n*.049,'#705e4d',.04);line(.26,-.73,.26,-.77-n*.049,'#705e4d',.04);
   if(this.throwState){this.throwState.age+=dt;const u=clamp(this.throwState.age/.8,0,1),a=this.throwState.lane;line(a*.31,-1.39,a*(.35+.66*Math.sin(PI*u)),-1.39+.15*Math.sin(PI*u),'#b67f51',.19);if(u>.25){c.save();c.translate(a*(.5+u*2.5),-1.55-Math.sin(u*PI)*.61);c.rotate(a*u*4);rect(-.20,-.12,.40,.24,'#fff2d2',.02);line(-.14,-.04,.14,-.04,'#6e665d',.035);c.restore();}if(u>=1)this.throwState=null;}
   if(this.spark>0&&!this.settings.motion){const t=1-this.spark/.65;for(let j=0;j<10;j++){const a=j*2.4;ellipse(Math.sin(a)*(1+t),-1+Math.cos(a)*(.4+t),.045,.052,'#ffd279');}}c.restore();}
  this.spark=Math.max(0,this.spark-dt);
  if(!this.settings.motion){for(let i=0;i<15;i++){let a=((i*127+this.elapsed*(24+i%4*7))%w),b=((i*83+this.elapsed*14)%h);ellipse(a,b,2+i%3,1.5,i%2?'#f291ae77':'#ffdb8a99');}}
 }
}
