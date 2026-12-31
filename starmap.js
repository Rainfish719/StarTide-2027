const pad=byId('pad'),ink=pad.getContext('2d',{willReadFrequently:true});
const inks=[gold,pink,celadon,azure,lilac,ice];
let inkId=0,pen=null,airPen=null;
function drawLine(x,y,prev){
 ink.lineCap='round';ink.strokeStyle='#ffeac3';ink.lineWidth=6;
 ink.beginPath();ink.moveTo(prev?.x??x-.1,prev?.y??y);ink.lineTo(x,y);ink.stroke();
 return {x,y};
}
function padStars(){
 const w=pad.width,h=pad.height,data=ink.getImageData(0,0,w,h).data;
 const points=[];let left=w,right=0,top=h,bottom=0;
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
  if(data[(y*w+x)*4+3]<55)continue;
  points.push([x,y]);left=Math.min(x,left);right=Math.max(x,right);
  top=Math.min(y,top);bottom=Math.max(y,bottom);
 }
 if(points.length<6)return null;
 const width=Math.max(right-left,40),height=Math.max(bottom-top,40),rand=randomSource(538);
 const pts=[],count=Math.min(3400,Math.max(800,points.length));
 for(let i=0;i<count;i++){
  const [x,y]=points[Math.floor(i*points.length/count)];
  pts.push([(x-(left+right)/2+rand()*3-1.5)/width,(y-(top+bottom)/2+rand()*3-1.5)/width]);
 }
 return {pts,aspect:height/width};
}
function shineMap(openingShot=false){
 if(!padStars()){byId('mapNote').textContent='先在画布上画几笔，或导入一张剪影。';return}
 if(openingShot){
  byId('prompt').value='我的星图';byId('autoArt').checked=true;setOpening();
 }
 if(words.open)words.close();
 if(openingShot)go(0);else createShow('我的星图');
 clearTimeout(timer);document.body.classList.add('hide');
}
function importOutline(img){
 const w=pad.width,h=pad.height,s=Math.min((w-16)/img.naturalWidth,(h-16)/img.naturalHeight);
 const a=Math.round(img.naturalWidth*s),b=Math.round(img.naturalHeight*s),u=(w-a)>>1,v=(h-b)>>1;
 const surface=document.createElement('canvas');surface.width=w;surface.height=h;
 const g=surface.getContext('2d');g.drawImage(img,u,v,a,b);
 const pix=g.getImageData(0,0,w,h).data,out=g.createImageData(w,h);
 const light=i=>(.25*pix[i]+.65*pix[i+1]+.1*pix[i+2])*pix[i+3]/255;
 const contrast=(i,j)=>Math.max(Math.abs(pix[i+3]-pix[j+3]),Math.abs(light(i)-light(j)));
 let count=0;
 for(let y=v+1;y<v+b-1;y++)for(let x=u+1;x<u+a-1;x++){
  const i=(y*w+x)*4;
  if(Math.max(contrast(i-4,i+4),contrast(i-w*4,i+w*4))<55)continue;
  out.data[i]=255;out.data[i+1]=225;out.data[i+2]=170;out.data[i+3]=255;count++;
 }
 if(count<22)throw Error();
 ink.putImageData(out,0,0);
}
function colorInk(i){
 inkId=i;
 for(const b of document.querySelectorAll('[data-ink]'))b.setAttribute('aria-pressed',String(+b.dataset.ink===i));
}
function endAir(commit){
 const p=airPen;airPen=null;trail=[];
 if(!p)return;
 if(commit&&p.len>.11&&padStars()){shineMap();notifyHand('星图已点亮，可在「创作」中再次查看')}
 else{ink.putImageData(p.prior,0,0);notifyHand('已保留原来的星图')}
}
function airStroke(state){
 if(!airPen)return;
 const p=airPen;
 if(state?.aim){
  const k=Math.min(pad.width/ratio,pad.height/.85)*.96;
  const x=(state.pos.x-.5)*k*ratio+pad.width/2,y=(state.pos.y-.41)*k+pad.height/2;
  const point={x,y:clip(y,3,pad.height-3)};
  if(p.last)p.len+=distance(point,p.last)/pad.width;
  else ink.clearRect(0,0,pad.width,pad.height);
  p.last=drawLine(point.x,point.y,p.last);
 }
 if(ticks-p.t>8)endAir(true);
}
function connectMap(){
 function draw(e){
  const rect=pad.getBoundingClientRect();
  pen=drawLine((e.clientX-rect.left)/rect.width*pad.width,(e.clientY-rect.top)/rect.height*pad.height,pen);
  byId('mapNote').textContent='选一种颜色，试放你的星图。';
 }
 pad.onpointerdown=e=>{if(!e.isPrimary)return;pad.setPointerCapture(e.pointerId);pen=null;draw(e)};
 pad.onpointermove=e=>{if(pen&&e.isPrimary)draw(e)};
 pad.onlostpointercapture=()=>{pen=null};
 for(const b of document.querySelectorAll('[data-ink]'))b.onclick=()=>colorInk(+b.dataset.ink);
 byId('clearPad').onclick=()=>{
  ink.clearRect(0,0,pad.width,pad.height);byId('mapNote').textContent='画布已清空。';
  if(opening==='我的星图'){byId('autoArt').checked=false;setOpening()}
 };
 byId('shineMap').onclick=()=>shineMap();
 byId('mapToStart').onclick=()=>shineMap(true);
 byId('fromImage').onclick=()=>byId('outline').click();
 byId('outline').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   importOutline(await localPicture(file));byId('mapNote').textContent='轮廓已导入，可以继续手绘补充。';
  }catch{byId('mapNote').textContent='没有找到清晰轮廓，请使用反差明显的剪影。'}
  e.target.value='';
 };
 byId('air').onclick=()=>{
  if(!session?.ready)return;
  words.close();if(!active)playing(true);
  airPen={prior:ink.getImageData(0,0,pad.width,pad.height),t:ticks,last:null,len:0};trail=[];
  notifyHand('伸出食指画一笔，收指点亮星图。限时 8 秒',3300);
 };
}