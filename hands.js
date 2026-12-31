const guide=byId('guide'),lens=byId('lens'),pip=byId('pip'),bones=byId('bones'),overlayPen=bones.getContext('2d');
const gestureLabels={idle:'请把手放入画面',open:'手掌已就位',point:'食指引航',pinch:'指尖连射',fist:'握拳蓄力',heart:'双手比心',vee:'胜利手势',zoom:'双掌变焦'};
let handState=null,session=null,calibrating=0,bannerTimer;
const dialogOpen=()=>document.querySelector('dialog[open]')!=null;
function notifyHand(text,duration=2200){
 const b=byId('banner');b.textContent=text;b.hidden=false;clearTimeout(bannerTimer);
 bannerTimer=setTimeout(()=>b.hidden=true,duration);
}
const interpreter=new HandInterpreter((name,pos)=>{
 if(dialogOpen()||calibrating||document.hidden||!session||!active)return;
 if(airPen){
  if(name==='lift'&&airPen.last)endAir(true);
  return;
 }
 if(name!=='lift')demo=null;
 perform(name,pos);
});
function readPose(hands,stamp){
 const aspect=lens.videoWidth/lens.videoHeight;
 if(!byId('feed').hidden)drawHands(hands,aspect);
 if(dialogOpen()||!active){interpreter.reset();handState=null;byId('charge').style.transform='scaleX(0)';byId('readout').textContent='已暂停';return}
 handState=interpreter.step(hands,aspect,stamp);
 if(handState.aim){
  // Use the full height of the user's reach even when the bottom of the screen is water.
  handState.stick=handState.pos;
  const horizon=1-viewAt(timeline).sea;
  handState.pos={x:.027+.946*handState.pos.x,y:.064+(horizon-.098)*handState.pos.y};
 }
 const {mode,zoom,charge}=handState;
 if(calibrating){
  const index=hands.map(p=>describeHand(p,aspect)).find(p=>p?.index);
  if(stamp>=calibrating&&index){
   interpreter.center={...index.point};interpreter.reset();calibrating=0;
   notifyHand('已将食指位置设为画面中心');
  }else if(stamp>calibrating+3000){calibrating=0;notifyHand('没看到单独伸出的食指，保留原设置')}
  handState=null;
 }
 let label=gestureLabels[mode];
 if(calibrating)label='伸出食指并保持';
 else if(handState){
  if(mode==='point')label=ticks<flight.until?'穿越隧道':charge>0?'居中进隧道':'食指飞行';
  if(mode==='fist')label=handState.spent?'黑洞已触发':handState.focus>.66?'保持进入黑洞':charge>=1?'张手引爆':'握拳蓄力';
  if(mode==='zoom')label=handState.spent?'已引爆':handState.primed?'合拢双掌':charge>0?'保持至终幕':'变焦 '+zoom.toFixed(2)+'×';
  if(!handState.seen&&mode==='idle')label=session?.enhanced?'已提亮 · 请伸手':'请把手放入画面';
 }
 if(byId('readout').textContent!==label)byId('readout').textContent=label;
 byId('charge').style.transform='scaleX('+charge+')';
}
function drawHands(hands,aspect){
 const g=overlayPen,w=bones.width,h=bones.height;
 byId('feed').style.aspectRatio=String(aspect);
 g.clearRect(0,0,w,h);g.lineWidth=2.7;g.lineCap='round';
 for(const hand of hands){
  g.strokeStyle='#86fff5cd';g.beginPath();
  for(const finger of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
   const p=hand[finger[0]];g.moveTo(p.x*w,p.y*h);
   for(let j=1;j<finger.length;j++){const q=hand[finger[j]];g.lineTo(q.x*w,q.y*h)}
  }
  g.stroke();
  hand.forEach((p,i)=>{
   g.fillStyle=i%4===0?'#ffe0a8':'#fff';
   g.beginPath();g.arc(p.x*w,p.y*h,i%4===0?5.1:3.1,0,TAU);g.fill();
  });
 }
}
function stateUI(){
 const on=!!session;
 byId('gesture').setAttribute('aria-pressed',String(on));
 byId('power').textContent=on?'关闭摄像头':'开启摄像头';
 byId('power').classList.toggle('quiet',on);
 byId('calibrate').hidden=byId('air').hidden=!session?.ready;
 pip.hidden=!on;
 if(!on)byId('readout').textContent='等待授权';
 byId('charge').style.transform='scaleX(0)';
}
function stopCamera(message=''){
 const s=session;session=null;
 if(airPen)endAir(false);
 if(s){
  clearTimeout(s.timer);s.worker?.terminate();
  if(s.workerURL)URL.revokeObjectURL(s.workerURL);
  if(s.vfc!=null)lens.cancelVideoFrameCallback(s.vfc);
  if(s.raf!=null)cancelAnimationFrame(s.raf);
  s.stream?.getTracks().forEach(t=>t.stop());
  lens.pause();lens.srcObject=null;
 }
 overlayPen.clearRect(0,0,bones.width,bones.height);
 handState=null;calibrating=0;interpreter.reset();trail=[];stateUI();
 if(message)notifyHand(message,4900);
}
function streamLoop(s){
 // Keep the latest frame available without queuing any bitmaps behind inference.
 const videoFrames=typeof lens.requestVideoFrameCallback==='function';
 function watch(stamp,info){
  if(session!==s)return;
  const time=videoFrames?info.mediaTime:lens.currentTime;
  if(time!==s.time&&lens.readyState>=2){s.time=time;s.dirty=true;submit()}
  if(videoFrames)s.vfc=lens.requestVideoFrameCallback(watch);
  else s.raf=requestAnimationFrame(watch);
 }
 async function submit(){
  if(session!==s||s.busy||!s.dirty)return;
  const now=performance.now();
  if(now-s.at<40)return;
  s.dirty=false;s.busy=true;s.at=now;
  try{
   const b=await createImageBitmap(lens);
   if(session!==s){b.close();return}
   s.worker.postMessage({frame:b,at:now},[b]);
  }catch{if(s===session)stopCamera('摄像头画面中断，可从手势面板重试。')}
 }
 s.submit=submit;
 if(videoFrames)s.vfc=lens.requestVideoFrameCallback(watch);
 else s.raf=requestAnimationFrame(watch);
}
function warnCamera(reason){
 stopCamera();
 byId('camNote').textContent=reason+' 也可以点下方动作直接试放。';
 if(!document.hidden&&!dialogOpen())openGuide(false);
}
async function startCamera(){
 if(session)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){
  warnCamera('此窗口无法调用摄像头。请用新版 Chrome 或 Edge 打开本地文件，或使用 HTTPS。');return;
 }
 const s=session={at:-1000,time:-1};stateUI();
 s.timer=setTimeout(()=>{if(s===session)warnCamera('未及时获得摄像头权限，请检查浏览器设置。')},32000);
 try{
  const media=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user',frameRate:{ideal:30,max:30}},audio:false});
  if(session!==s){media.getTracks().forEach(t=>t.stop());return}
  s.stream=media;
  media.getVideoTracks()[0].onended=()=>{if(s===session)stopCamera('摄像头已断开')};
  lens.srcObject=media;byId('readout').textContent='加载本地模型';
  await lens.play();if(session!==s)return;
  if(!window.Worker||!window.DecompressionStream||!window.createImageBitmap)throw new Error('unsupported');
  s.workerURL=URL.createObjectURL(new Blob([byId('worker').textContent],{type:'text/javascript'}));
  s.worker=new Worker(s.workerURL);
  s.worker.onerror=()=>{if(session===s)warnCamera('浏览器无法启动离线手势识别，请用新版 Chrome 或 Edge。')};
  s.worker.onmessage=({data})=>{
   if(session!==s)return;
   if(data.error){warnCamera('本地手势识别暂不可用，请关闭其他占用摄像头的应用后重试。');return}
   if(data.ready){
    clearTimeout(s.timer);s.ready=true;s.last=performance.now();stateUI();streamLoop(s);
    if(!active&&!dialogOpen())playing(true);
    const check=()=>{
     if(s!==session)return;
     if(performance.now()-s.last>6500){warnCamera('摄像头没有返回新画面，请重试。');return}
     s.timer=setTimeout(check,2000);
    };
    check();return;
   }
   s.busy=false;s.last=performance.now();
   s.enhanced=data.enhanced;s.submit();readPose(data.hands,data.at);
  };
  s.worker.postMessage({pack:JSON.parse(byId('mp').textContent)});
 }catch(err){
  if(session!==s)return;
  const message={NotAllowedError:'摄像头权限未开启，可在浏览器的权限设置中允许后重试。',NotFoundError:'未找到摄像头。',NotReadableError:'摄像头正忙，请关闭其他正在使用它的应用。'};
  warnCamera(message[err.name]||'无法启动本地识别，请用新版 Chrome 或 Edge 重试。');
 }
}
function openGuide(reset=true){
 if(take){notifyHand("正在录制，可按 G 开关摄像头");return}
 if(airPen)endAir(false);
 if(reset)byId('camNote').textContent=session?'识别已开启。回到演出后可继续用手势控制。':'点动作即可试放。摄像头画面仅在本机处理。';
 interpreter.reset();handState=null;calibrating=0;stateUI();guide.showModal();visible();syncSound();
}
function previewFeed(){
 const feed=byId('feed');feed.hidden=!feed.hidden;
 byId('fold').setAttribute('aria-label',feed.hidden?'显示镜头画面':'收起镜头画面');
 byId('fold').textContent=feed.hidden?'＋':'－';
}
function connectHands(){
 byId('gesture').onclick=()=>openGuide();
 byId('closeGuide').onclick=()=>guide.close();
 byId('handSettings').onclick=()=>openGuide();
 byId('stop').onclick=()=>stopCamera('已关闭摄像头');
 byId('fold').onclick=previewFeed;
 byId('power').onclick=()=>{
  guide.close();
  if(session)stopCamera('已关闭摄像头');else startCamera();
 };
 guide.onclose=resume;
 for(const b of document.querySelectorAll('[data-demo]'))b.onclick=()=>{
  guide.close();manualAim=null;demo=null;
  perform(b.dataset.demo,null,true);
  document.body.classList.add('hide');clearTimeout(timer);
 };
 for(const name of ['sensitivity','smoothing']){
  const input=byId(name);
  input.oninput=()=>{
   interpreter[name]=input.value/100;
   input.style.setProperty('--pc',input.value+'%');
   input.nextElementSibling.value=input.value;
  };
  input.oninput();
 }
 byId('calibrate').onclick=()=>{
  guide.close();calibrating=performance.now()+1800;
  if(!active)playing(true);
  notifyHand('将食指停在舒适的位置，保持 2 秒',2300);
 };
 byId('restoreHand').onclick=()=>{
  interpreter.center={x:.5,y:.50};interpreter.reset();
  for(const name of ['sensitivity','smoothing']){
   const input=byId(name);input.value=input.defaultValue;input.oninput();
  }
  byId('camNote').textContent='已恢复默认灵敏度、稳定度与画面中心。';
 };
 window.addEventListener('pagehide',()=>stopCamera());
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)stopCamera('页面已切到后台，摄像头已关闭')});
}
