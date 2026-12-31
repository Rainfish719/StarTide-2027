// Project an upright screen coordinate into the tilted pyrotechnics pass.
function screenPlane(x,y,cam){
 const c=cos(cam.roll),s=sin(cam.roll),q=1+.85*Math.sqrt(s*s+.0008)*Math.max(ratio,1/ratio)+.022;
 const a=(x-.5)*ratio,b=.5-y;
 return [(c*a+s*b)/q,.5+(c*b-s*a)/q-cam.sea];
}
const lilac=[.56,.20,1],azure=[.12,.50,1];
let trail=[],formations=[],demo=null;
function clearEffects(){
 if(airPen)endAir(false);
 trail=[];touches=[];formations=[];demo=null;manualAim=null;
 restartFlight();powers=[];holds=[];backgroundDim=0;stopVoices();
 Object.assign(view,{x:0,y:0,zoom:1});
}
function shoot(x,y,size,color,kind='',delay=0,dur=.44){
 const cam=viewAt(timeline+delay+dur);
 const [u,v]=screenPlane(clip(x,.055,.945),clip(y,.10,.65),cam);
 const e=shell(ticks+delay+dur,0,0,size*scale,color,kind,seq++,0,dur);
 const shift=cam.pan*.32*(.56+.48/e.depth),z=cam.handZoom*(1.047+(.99-e.depth)*.109);
 e.x=(u-shift)/z;e.y=clip(v,.065,1-cam.sea-.05)/z;e.from=e.x*.70;
 if(delay<.75)report(x,dur+delay);
 touches.push(e);if(touches.length>26)touches.shift();
}
function addInk(pos){
 const prior=trail[trail.length-1];
 if(!prior||distance(prior,pos)>.003||ticks-prior.t>.058)trail.push({...pos,t:ticks});
 if(trail.length>130)trail.shift();
}
function endInk(){
 const path=trail.filter(p=>ticks-p.t<1.2);
 let len=0;
 for(let i=1;i<path.length;i++)len+=distance(path[i-1],path[i]);
 if(len<.126)return;
 for(let i=0;i<5;i++){
  const p=path[Math.round((path.length-1)*i/4)];
  shoot(p.x,p.y,.08+i*.009,[gold,celadon,ice,pink,pearl][i],'',i*.056,.24);
 }
 trail=[];
}
function textPoints(text){
 const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
 const chars=Array.from(text).slice(0,24),num=Math.ceil(chars.length/8),n=Math.ceil(chars.length/num);
 const rows=Array.from({length:num},(_,i)=>chars.slice(i*n,(i+1)*n).join(''));
 const font='bold 128px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",Arial,sans-serif';
 cx.font=font;cv.width=Math.ceil(Math.max(...rows.map(row=>cx.measureText(row).width)))+16;cv.height=num*152;
 cx.font=font;cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';
 rows.forEach((row,i)=>cx.fillText(row,cv.width*.5,80+i*152));
 const mask=cx.getImageData(0,0,cv.width,cv.height).data;
 const pts=[],step=Math.max(2.6,Math.sqrt(cv.width*cv.height/28900)),rand=randomSource(2027);
 for(let y=1;y<cv.height;y+=step){
  for(let x=1;x<cv.width;x+=step){
   const a=x+.82*step*rand(),b=y+.82*step*rand();
   if(mask[4*(Math.floor(b)*cv.width+Math.floor(a))+3]>96)pts.push([a/cv.width-.5,(b-cv.height*.5)/cv.width]);
  }
 }
 return {pts,aspect:cv.height/cv.width};
}
function figure(type){
 const pts=[],rand=randomSource(5003);
 const count=type==='heart'?1900:2400;
 for(let i=0;i<count;i++){
  const a=i/count*TAU,band=rand(),r=1-(band<.75?.027*rand():.13*rand());
  if(type==='heart'){
   pts.push([.5*r*sin(a)**3,-r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2.1)/32]);
  }else if(type==='butterfly'){
   const k=(Math.exp(cos(a))-2*cos(4*a)-sin(a/12)**5)*r/6;
   pts.push([sin(a)*k,-cos(a)*k+.07]);
  }else if(type==='star'){
   const point=i=>[(i%2?.226:.50)*sin(i*TAU/10),-(i%2?.226:.50)*cos(i*TAU/10)];
   const b=i/count*10|0,p=point(b),q=point(b+1),m=rand();
   pts.push([r*mix(p[0],q[0],m),r*mix(p[1],q[1],m)]);
  }else{
   const orbit=i%4<2;
   const x=cos(a)*(orbit?.46+.04*band:.293*r),y=sin(a)*(orbit?.082+.011*band:.293*r);
   if(!orbit||y>0||Math.abs(x)>.286)pts.push([x*.94+y*.34,y*.94-x*.34]);
  }
 }
 return {pts,aspect:type==='planet'?.63:1.03};
}
function form(type,color,words='',delay=0,pattern=null){
 const {pts,aspect}=pattern||(type==='text'?textPoints(words):figure(type));
 const rand=randomSource(seq++);
 const sparks=pts.map(([x,y])=>{
  const a=rand()*TAU,z=rand();
  return {x,y,dx:sin(a),dy:cos(a),z,phase:rand()*TAU,col:stone(color,ice,.36*rand()**2)};
 });
 if(!delay)report(.5,.21);
 const figureData={sparks,aspect,text:type==='text',t:ticks+delay};
 formations.push(figureData);
 return figureData;
}
function perform(action,pos,preview=false){
 if(!active)playing(true);
 if(action!=='lift')switchGesture(action);
 if(action==='lift'){
  const recent=trail.filter(p=>ticks-p.t<.91);
  if(recent.length>4&&distance(recent[0],recent.at(-1))>.114){
   const trace={name:'trace',t:ticks,delay:.042,life:1.6,x:.5,y:.35,shots:[]};
   for(let j=0;j<5;j++){
    const pt=recent[Math.round((recent.length-1)*j/4)];
    trace.shots.push({x:pt.x,y:pt.y,r:.061+j*.014,color:j%2?lagoon:pearl,lag:j*.089,count:64,mode:'twist',phase:j*.42});
   }
   powers.push(trace);report(trace.shots[2].x,.14);
  }
 }else if(action==='point'){
  if(!flight.weight)spanPassed=false;
  demo={name:action,t:ticks,duration:13.75};soundFlight();
 }else if(action==='tunnel'){
  enterTunnel();soundFlight();
 }else if(preview&&['zoom','salvo','hole','finale'].includes(action)){
  demo={name:action,t:ticks,duration:({zoom:1.65,salvo:.83,hole:1.69,finale:1.15})[action]};
 }else{
  startPower(action,pos);
 }
 need=true;
}
function createShow(raw){
 const utterance=raw.trim();
 if(!utterance)return;
 if(!active)playing(true);
 formations=[];
 if(utterance==='我的星图'){
  const map=padStars();
  if(map)form('map',inks[inkId],'',0,map);
  else notifyHand('请在「创作」的「星图」页先画下图案。');
  return;
 }
 const titles=[];
 const phrases=utterance.match(/“[^”]+”|"[^"]+"|「[^」]+」|[^，、,和再]+/gu)||[utterance];
 const chunks=utterance.includes('“')||utterance.includes('"')||utterance.includes('「')?[utterance]:phrases.slice(0,3);
 let matched=false;
 for(const text of chunks){
  const colors=[[/蓝紫/,lilac],[/金|橙|暖/,gold],[/粉|浪漫/,pink],[/红/,red],[/紫/,lilac],[/蓝/,azure],[/绿|青/,celadon],[/白|银/,ice]];
  const hue=colors.find(([re])=>re.test(text));
  const shape=[[/爱心|心形|比心/,'heart','爱心'],[/蝴蝶/,'butterfly','蝴蝶'],[/星球|土星/,'planet','星球'],[/五角星|星星/,'star','星星']].find(([re])=>re.test(text));
  const label=text.match(/[“"「]([^”"」]{1,24})[”"」]/u)?.[1];
  const color=hue?.[1]||(shape?.[1]==='heart'?pink:gold);
  if(shape||label){
   if(shape){form(shape[1],color,'',titles.length*3.45);titles.push(shape[2])}
   if(label){form('text',color,label,titles.length*3.45);titles.push(label)}
   matched=true;
  }else if((hue&&text.trim().length<=3)||/齐放|齐射|连发|烟花|烟火|垂柳|金雨/.test(text)){
   for(let i=-2;i<=2;i++)shoot(.5+i*.173,.265+.069*Math.abs(i),.219,color,/垂柳|金雨/.test(text)?'willow':'',titles.length*3.45+.132*Math.abs(i),.51);
   titles.push('烟花');matched=true;
  }
 }
 if(!matched)form('text',pearl,utterance);
 need=true;
}
function meteor(t,cam){
 const a=t%18-.28;
 if(!starLevel||a<0||a>1.2)return;
 const brightness=ease(a/.18)*ease((1.2-a)/.48);
 const x=.29*ratio-a*.239,y=.83-cam.sea-a*.114;
 for(let i=0;i<16;i++){
  const d=i*.0068;
  emit(x+d,y+d*.477,x+d+.0068,y+d*.477+.00324,.94,ice,brightness*.87*(1-i/16)**2);
 }
 dot(x,y,2.06,ice,brightness*1.9);
 dot(x,y,8.0,ice,brightness*.22);
}
function drawEffects(t,cam){
 meteor(t,cam);
 formations=formations.filter(p=>t-p.t<3.91&&remaining(p,t)>.002);
 for(const fig of formations){
  const age=t-fig.t;if(age<0)continue;
  const alpha=remaining(fig,t);
  const light=1-.978*alpha*ease(age/.65)*ease((3.86-age)/1.04);
  for(let k=4;k<cursor;k+=8){batch[k]*=light;batch[k+1]*=light;batch[k+2]*=light}
  const w=Math.min(ratio*(portrait?.865:.64),.424/fig.aspect,fig.text?1.14:.531);
  const y0=.41*(1-cam.sea)+.022;
  const c=cos(cam.roll),s=sin(cam.roll),q=1+.85*Math.sqrt(s*s+.0008)*Math.max(ratio,1/ratio)+.022;
  const [cx,cy]=screenPlane(.5,y0,cam);
  const pixelHeight=w*H*fig.aspect;
  const density=fig.text?clip((pixelHeight/167)**.77,.39,1):1;
  const radius=clip(1170/H,.81,2.1)*(fig.text?1.72:1.86)*(.64+.36*density);
  const a0=ease(age/.53);
  for(const p of fig.sparks){
   const a=age-p.z*.235;
   if(a<0)continue;
   const u=1-(1-clip(a/.862))**3;
   const v=Math.max(0,a-2.12-p.z*.35);
   const drift=(1-u)*(.081+p.z*.09)+v*v*.055;
   const x=(p.x*w*u+p.dx*drift)/q,y=(-p.y*w*u+p.dy*drift-v*v*.093)/q;
   const X=cx+c*x+s*y,Y=cy+c*y-s*x;
   const twinkle=.55+.43*sin(a*8+p.phase)+.17*cos(4*a+p.phase*3);
   const k=alpha*density*(.43+1.9*p.z)*(.40+twinkle)*ease((3.59-a)/1.04)*(.37+.63*a0);
   emit(X,Y,X-(1-u)*.00048*p.dx,Y+v*.0023,radius*(.65+.72*p.z),p.col,k);
   if(p.z>.952)dot(X,Y,6.8,p.col,.21*k*density);
  }
 }
 trail=trail.filter(p=>t-p.t<1.25);
 let lastPoint=null;
 for(const p of trail){
  if(p.pilot)continue;
  const [x,y]=screenPlane(p.x,p.y,cam),v=t-p.t;
  const power=1-v/1.25;
  if(lastPoint&&p.t-lastPoint.t<.17)emit(lastPoint.x,lastPoint.y,x,y,1.92,pearl,power**2*1.73);
  lastPoint={x,y,t:p.t};
  for(let i=0;i<6;i++){
   const a=p.t*83+i*22.1;
   dot(x+sin(a)*.019*v,y+cos(a)*.016*v-.034*v*v,1.73,i%2?gold:ice,power*(.95+.61*cos(a+v*13)));
  }
  if(v<.078){dot(x,y,4.52,ice,2.45);dot(x,y,21,honey,.44)}
 }
}
function steer(dt,state){
 if(airPen)airStroke(state);
 let target=1,aim=manualAim;
 if(demo){
  const age=ticks-demo.t,n=demo.name,k=clip(age/demo.duration);
  if(k===1){
   demo=null;
   if(n!=='point')startPower(n==='zoom'?'fusion':n);
  }else if(n==='point'){
   aim=trialAim(age);
  }else if(n==='zoom'||n==='finale'){
   const span=n==='finale'?.61:.18+.5*sin(2.51*k);
   state={seen:true,mode:'zoom',zoom:.93+span*.56,span,hands:[{x:.5-span/2,y:.51},{x:.5+span/2,y:.5}],dualCharge:k};
  }else{
   state={mode:'fist',seen:true,charge:clip(age/.53),focus:clip(age/1.63),pos:{x:.5,y:.46}};
  }
 }
 let heldPower=null;
 if(state?.seen&&!airPen){
  if(state.aim)aim=state.stick||state.pos;
  if(state.mode==='zoom'&&!state.spent){target=state.zoom;heldPower=state}
  if(state.mode==='fist'&&!state.spent)heldPower=state;
 }
 if(!demo&&heldPower&&!holds.some(h=>h.mode===heldPower.mode))switchGesture(heldPower.mode);
 if(!demo&&state?.aim&&!airPen&&ticks-flight.lastAim>.22&&ticks>=flight.until)switchGesture('point');
 blendHold(heldPower,dt);
 if(airPen&&state?.aim)addInk(state.pos);
 pilotStep(dt,aim);
 stirEmbers(dt,aim);
 if(aim&&flight.weight>.15&&!airPen)addInk({pilot:true,x:.5+.63*(aim.x-.5),y:.41+.54*(aim.y-.5)});
 view.zoom+=(clip(target,.73,1.5)-view.zoom)*(1-exp(-dt*5.6));
 powers=powers.filter(e=>ticks-e.t<e.life&&remaining(e,ticks)>.002);
 blendLighting(dt);
}
