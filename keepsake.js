// The album and the capture canvas are separate from the webcam preview.
const memories=byId('memories'),paper=memories.getContext('2d');
let album=[],cue=[],featured=0,showAlbum=false,samplesUsed=false,userSong=null,opening='',take=null;
const exampleBank=()=>JSON.parse(byId('photoBank').textContent).map(s=>'data:image/jpeg;base64,'+s);
function drawAlbum(t){
 const enabled=showAlbum&&!empty&&album.length&&t>=cue[0]&&t<17.82;
 if(!enabled){memories.hidden=true;return}
 memories.hidden=false;
 if(memories.width!==W||memories.height!==H){memories.width=W;memories.height=H}
 const g=paper;g.clearRect(0,0,W,H);
 let j=0;while(j+1<cue.length&&cue[j+1]<=t)j++;
 const dt=t-cue[j],out=(cue[j+1]??17.82)-t;
 const forming=formations.reduce((m,f)=>Math.max(m,ease((ticks-f.t)/.41)*ease((3.22-ticks+f.t)/.65)),0);
 const alpha=ease(dt/.20)*ease(out/.14);
 if(!alpha)return;
 const img=album[j],ar=img.naturalWidth/img.naturalHeight;
 const h=Math.min(H*(portrait?.328:.398),W*(portrait?.62:.39)/ar),w=h*ar;
 const edge=Math.min(w,h)*.028,side=j%2===1?1:-1;
 const x=W*(.5+(portrait?.085:.211+(Math.min(ar,1.2)*.092)*forming)*side+.019*sin(t*.77));
 const y=H*((portrait?.4:.392)+.032*cos(t*.99)+.051*(1-alpha)+(portrait?.271:.091)*forming);
 g.save();g.translate(x,y);g.rotate(side*.047+.014*sin(t*1.22));
 const k=(.91+.09*alpha)*(1+.035*ease(dt))*(1-(portrait?.47:.34)*forming);g.scale(k,k);
 g.globalAlpha=alpha;
 g.shadowBlur=H*.042;g.shadowColor='rgba(0,4,12,.97)';g.shadowOffsetY=H*.022;
 g.fillStyle='#ffe7bb';g.fillRect(-w*.5-edge,-h*.5-edge,w+2*edge,h+2*edge);
 g.shadowBlur=0;g.shadowOffsetY=0;
 g.drawImage(img,-w*.5,-h*.5,w,h);
 g.globalCompositeOperation='lighter';
 for(let i=0;i<117;i++){
  const a=i*2.39996+t*.31,l=1+.17*sin(i*51+t);
  const ex=l*.72*w*cos(a),ey=l*.72*h*sin(a);
  if(Math.abs(ex)<w*.56&&Math.abs(ey)<h*.56)continue;
  g.globalAlpha=alpha*(.42+.36*cos(i*35+t*3.8));g.fillStyle=i%3?'#ffd492':'#ddf6ff';
  g.beginPath();g.arc(ex,ey,H*(.00124+.00067*sin(i*37)),0,TAU);g.fill();
 }
 g.restore();
}
function saveBlob(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),45000);
}
const readData=file=>new Promise((done,reject)=>{
 const fr=new FileReader();fr.onload=()=>done(fr.result);fr.onerror=reject;fr.readAsDataURL(file);
});
async function picture(data){
 if(!/^data:image\/(png|jpeg|webp);base64,/.test(data))throw Error('仅支持 JPG、PNG 或 WebP 图片');
 const img=new Image();img.src=data;await img.decode();return img;
}
async function localPicture(file){
 const original=await picture(await readData(file));
 const shrink=Math.min(1,1440/Math.max(original.naturalWidth,original.naturalHeight));
 if(shrink===1&&file.size<600000)return original;
 const tmp=document.createElement('canvas');tmp.width=Math.max(1,Math.round(original.naturalWidth*shrink));tmp.height=Math.max(1,Math.round(original.naturalHeight*shrink));
 const g=tmp.getContext('2d');g.fillStyle='#070c16';g.fillRect(0,0,tmp.width,tmp.height);
 g.drawImage(original,0,0,tmp.width,tmp.height);return picture(tmp.toDataURL('image/jpeg',.9));
}
function cueUI(index){
 featured=index;
 byId('photoIdx').textContent=String(index+1);byId('cutAt').value=cue[index]??0;
 [...byId('thumbnails').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(index===j)));
}
function albumUI(){
 const panel=byId('thumbnails');
 panel.hidden=byId('cutControls').hidden=!album.length;
 panel.replaceChildren();
 album.forEach((img,i)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','编辑第 '+(i+1)+' 张的时间');
  b.append(img);b.onclick=()=>cueUI(i);panel.append(b);
 });
 cueUI(0);
 byId('albumNote').textContent=album.length?'已选 '+album.length+' 张。点缩略图可调整出现时间。':'默认不显示相册。照片只在本机读取。';
}
function evenCues(){return album.map((_,i)=>Math.round((2.55+i*14.74/album.length)*100)/100)}
async function selectPhotos(files){
 const note=byId('albumNote');
 note.textContent='正在读取照片…';
 try{
  const images=[];
  if(files){
   for(const f of [...files].slice(0,14))images.push(await localPicture(f));
  }else images.push(...await Promise.all(exampleBank().map(picture)));
  samplesUsed=!files;album=images;cue=evenCues();showAlbum=true;albumUI();need=true;
 }catch{note.textContent='无法读取，请选择有效的 JPG、PNG 或 WebP 照片。'}
}
async function audioBuffer(data){
 if(!ctx)ctx=new AudioContext();
 if(ctx.state==='suspended')await ctx.resume();
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 return ctx.decodeAudioData(bytes.buffer);
}
async function setMusic(custom){
 const track=soundLayers[1];
 const buffer=await audioBuffer(custom?custom.data:byId('musicData').textContent.trim());
 silence(track);track.buffer=buffer;userSong=custom;
 byId('trackTitle').textContent=custom?custom.name:'第一束光';
 byId('music').title=byId('trackTitle').textContent+' · M';
 track.on=true;byId('music').setAttribute('aria-pressed','true');
}
function saveWork(){
 const data={format:'StarTide/1',starMap:padStars()?pad.toDataURL():null,inkId,lines:lines.map(input=>input.value),captions,stars:starLevel,
  prompt:byId('prompt').value,autoArt:byId('autoArt').checked,showAlbum,samplesUsed,cue,
  images:samplesUsed?[]:album.map(img=>img.src),song:userSong};
 saveBlob(new Blob([JSON.stringify(data)],{type:'application/json'}),'星潮-我的烟花.json');
 byId('workNote').textContent='已生成作品文件，使用「载入作品」即可继续编辑。';
}
async function loadWork(file){
 const note=byId('workNote');
 try{
  const d=JSON.parse(await file.text());
  if(d.format!=='StarTide/1'||!Array.isArray(d.lines)||d.lines.length!==3||d.lines.some(s=>typeof s!=='string')||typeof d.prompt!=='string')throw Error();
  const data=d.samplesUsed?exampleBank():d.images;
  if(!Array.isArray(data)||data.length>14||!Array.isArray(d.cue)||d.cue.length!==data.length||
    d.cue.some((x,i)=>!Number.isFinite(x)||x<0||x>17.7||(i&&x<d.cue[i-1]+.10)))throw Error();
  const images=await Promise.all(data.map(picture)),map=d.starMap?await picture(d.starMap):null;
  if(d.song&&(typeof d.song.name!=='string'||typeof d.song.data!=='string'))throw Error();
  if(d.song||userSong)await setMusic(d.song);
  ink.clearRect(0,0,pad.width,pad.height);
  if(map)ink.drawImage(map,0,0,pad.width,pad.height);
  byId('mapNote').textContent=map?'星图已载入，可以继续画。':'可以手绘或导入图案。';
  colorInk(Number.isInteger(d.inkId)&&inks[d.inkId]?d.inkId:0);
  album=images;cue=d.cue;showAlbum=!!d.showAlbum;samplesUsed=!!d.samplesUsed;albumUI();
  copy=d.lines.map(v=>v.slice(0,30));lines.forEach((el,i)=>el.value=copy[i]);
  captions=!!d.captions;document.body.classList.toggle('show-words',captions);byId('wish').setAttribute('aria-pressed',String(captions));
  starLevel=d.stars?1:0;byId('stars').setAttribute('aria-pressed',String(!!starLevel));
  byId('prompt').value=d.prompt.slice(0,90);byId('autoArt').checked=!!d.autoArt;setOpening();
  words.close();go(0);notifyHand('作品已载入');
 }catch{note.textContent='无法打开，请选择从星潮保存的完整 JSON 作品文件。'}
}
function setOpening(){
 opening=byId('autoArt').checked?(byId('prompt').value.trim()||byId('prompt').placeholder):'';
}
function finishTake(){
 const v=take;if(!v)return;
 take=null;
 if(v.recorder.state!=='inactive')v.recorder.stop();
 v.stream.getTracks().forEach(t=>t.stop());
 document.body.classList.remove('shooting');byId('recording').hidden=true;
 visible();syncSound();
}
function captureFrame(){
 if(!take)return;
 const {g,canvas}=take,w=canvas.width,h=canvas.height;
 g.drawImage(screenCanvas,0,0,w,h);
 if(!memories.hidden)g.drawImage(memories,0,0,w,h);
 if(!cap.hidden){
  g.save();g.textAlign='center';g.textBaseline='middle';g.globalAlpha=+cap.style.opacity;
  g.fillStyle='#ffefd5';g.font=Math.round(Math.min(w*.047,h*.038))+'px "Microsoft YaHei",sans-serif';
  g.shadowBlur=10;g.shadowColor='black';
  const sentence=cap.textContent,mid=Math.ceil(sentence.length/2);
  const rows=g.measureText(sentence).width>w*.87?[sentence.slice(0,mid),sentence.slice(mid)]:[sentence];
  rows.forEach((row,i)=>g.fillText(row,w*.5,h*(.875+(i-rows.length+1)*.055),w*.9));g.restore();
 }
 byId('elapsed').textContent='00:'+String(Math.min(18,Math.floor(ticks))).padStart(2,'0');
 if(ticks>=cycle-.024)finishTake();
}
async function recordShow(){
 const note=byId('workNote');
 if(!window.MediaRecorder||!screenCanvas.captureStream){note.textContent='此浏览器没有录制功能，请用新版 Chrome 或 Edge。';return}
 byId('record').disabled=true;
 let stream;
 try{
  const sound=[byId('recFx').checked,byId('recSong').checked];
  for(const [i,t] of soundLayers.entries()){
   if(!!t.on!==sound[i])await toggleSound(t);
   if(sound[i]&&!t.buffer)throw Error('audio');
  }
  const canvas=document.createElement('canvas');
  const length=Math.min(1920,Math.max(W,H)),k=length/Math.max(W,H);
  canvas.width=Math.max(2,2*Math.round(W*k/2));canvas.height=Math.max(2,2*Math.round(H*k/2));
  const g=canvas.getContext('2d',{alpha:false});stream=canvas.captureStream(30);
  let bus=null;
  if(sound.some(Boolean)){
   if(ctx.state==='suspended')await ctx.resume();
   bus=ctx.createMediaStreamDestination();
   stream.addTrack(bus.stream.getAudioTracks()[0]);
  }
  const formats=sound.some(Boolean)?['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm']:['video/mp4;codecs=avc1.42E028','video/webm;codecs=vp8','video/webm'];
  const mimeType=formats.find(f=>MediaRecorder.isTypeSupported(f));
  const recorder=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:10500000});
  const chunks=[];
  recorder.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
  recorder.onerror=()=>{finishTake();notifyHand('录制中断，请使用新版 Chrome 或 Edge。')};
  recorder.onstop=()=>{
   if(!chunks.length)return;
   const ext=recorder.mimeType.includes('mp4')?'mp4':'webm';
   saveBlob(new Blob(chunks,{type:recorder.mimeType}),'星潮-海湾烟火.'+ext);
   notifyHand('已生成录制文件，请查看浏览器下载列表');
  };
  recorder.start(500);
  take={canvas,g,stream,recorder,bus};
  words.close();document.body.classList.add('shooting');byId('recording').hidden=false;
  setOpening();go(0);
 }catch{
  if(stream)stream.getTracks().forEach(t=>t.stop());
  note.textContent='当前浏览器无法录制这一组合，请检查音频或关闭配乐后重试。';
 }finally{byId('record').disabled=false}
}
function connectStudio(){
 connectMap();
 const tabs=['art','map','lines','album','save'];
 for(const id of tabs){
  byId(id+'Tab').onclick=()=>{
   for(const other of tabs){
    byId(other+'Tab').setAttribute('aria-pressed',String(id===other));
    byId(other+'Page').hidden=id!==other;
   }
   if(id==='save'){
    byId('recSong').checked=!!soundLayers[1].on;byId('recFx').checked=!!soundLayers[0].on;
   }
  };
 }
 byId('autoArt').onchange=byId('prompt').oninput=setOpening;
 byId('samplesBtn').onclick=()=>selectPhotos();
 for(const [button,input,apply] of [
  ['pickPhotos','photosInput',files=>selectPhotos(files)],
  ['localSong','trackFile',async files=>{
    try{
     const f=files[0];
     await setMusic({data:(await readData(f)).split(',')[1],name:f.name.slice(0,95)});
     byId('albumNote').textContent='已启用本地配乐。短曲会循环，长曲取前 18 秒。';
    }catch{byId('albumNote').textContent='无法解码，请选择浏览器支持的音频文件。'}
  }],
  ['loadWork','workFile',files=>loadWork(files[0])]
 ]){
  const field=byId(input);
  byId(button).onclick=()=>field.click();
  field.onchange=async()=>{if(field.files.length)await apply(field.files);field.value=''};
 }
 byId('defaultSong').onclick=async()=>{
  try{await setMusic(null);byId('albumNote').textContent='已恢复《第一束光》。'}
  catch{byId('albumNote').textContent='无法解码内置配乐。'}
 };
 byId('cutReset').onclick=()=>{cue=evenCues();cueUI(featured)};
 byId('cutAt').onchange=e=>{
  const t=e.target.valueAsNumber,lower=featured?cue[featured-1]+.12:0,upper=featured===cue.length-1?17.70:cue[featured+1]-.12;
  cue[featured]=Number.isFinite(t)?Math.round(clip(t,lower,upper)*100)/100:cue[featured];
  e.target.value=cue[featured];
 };
 byId('noAlbum').onclick=()=>{showAlbum=false;words.close();need=true};
 byId('listenShow').onclick=()=>{showAlbum=album.length>0;words.close();go(0)};
 byId('storeWork').onclick=saveWork;byId('record').onclick=recordShow;byId('recording').onclick=finishTake;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&take)finishTake()});
}
