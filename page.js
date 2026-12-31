const ready=setup();
const btn=byId('play'),seek=byId('seek'),about=byId('about'),full=byId('full');
const sections=[0,5.46,11.41],picks=[...document.querySelectorAll('[data-scene]')];
let active=true,empty=false,prev=0,need=true,timeline=0,timer=0,ticks=0,held=false,last=-2,seq=8192;
const words=byId('words'),lines=[1,2,3].map(i=>byId('line'+i)),cap=byId('caption');
let copy=lines.map(i=>i.value),captions=false;
function editWords(){
 if(airPen)endAir(false);
 byId('recSong').checked=!!soundLayers[1].on;byId('recFx').checked=!!soundLayers[0].on;
 lines.forEach((item,i)=>item.value=copy[i]);words.showModal();visible();syncSound()
}
function drawWords(){
 const i=which(),line=copy[i];
 cap.hidden=!captions||!line||empty;
 if(cap.hidden)return;
 if(cap.textContent!==line)cap.textContent=line;
 const alpha=ease((timeline-sections[i]-.30)/.81)*ease(((sections[i+1]??cycle)-timeline-.12)/.6);
 cap.style.opacity=String(alpha);
 cap.style.transform='translateY('+((1-alpha)*9)+'px)';
}
function setWords(on){
 captions=on;
 document.body.classList.toggle('show-words',on);
 byId('wish').setAttribute('aria-pressed',String(on));
 copy=lines.map(el=>el.value.trim());
 words.close();drawWords();need=true;
 if(on)go(0);
}
let ctx=null;
const soundLayers=[{id:'sfx',data:'fxData'},{id:'music',data:'musicData'}];
// Re-use a short stereo report from the approved soundscape for manual bursts.
const echoes=new Set();
let lastReport=-2;
function report(x,delay){
 const fx=soundLayers[0];
 if(!fx.on||!fx.buffer||!ctx||document.hidden||ctx.currentTime-lastReport<.125)return;
 lastReport=ctx.currentTime;
 const at=lastReport+delay+.06;
 const source=ctx.createBufferSource(),gain=ctx.createGain(),position=ctx.createStereoPanner();
 source.buffer=fx.buffer;source.playbackRate.value=1.08+.17*sin(seq);
 position.pan.value=clip((x-.5)*1.5,-.8,.8);
 gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(empty?.63:.36,at+.025);
 gain.gain.exponentialRampToValueAtTime(.001,at+.87);
 source.connect(gain).connect(position).connect(ctx.destination);if(take?.bus)position.connect(take.bus);
 source.start(at,1.265,1.09);echoes.add(source);source.onended=()=>echoes.delete(source);
}
function silence(track){
 if(track.id==='sfx'&&(!track.on||!active||dialogOpen()||document.hidden)){
  stopVoices();for(const source of echoes)source.stop();
 }
 if(track.source){
  track.source.stop();track.source.disconnect();track.source=null;
 }
}
function syncSound(one){
 if(!ctx)return;
 for(const track of one?[one]:soundLayers){
  silence(track);
  if(!track.on||!track.buffer||!active||dialogOpen()||document.hidden||(empty&&track.id==='sfx'))continue;
  const src=ctx.createBufferSource();src.buffer=track.buffer;src.loop=true;
  src.loopEnd=Math.min(cycle,track.buffer.duration);
  const mixNode=ctx.createGain();src.connect(mixNode);mixNode.connect(ctx.destination);track.mix=mixNode;
  if(take?.bus)mixNode.connect(take.bus);
  track.source=src;track.anchor=ctx.currentTime-ticks;
  src.start(0,timeline%src.loopEnd);
 }
}
async function toggleSound(track){
 track.on=!track.on;
 const el=byId(track.id);
 el.setAttribute('aria-pressed',String(track.on));visible();
 if(!track.on){silence(track);return}
 try{
  if(!ctx)ctx=new AudioContext();
  if(ctx.state==='suspended')await ctx.resume();
  if(!track.buffer){
   const encoded=byId(track.data).textContent.trim();
   track.buffer=await audioBuffer(encoded);
  }
  if(!active&&!dialogOpen())playing(true);else syncSound(track);
 }catch{
  track.on=false;
  el.setAttribute('aria-pressed','false');
  byId('hint').textContent='当前浏览器无法解码音频，可继续观看画面。';
 }
}
function attachStudio(){
 connectHands();
 byId('stars').onclick=()=>{
  starLevel=1-starLevel;byId('stars').setAttribute('aria-pressed',String(!!starLevel));need=true;visible();
 };
 connectStudio();
 const field=byId('prompt');
 for(const b of document.querySelectorAll('#samples button'))b.onclick=()=>{
  field.value=b.textContent;setOpening();field.focus();
 };
 byId('erase').onclick=()=>{byId('autoArt').checked=false;setOpening();clearEffects();words.close();need=true};

 byId('wish').onclick=editWords;
 byId('wordForm').onsubmit=e=>{e.preventDefault();
  if(!byId('artPage').hidden){
   const query=field.value.trim()||field.placeholder;
   words.close();createShow(query);clearTimeout(timer);document.body.classList.add('hide');
  }else if(!byId('linesPage').hidden)setWords(true)};
 byId('offText').onclick=()=>setWords(false);
 byId('closeText').onclick=()=>words.close();
 words.onclose=resume;
 for(const l of soundLayers)byId(l.id).onclick=()=>toggleSound(l);
}

const which=()=>empty?-1:timeline<sections[1]?0:timeline<sections[2]?1:2;
function controls(){
 const i=which();
 if(i!==last){
  for(const b of picks)b.setAttribute('aria-pressed',String(+b.dataset.scene===i));
  byId('hint').textContent=empty?'正在单独查看海湾　 ·　 拖动绘出星轨':(matchMedia('(pointer:coarse)').matches?'触屏放烟花　 ·　 轻触画面唤回控制栏':'点按放烟花　 ·　 拖动画星轨　 ·　 移动鼠标唤回控制栏');
  last=i;
 }
 drawWords();seek.value=timeline;
 seek.style.setProperty('--pc',100*timeline/cycle+'%');
 byId('now').textContent='00:'+String(Math.floor(timeline)).padStart(2,'0');
}
function resume(){
  prev=0;need=true;
  if(!document.body.classList.contains('hide'))visible();
  syncSound();
}
function visible(){
 document.body.classList.remove('hide');
 clearTimeout(timer);
 if(active&&!dialogOpen()&&!held)timer=setTimeout(()=>document.body.classList.add('hide'),3050);
}
function playing(v){
 active=v;prev=0;need=true;
 if(!v){if(airPen)endAir(false);interpreter.reset();handState=null}
 btn.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(v?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 4v16l14-8z')+'"/></svg>';
 btn.setAttribute('aria-label',v?'暂停':'播放');
 visible();controls();syncSound();
}
function go(index){
 clearEffects();empty=index===-1;
 if(index===0)spanPassed=false;
 timeline=index<0?0:sections[index];
 ticks=timeline;playing(true);if(index===0&&opening)createShow(opening);
}
function resize(){
 const f=Math.min(2,devicePixelRatio||1,2100/Math.max(innerWidth,innerHeight),Math.sqrt(2260000/(innerWidth*innerHeight)));
 sizeTo(Math.max(2,Math.round(innerWidth*f)),Math.max(2,Math.round(innerHeight*f)));need=true;
}
function walk(stamp){
 if(document.hidden||dialogOpen()){prev=0;requestAnimationFrame(walk);return}
 const dt=prev?clip((stamp-prev)/1000,0,.12):0;prev=stamp;
 if(active){
  const playingSound=soundLayers.find(l=>l.source);
  if(playingSound&&ctx.state==='running')ticks=ctx.currentTime-playingSound.anchor;
  else ticks+=dt;
  const newTime=ticks%cycle;
  if(newTime<timeline-.5&&opening&&!empty&&!take)createShow(opening);
  timeline=newTime;
  updateAudioFocus();
  steer(dt,session&&stamp-session.last<245?handState:null);
  touches=touches.filter(e=>ticks-e.t<3.45);need=true;
 }
 if(need){
  paint(timeline,ticks,empty);
  controls();drawAlbum(timeline);if(take)captureFrame();need=false;
 }
 requestAnimationFrame(walk);
}
function tap(ev){
 visible();
 const i=which();
 const color=i===1?gold:i===2?pearl:[pink,celadon,pearl,honey,red][seq%5];
 shoot(ev.clientX/innerWidth,ev.clientY/innerHeight,i===1?.195:.171,color,['','willow','crown'][i]||'');
 if(!active)playing(true);
}
async function toggleFull(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{byId('hint').textContent='当前窗口不支持全屏，可以在浏览器中打开试放页。'}
}
function listen(){
 attachStudio();
 byId('trial').onclick=()=>{
  manualAim=null;perform('point');
  clearTimeout(timer);document.body.classList.add('hide');
  if(!take)notifyHand('按住画面拖动接管方向，松开退出',1800);
 };
 byId('mark').innerHTML=Array.from({length:14},(_,i)=>'<path transform="rotate('+i*360/14+')" d="M0 5v'+(i%2?'4':'7m0 3v.1')+'"/>').join('');
 btn.onclick=()=>playing(!active);byId('reset').onclick=()=>go(0);
 for(const b of picks)b.onclick=()=>go(+b.dataset.scene);
 if(!document.fullscreenEnabled)full.hidden=true;
 full.onclick=toggleFull;
 document.addEventListener('fullscreenchange',()=>{full.setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏');visible()});
 byId('info').onclick=()=>{about.showModal();visible();syncSound()};
 about.onclose=resume;
 seek.oninput=()=>{clearEffects();timeline=ticks=+seek.value;playing(false)};
 let start=null;
 screenCanvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  const hidden=document.body.classList.contains('hide');visible();
  if(demo?.name==='point'||ticks<flight.until){
   demo=null;
   start={id:e.pointerId,pilot:true};screenCanvas.setPointerCapture(e.pointerId);
   manualAim={x:e.clientX/innerWidth,y:e.clientY/innerHeight};
   byId('banner').hidden=true;return;
  }
  if(hidden&&e.pointerType==='touch'&&!take)return;
  screenCanvas.setPointerCapture(e.pointerId);
  start={id:e.pointerId,x:e.clientX,y:e.clientY,drawing:false};
 });
 screenCanvas.addEventListener('pointermove',e=>{
  if(!start||start.id!==e.pointerId)return;
  if(start.pilot){manualAim={x:e.clientX/innerWidth,y:e.clientY/innerHeight};return}
  if(!start.drawing&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>7){
   if(!active)playing(true);
   start.drawing=true;trail=[];addInk({x:start.x/innerWidth,y:start.y/innerHeight});
  }
  if(start.drawing)addInk({x:e.clientX/innerWidth,y:e.clientY/innerHeight});
 });
 screenCanvas.addEventListener('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return;
  if(start.pilot){manualAim=null;flight.until=0;trail=[]}
  else if(start.drawing){endInk();need=true}else tap(e);
  start=null;
 });
 screenCanvas.addEventListener('pointercancel',()=>{start=null;manualAim=null});
 document.addEventListener('pointermove',()=>{if(!manualAim)visible()},{passive:true});
 document.addEventListener('pointerdown',()=>{held=true;if(manualAim){clearTimeout(timer);document.body.classList.add('hide')}else visible()});
 for(const name of ['pointerup','pointercancel'])document.addEventListener(name,()=>{held=false;visible()});
 document.addEventListener('keydown',ev=>{
  if(dialogOpen()||ev.metaKey||ev.ctrlKey||ev.altKey)return;
  const k=ev.key.toLowerCase(),hidden=document.body.classList.contains('hide');visible();
  if(take&&/^( |[0-3cmsh])$/.test(k))return;
  if(k===' '&&ev.target.closest('button')&&ev.target.matches(':focus-visible')&&!document.body.classList.contains('hide'))return;
  if(k===' '){ev.preventDefault();if(!ev.repeat)playing(!active)}
  if(k==='f')toggleFull();
  if(!ev.repeat){
   if(k==='g')session?stopCamera('已关闭摄像头'):startCamera();
   if(k==='p'&&session)previewFeed();
   if(k==='t')byId('stars').click();
   if(k==='c')editWords();
   if(k==='i')byId('trial').click();
   if(k==='escape'){demo=null;flight.until=0;manualAim=null}
   const action=({j:'salvo',k:'pinch',l:'heart',y:'year',u:'tunnel',r:'meteor',b:'hole',n:'zoom',o:'finale'})[k];
   if(action){demo=null;perform(action,null,true);if(!take){clearTimeout(timer);document.body.classList.add('hide')}}
  }
  if(k==='m'&&!ev.repeat)toggleSound(soundLayers[1]);
  if(k==='s'&&!ev.repeat)toggleSound(soundLayers[0]);
  if(k==='h'){document.body.classList.toggle('hide',!hidden);clearTimeout(timer)}
  if(/^[0-3]$/.test(k))go(+k-1);
 });
 window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{prev=0;need=true;syncSound()});
 screenCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();byId('wait').textContent='显卡上下文已释放，正在恢复…';byId('wait').hidden=false});
 screenCanvas.addEventListener('webglcontextrestored',()=>location.reload());
}
if(location.hash!=='#check')ready.then(()=>{
 resize();listen();byId('wait').hidden=true;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){ticks=timeline=3.57;playing(false)}
 else playing(true);
 requestAnimationFrame(walk);
}).catch(e=>{byId('wait').textContent=e.message||'请使用开启硬件加速并支持 WebGL 2 的浏览器。'});
