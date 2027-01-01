import './style.css';
import wordmark from '../../media/branding/Khabarwala_Wordmark.png?url';
import rideTrack from '../../media/gameplay-concept/Khabarwala_Original_Ride_Soundtrack.m4a?url';
import fanfareTrack from '../../media/gameplay-concept/Khabarwala_Victory_Fanfare.m4a?url';
import {GameRun,commitResult,defaultProfile,STOPS,HAZARDS,hazardDelta,hazardX,hazardCue,STEP_SECONDS} from './core.js';
import {crashPose} from './v14-recovery.js';
import {StudioScene,cleanMaterial} from './v09/scene.js';
import {CompatScene} from './v09/compat.js';
import {districtName} from './v09/route.js';
import {SkinnedCast} from './animation/skinned-cast.js';
import {urlsForLevel} from './character-assets.js';
import regionalV16 from '../assets/characters/v16/regional-meta.json' with {type:'json'};
import camelV16 from '../assets/characters/v16/camel-meta.json' with {type:'json'};
import * as T from 'three';
import {setHeroPaintTextures,heroPaintReady} from './v09/stylized.js';
import heroAlbedoURL from '../assets/characters/v13/hero/courier_albedo_2048.png?url';
import heroFinishURL from '../assets/characters/v13/hero/courier_finish_1024.png?url';
import heroV13 from '../assets/characters/v13/hero/manifest.partial.json' with {type:'json'};
import animalsV13 from '../assets/characters/v13/animals/manifest.partial.json' with {type:'json'};
import artV15 from '../assets/characters/v15/manifest.partial.json' with {type:'json'};
import artV11 from '../assets/characters/v11/manifest.partial.json' with {type:'json'};
const $=id=>document.getElementById(id);
const defaults={sound:true,assist:false,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,showFps:true,quality:'auto',leftHanded:false,swipe:true,controlSize:'normal',level:'dilli',lighting:'day'};
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
let settings={...defaults,...load('khabarwala:settings',{}),assist:false};
const requestedCity=new URLSearchParams(location.search).get('city');if(['pink','dilli'].includes(requestedCity))settings.level=requestedCity;
let profile={...defaultProfile(),...load('khabarwala:profile',{})};
if(!Array.isArray(profile.processed))profile=defaultProfile();
let visualScore=0,resultPending=null,resultClock=0,lastCombo=1;
let run=null,view,screen='home',settingsFrom='home',pendingDeliver=null,pendingLeft=false,pendingRight=false,feedbackUntil=0,accumulator=0,lastTime=performance.now(),lastHUD=0;
function cityLoading(level,progress=0,stage='Preparing your route…'){const el=$('city-loader');el.hidden=false;el.dataset.city=level;$('loader-city').textContent=level==='pink'?'Pink City':'Dilli Bazaar';$('loader-stage').textContent=stage;$('loader-fill').style.width=Math.round(progress*100)+'%';$('loader-progress').setAttribute('aria-valuenow',String(Math.round(progress*100)));}
function hideCityLoader(){ $('city-loader').hidden=true; }
const fmt=n=>Math.round(n).toLocaleString('en-IN');
const names={manhole:'OPEN MANHOLE',cone:'TRAFFIC CONES',puddle:'PUDDLE',cart:'MARKET CART',rickshaw:'ONCOMING AUTO-RICKSHAW',gate:'NARROW GATE',scooter:'ONCOMING SCOOTER',dog:'STRAY DOG',cow:'BUFFALO',camel:'CAMEL',pottery:'POTTERY',textilecart:'TEXTILE CART',camelbarrier:'MARKET BARRIER',crate:'CRATES'};
$('wordmark').src=wordmark;
$('home-best').textContent=`BEST ${fmt(profile.best)}`;
$('home').querySelector('.home-foot span').textContent='Tap Play · Enter or Tab';
const audio={
  ride:new Audio(rideTrack),fanfare:new Audio(fanfareTrack),deliveryFanfare:new Audio(fanfareTrack),fanfareTimer:null,ctx:null,
  initialize(){
    this.ride.loop=true;this.ride.volume=.3;this.fanfare.volume=.75;this.deliveryFanfare.volume=.52;
    if(settings.sound&&!this.ctx){try{this.ctx=new AudioContext();}catch{}}
    this.ctx?.resume?.().catch(()=>{});
  },
  start(){this.endCelebration();this.fanfare.pause();this.fanfare.currentTime=0;this.ride.currentTime=0;if(settings.sound)this.ride.play().catch(()=>{});},
  pause(){this.ride.pause();this.endCelebration();},
  resume(){if(settings.sound)this.ride.play().catch(()=>{});},
  finish(complete){this.endCelebration();this.ride.pause();if(settings.sound&&complete){this.fanfare.currentTime=0;this.fanfare.play().catch(()=>{});}},
  stop(){this.endCelebration();this.ride.pause();this.fanfare.pause();},
  endCelebration(){clearTimeout(this.fanfareTimer);this.deliveryFanfare.pause();this.ride.volume=.3;},
  celebrate(){if(!settings.sound)return;this.endCelebration();this.deliveryFanfare.currentTime=0;this.ride.volume=.14;this.deliveryFanfare.play().catch(()=>{});this.fanfareTimer=setTimeout(()=>this.endCelebration(),1350);},
  tone(kind){if(!settings.sound||!this.ctx||this.ctx.state!=='running')return;
    // Short UI sound effects, not music: a soft delivery bell or collision thud.
    const ctx=this.ctx,t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=kind==='hit'?'triangle':'sine';
    const f=kind==='perfect'?940:kind==='hit'?120:kind==='lane'?330:620;
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(kind==='hit'?58:f*.78,t+.09);
    g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.17);
  }
};
function show(name){
  screen=name;
  for(const [id,key] of [['home','home'],['hud','playing'],['pause-screen','paused'],['settings','settings'],['results','results'],['error','error']])$(id).hidden=key!==name;
  document.getElementById('app').dataset.screen=name;
  if(name==='home')requestAnimationFrame(()=>$('play').focus({preventScroll:true}));
  if(name==='playing')document.activeElement?.blur?.();
  if(name==='paused')requestAnimationFrame(()=>$('resume').focus({preventScroll:true}));
  if(name==='results')requestAnimationFrame(()=>$('again').focus({preventScroll:true}));
  if(name==='settings')requestAnimationFrame(()=>$('sound').focus({preventScroll:true}));
}
function applySettings(){
  document.body.classList.toggle('reduced',settings.motion);
  document.body.classList.toggle('left-handed',settings.leftHanded);document.body.classList.toggle('large-controls',settings.controlSize==='large');
  $('swipe').checked=settings.swipe;$('control-size').value=settings.controlSize;
  $('sound').checked=settings.sound;$('motion').checked=settings.motion;$('show-fps').checked=settings.showFps;$('quality').value=settings.quality;
  $('fps').hidden=!settings.showFps;$('route-select').value=settings.level;$('lighting').value=settings.lighting;$('home-district').textContent=settings.level==='pink'?'PINK CITY':'DILLI BAZAAR';$('pause-district').textContent=$('home-district').textContent;$('home-time').textContent=settings.lighting==='cycle'?'AUTO CYCLE':settings.lighting.toUpperCase();if(view)view.needsDraw=true;
  if(run)run.assist=false;
  if(!settings.sound)audio.stop();
  view?.applyQuality(true);
  save('khabarwala:settings',settings);
}
function flash(message,type='normal',secs=1.25){
  const el=$('feedback');el.textContent=message;el.className=`feedback show ${type}`;feedbackUntil=performance.now()+secs*1000;
}
function start(){
  if(!view||screen==='playing')return;
  audio.initialize();visualScore=0;lastCombo=1;resultPending=null;run=new GameRun({assist:false,level:settings.level});view.resetEffects();clearInputs();accumulator=0;feedbackUntil=0;lastHUD=0;
  $('feedback').className='feedback';$('ready-banner').hidden=true;
  show('playing');audio.start();renderHUD(true);flash('STEER INTO THE CORRECT LANE • TAP THE RED TIMER','normal',2.2);
}
function pause(){
  if(screen!=='playing'||!run)return;
  run.pause();clearInputs();accumulator=0;audio.pause();show('paused');
}
function resume(){
  if(screen!=='paused'||!run)return;
  run.resume();clearInputs();accumulator=0;audio.initialize();audio.resume();show('playing');renderHUD(true);
}
function home(){audio.stop();run=null;view.resetEffects();clearInputs();accumulator=0;$('home-best').textContent=`BEST ${fmt(profile.best)}`;show('home');}
function openSettings(){
  settingsFrom=screen;show('settings');applySettings();
}
function closeSettings(){show(settingsFrom==='paused'?'paused':'home');}
function clearInputs(){pendingDeliver=null;pendingLeft=false;pendingRight=false;}
function shift(dir){
  if(screen!=='playing')return;
  if(dir<0)pendingLeft=true;else pendingRight=true;
}
function deliver(){const target=$('recipient-target');if(screen==='playing'&&!target.hidden&&target.dataset.recipient)pendingDeliver=target.dataset.recipient;}
function renderRecipient(){const el=$('recipient-target'),rect=screen==='playing'?view.recipientTarget?.(run):null;el.hidden=!rect;if(!rect){delete el.dataset.recipient;return;}el.dataset.recipient=rect.id;el.classList.toggle('ready',Boolean(rect.ready));el.setAttribute('aria-label','Deliver newspaper to '+(run.nextStop?.name||'recipient'));for(const k of ['left','top','width','height'])el.style[k]=rect[k]+'px';el.style.setProperty('--timer-angle',Math.round(rect.fraction*360)+'deg');el.firstElementChild.textContent=rect.remaining.toFixed(1)+'s';}
function handleEvents(){
  if(!run)return;
  for(const e of run.drain()){
    if(e.type==='throw'){view.throwPaper(e);flash('NEWSPAPER ON THE WAY','normal',.65);}
    else if(e.type==='throwCancelled'){view.cancelThrow?.();flash('DELIVERY INTERRUPTED','warn',1.2);}
    else if(e.type==='papersScattered'){view.scatterPapers?.(e);flash('NEWSPAPERS LOST • RECOVERING','warn',2.1);}
    else if(e.type==='restarted'){view.resetEffects();clearInputs();visualScore=0;lastCombo=1;lastHUD=0;resultPending=null;flash('FRESH SHIFT • NEW NEWSPAPERS','good',1.8);}
    else if(e.type==='recovered')flash('BACK ON THE BIKE!','good',.9);
    else if(e.type==='delivery'){
      flash(`${e.perfect?'PERFECT!':e.grade==='great'?'GREAT TIMING!':'DELIVERED!'} +${e.points}${e.priorityOnTime?' • ON TIME':''}`,'good',1.5);audio.tone(e.perfect?'perfect':'delivery');audio.celebrate();if(e.staged)view.celebrateDelivery?.(e);else view.throwPaper(e);
    }else if(e.type==='invalid')flash(e.reason,'warn',.85);
    else if(e.type==='miss')flash('MISSED STOP • RETRY NEXT LOOP','warn',1.4);
    else if(e.type==='hit'){view.impact(e,run);if(e.animal){flash('ANIMAL SAFE • EMERGENCY BRAKE','warn',1.5);audio.tone('hit');continue;}flash(`${names[e.name]} • NEW SHIFT AFTER RECOVERY`,'warn',1.4);audio.tone('hit');}
    else if(e.type==='stage'){flash(`RIDE LEVEL ${e.tier+1} • ${e.name.toUpperCase()}`,'good',1.8);}
    else if(e.type==='cleanPass'&&e.chain%3===0){flash(`CLEAN ROUTE ×${e.chain} • +${e.points}`,'good',.9);}
    else if(e.type==='nearMiss'){view.nearMiss?.(e);flash('NEAR MISS +15','good',.85);audio.tone('delivery');}
    else if(e.type==='checkpoint')flash('SAFE RECOVERY • −12 SEC','warn',1.6);
    else if(e.type==='crossing')flash('PEDESTRIAN CROSSING • AUTO STOP','normal',1.8);
    else if(e.type==='boundary')flash('ROAD EDGE','normal',.6);
    else if(e.type==='finish'){if(e.result.complete){resultPending=e.result;resultClock=performance.now()+1050;}else finish(e.result);}
  }
}
function finish(result){
  const prev=profile.best;profile=commitResult(profile,result);
  const persisted=save('khabarwala:profile',profile);
  audio.finish(result.complete);show('results');
  $('award').hidden=!result.complete&&!result.medal;$('award').className='award '+(result.medal||'').toLowerCase();
  $('award').querySelector('span').textContent=result.complete?'🏆':'★';
  $('medal-title').textContent=result.medal?`${result.medal.toUpperCase()} MEDAL`:result.complete?'ROUTE COMPLETE':'SHIFT REPORT';
  $('result-title').textContent=result.complete?'Shift complete!':'Time’s up!';
  $('final-score').textContent=fmt(result.score);$('result-count').textContent=`${result.count} / ${STOPS.length}`;
  for(const key of ['delivery','nearMiss','cleanPass','time','safety','completion'])$('b-'+key).textContent='+'+fmt(result[key]??0);
  $('coins').textContent='+'+fmt(result.coins);$('xp').textContent='+'+fmt(result.xp);
  $('xp-breakdown').textContent=`${result.baseXP} base + ${result.medalXP} medal XP`;
  $('result-note').textContent=!persisted?'Progress could not be saved on this browser. You can still replay.':result.score>prev?'NEW PERSONAL BEST!':result.complete?'Great work! Improve your timing on the next shift.':'Look ahead and tap the highlighted recipient from the correct lane.';
  $('confetti').replaceChildren();
  if(result.complete&&!settings.motion){
    const colors=['#ffce5b','#5af4f2','#fa745f','#fff4d6','#9bc383'];
    for(let i=0;i<50;i++){let c=document.createElement('i');c.style.setProperty('--x',((i*37)%100)+'%');c.style.setProperty('--c',colors[i%5]);c.style.setProperty('--dur',(2.0+(i%7)*.2)+'s');c.style.setProperty('--delay',(i%10)*.08+'s');c.style.setProperty('--drift',((i%9)-4)*22+'px');$('confetti').append(c);}
  }
}
function renderHUD(force=false){
  if(!run)return;
  const now=performance.now();if(!force&&now-lastHUD<90)return;lastHUD=now;
  $('deliveries').textContent=`${run.completed.size} / ${STOPS.length}`;
  $('delivery-dots').innerHTML=STOPS.map((_,i)=>`<i class="${i<run.completed.size?'done':''}"></i>`).join('');
  const seconds=Math.ceil(run.remaining);$('time').textContent=`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;
  $('time-bar').style.width=(100*run.remaining/180)+'%';
  const targetScore=(run.totalPoints??run.points+run.nearMissPoints);visualScore=settings.motion?targetScore:Math.min(targetScore,visualScore+Math.max(1,(targetScore-visualScore)*.45));$('score').textContent=fmt(visualScore);
  const combo=1+Math.min(run.streak,4)*.25;$('combo').textContent='×'+combo.toFixed(2);if(combo>lastCombo){$('combo').classList.remove('combo-pop');void $('combo').offsetWidth;$('combo').classList.add('combo-pop');}lastCombo=combo;
  $('district-name').textContent=districtName(run.distance,run.level).toUpperCase();
  $('pips').innerHTML=[0,1,2].map(i=>`<i class="${i<run.pips?'active':''}"></i>`).join('');
  $('cargo').textContent=run.papersRemaining+' PAPERS';
  $('speed').textContent=Math.round(run.speed*3.6)+' km/h'+(run.brake>.35?' · BRAKING':'');
  $('difficulty-tag').textContent=(run.difficulty?.name??'WARM UP').toUpperCase();
  const s=run.nextStop,opp=run.opportunity;
  if(s){$('next-stop').textContent=s.name+(s.priority?' • Priority':'');$('distance').textContent=run.deliveryWindow?run.deliveryWindow.remaining.toFixed(1)+'s':Math.max(0,Math.ceil(s.delta))+' m';$('lane-arrow').textContent=s.lane<0?'LEFT':s.lane>0?'RIGHT':'CENTRE';}
  const phase=run.crash?crashPose(run.crash.age,run.crash.duration,run.crash.side).phase:null;
  $('ready-banner').textContent=phase?(phase==='lift'||phase==='remount'?'REMOUNTING…':phase==='get-up'?'GETTING UP…':'RECOVERING…'):run.pendingDelivery?'PAPER IN FLIGHT':run.deliveryWindow?(opp?'TAP RECIPIENT':'MOVE '+(s?.lane<0?'LEFT':'RIGHT'))+' • '+run.deliveryWindow.remaining.toFixed(1)+'s':'';
  $('ready-banner').hidden=!(run.deliveryWindow||phase||run.pendingDelivery);
  $('hazard-banner').hidden=true; // Visual-only: read the actual obstacles, not intrusive floating warnings.
  $('route-banner')?.classList?.toggle('is-ready',Boolean(opp));
  if(feedbackUntil<now)$('feedback').classList.remove('show');
  if(settings.showFps)$('fps').textContent=(view.performance.fps||'–')+' FPS · '+(view.performance.p95??'–')+'ms · '+(view.mode==='compatibility'?'2D':(view.performance.drawCalls??'–')+'d');
}
function bind(id,fn){$(id).addEventListener('click',fn);}
bind('play',start);bind('pause',pause);bind('resume',resume);bind('again',start);
bind('restart',()=>{run=null;start();});bind('pause-home',home);bind('result-home',home);
bind('home-settings',openSettings);bind('pause-settings',openSettings);bind('settings-back',closeSettings);
bind('retry',()=>location.reload());
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{flash('FULLSCREEN NOT AVAILABLE','normal',1);}}
for(const id of ['home-fullscreen','pause-fullscreen']){if(!document.documentElement.requestFullscreen)$(id).hidden=true;else bind(id,fullscreen);}
let swipeStart=null;
$('world').addEventListener('pointerdown',e=>{if(screen==='playing'&&settings.swipe){swipeStart={x:e.clientX,y:e.clientY,id:e.pointerId};$('world').setPointerCapture?.(e.pointerId);}});
$('world').addEventListener('pointerup',e=>{if(!swipeStart||swipeStart.id!==e.pointerId)return;const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy))shift(Math.sign(dx));});
$('world').addEventListener('pointercancel',()=>{swipeStart=null;});
for(const [id,key] of [['sound','sound'],['motion','motion'],['show-fps','showFps'],['quality','quality'],['swipe','swipe'],['control-size','controlSize'],['lighting','lighting']]){
  $(id).addEventListener('change',e=>{settings[key]=['quality','controlSize','lighting'].includes(key)?e.target.value:e.target.checked;if(key==='sound'&&settings.sound)audio.initialize();applySettings();});
}
// Route assets are rebuilt on menu selection; reload prevents retaining old GPU resources.
$('route-select').addEventListener('change',e=>{settings.level=e.target.value;save('khabarwala:settings',settings);cityLoading(settings.level,.04,'Travelling to your city…');$('play').disabled=true;const url=new URL(location.href);url.searchParams.set('city',settings.level);setTimeout(()=>location.assign(url),170);});
// Buttons accept both pointer and keyboard clicks. Pointerdown makes touch latency independent of click delay.
for(const [id,fn] of [['left',()=>shift(-1)],['right',()=>shift(1)],['recipient-target',deliver]]){
  $(id).addEventListener('pointerdown',e=>{e.preventDefault();fn();});
  $(id).addEventListener('click',e=>{if(e.detail===0)fn();});
}
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  const key=e.key.toLowerCase();
  if(screen==='home'&&((key==='enter'||key===' '||key==='tab'&&!e.shiftKey)&&document.activeElement===$('play'))){e.preventDefault();start();return;}
  if(screen==='results'&&key==='enter'&&document.activeElement===$('again')){e.preventDefault();start();return;}
  if(key==='escape'){
    if(screen==='playing')pause();else if(screen==='paused')resume();else if(screen==='settings')closeSettings();return;
  }
  if(screen!=='playing')return;
  if(['arrowleft','arrowright','a','d',' '].includes(key)){e.preventDefault();if(key==='arrowleft'||key==='a')shift(-1);else if(key==='arrowright'||key==='d')shift(1);else deliver();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('blur',()=>{if(screen==='playing')pause();});
window.addEventListener('pagehide',()=>{pause();audio.stop();});
window.addEventListener('orientationchange',clearInputs);
window.addEventListener('pointercancel',clearInputs);
try{
  $('play').disabled=true;cityLoading(settings.level,.06,'Loading regional character assets…');
  const playLabel=$('play').innerHTML;$('play').textContent='LOADING CHARACTERS…';
  const probe=document.createElement('canvas');
  const gl=probe.getContext('webgl2',{failIfMajorPerformanceCaveat:false});
  if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();try{const loadHeroPaint=async()=>{
      try{
       const loader=new T.TextureLoader(),[base,finish]=await Promise.all([loader.loadAsync(heroAlbedoURL),loader.loadAsync(heroFinishURL)]);
       base.colorSpace=T.SRGBColorSpace;finish.colorSpace=T.NoColorSpace;
       for(const tex of [base,finish]){tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true;}
       setHeroPaintTextures(base,finish);
      }catch(e){console.warn('Courier unique texture not available; retaining vertex paint',e);}
     };
     const [cast]=await Promise.all([SkinnedCast.load(urlsForLevel(settings.level),cleanMaterial,{...artV11,...heroV13,...animalsV13,...artV15,...regionalV16,camel:camelV16},(n,total)=>cityLoading(settings.level,.07+.74*n/total,'Loading cast '+n+' / '+total)),loadHeroPaint()]);cityLoading(settings.level,.85,'Building the streets and lighting…');await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));view=new StudioScene($('world'),settings,{cast});view.mode='WebGL 3D';}catch(err){console.warn('Full 3D unavailable, using compatibility rendering',err);view=new CompatScene($('world'),settings);}}else{view=new CompatScene($('world'),settings);}
  if(view.mode==='compatibility'){$('home').querySelector('.home-bottom span:last-child').textContent='v0.16 • 2D COMPATIBILITY';$('world').setAttribute('aria-label','Illustrated compatibility riding scene');$('compat-notice').hidden=false;}else{$('world').setAttribute('aria-label','Three-dimensional '+(settings.level==='pink'?'Pink City':'Dilli Bazaar')+' riding scene');$('compat-notice').hidden=true;}
  $('play').innerHTML=playLabel;$('play').disabled=false;
  $('world').addEventListener('game-context-lost',()=>{if(run)run.pause();audio.stop();$('error-message').textContent='Graphics context was lost. Reload to start a new shift.';show('error');});
  cityLoading(settings.level,1,'Ready to ride');applySettings();show('home');hideCityLoader();
}catch(e){hideCityLoader();console.error(e);$('error-message').textContent='The 3D character assets or WebGL 2 could not start. Try reopening the complete offline build in a recent browser.';show('error');}
function loop(t){
  const rawDt=Math.max(0,(t-lastTime)/1000),dt=Math.min(.25,rawDt);lastTime=t;
  if(view){
    const active=screen==='playing'&&run;
    if(active){
      accumulator+=dt;
      // Fixed 60 Hz simulation independent of render rate; avoid giant catchup after tab suspension.
      while(accumulator>=STEP_SECONDS&&run.state==='playing'){
        if(run.applySteering(pendingLeft,pendingRight))audio.tone('lane');
        pendingLeft=false;pendingRight=false;
        if(pendingDeliver){const id=pendingDeliver;pendingDeliver=null;run.tapRecipient(id);}
        run.step(STEP_SECONDS);
        accumulator-=STEP_SECONDS;
      }
      handleEvents();renderHUD();if(resultPending&&performance.now()>=resultClock){const r=resultPending;resultPending=null;finish(r);}
    }
    const animate=screen==='home'||screen==='playing'||screen==='results';
    if(animate||view.needsDraw){view.update(run,animate?dt:0,Boolean(active));view.needsDraw=false;}
    if(active)view.measure(rawDt);renderRecipient();
  }
  requestAnimationFrame(loop);
}
if(view)requestAnimationFrame(loop);
// Read-only diagnostic surface for runtime verification. No game mutation hooks.
Object.defineProperty(window,'__KHABARWALA__',{value:Object.freeze({
  snapshot:()=>run?{screen,state:run.state,distance:run.distance,lane:run.lane,x:run.x,remaining:run.remaining,score:(run.totalPoints??run.points+run.nearMissPoints),completed:[...run.completed],next:run.nextStop,opportunity:run.opportunity,crash:run.crash,pendingDelivery:run.pendingDelivery,target:view?.recipientTarget?.(run),hardHits:run.hardHits,pips:run.pips,profile:{...profile},difficulty:run.difficulty,lateralVelocity:run.lateralVelocity,lean:run.lean,brake:run.brake,performance:view?.performance}: {screen,profile:{...profile},performance:view?.performance},
  build:'0.15.0',
  visual:()=>({level:settings.level,lighting:settings.lighting,heroPaint:heroPaintReady(),renderMode:view?.mode,quality:settings.quality}),
  renderer:()=>view?.mode,
  cast:()=>view?.cast?{roles:[...view.cast.entries.keys()],rigged:Boolean(view.player.skin),animations:([...view.cast.entries.values()]).reduce((n,e)=>n+e.clips.size,0)}:null
})});
