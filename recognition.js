'use strict';
const limit01=x=>Math.min(1,Math.max(x,0));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const midPoint=(a,b)=>({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5});
function describeHand(points,aspect){
 if(!points||points.length!==21||points.some(p=>!Number.isFinite(p.x+p.y)))return null;
 // Measurements are in units of palm size, with the actual camera aspect ratio.
 const p=points.map(a=>({x:a.x*aspect,y:a.y}));
 const gap=(i,j)=>distance(p[i],p[j]);
 const span=.47*gap(5,17)+.53*gap(0,9);
 if(span<.044||span>.83||gap(0,9)<.034)return null;
 const extended=[8,12,16,20].map(tip=>{
  const base=tip-3,pip=tip-2;
  const straight=gap(base,tip)/Math.max(.0001,gap(base,pip)+gap(pip,pip+1)+gap(pip+1,tip));
  return straight>.82&&gap(tip,0)>gap(pip,0)+span*.087;
 });
 const [i,m,r,l]=extended,count=extended.filter(Boolean).length;
 const ends=[8,12,16,20].filter(k=>gap(k,0)<gap(k-2,0)+span*.052).length;
 const point=points[8],center=midPoint(midPoint(points[5],points[17]),midPoint(points[0],points[9]));
 return {p,points,span,point,center,extended,count,index:i&&!m&&!r&&!l,vee:i&&m&&!r&&!l&&gap(8,12)>.30*span,
  closed:!count&&ends>=3,opened:count===4,otherCount:+m + +r + +l,
  pinch:gap(4,8)/span,tip:midPoint(points[4],points[8])};
}
function handHeart(a,b){
 const u=(a.span+b.span)*.5;
 const th=midPoint(a.p[4],b.p[4]),index=midPoint(a.p[8],b.p[8]);
 return Math.min(a.span,b.span)/u>.58&&distance(a.p[4],b.p[4])<u*.58&&distance(a.p[8],b.p[8])<u*.60&&
   (th.y-index.y)>u*.22&&(th.y-index.y)<u*1.83&&Math.abs(th.x-index.x)<u*.77&&
   distance(a.p[0],b.p[0])>u*.72&&!(a.opened&&b.opened);
}
class HandInterpreter{
 constructor(action){
  this.fire=action;
  this.sensitivity=.52;this.smoothing=.56;this.center={x:.5,y:.50};
  this.cooldown={};this.reset();
 }
 reset(){
  this.mode=this.candidate='idle';this.frames=0;this.since=this.changed=0;
  this.lastSeen=-1e6;this.anchor=null;this.filtered=null;this.fired=false;
  this.charge=0;this.armedUntil=-1;this.pinchLock=false;this.baseGap=0;
  this.openTrace=[];this.centred=null;this.focus=0;this.peak=0;this.span=0;this.hands=null;this.primed=false;
  this.lastCoords=null;this.velocity=0;this.zoom=1;this.lostSince=null;this.priorTime=0;
 }
 smooth(raw,now){
  const sec=Math.max(.001,Math.min(.18,(now-this.priorTime)*.001));this.priorTime=now;
  const target={x:limit01(.5+(this.center.x-raw.x)*(1.10+.61*this.sensitivity)),
                y:limit01(.50+(raw.y-this.center.y)*(1.11+.51*this.sensitivity))};
  if(!this.filtered||!this.lastCoords){this.filtered=this.lastCoords=target;return target}
  const speed=distance(target,this.lastCoords)/sec;
  this.lastCoords=target;
  this.velocity+=(Math.min(3,speed)-this.velocity)*(1-Math.exp(-sec*14));
  const hz=1.28+(1-this.smoothing)*3.72+6.2*this.velocity;
  const alpha=1-Math.exp(-6.2831853*hz*sec);
  let gap=distance(target,this.filtered);
  if(gap<.002+this.smoothing*.004)gap=0;
  if(gap)this.filtered={x:this.filtered.x+(target.x-this.filtered.x)*alpha,y:this.filtered.y+(target.y-this.filtered.y)*alpha};
  return this.filtered;
 }
 event(name,now,pos,delay){
  if(now-(this.cooldown[name]??-1e5)<delay)return;
  this.cooldown[name]=now;this.fire(name,pos);
 }
 step(landmarks,aspect,now){
  let hands=landmarks.map(p=>describeHand(p,aspect)).filter(Boolean);
  if(now-this.lastSeen>215)this.reset();
  if(!hands.length){
   if(this.lostSince==null)this.lostSince=now;
   // Never interpret a gap as release or commit a pending pose on its first returning frame.
   this.frames=0;this.candidate='idle';this.armedUntil=-1;this.charge=0;
   this.openTrace=[];this.centred=null;this.primed=false;this.focus=0;
   if(this.mode==='fist'||this.mode==='point')this.mode='idle';
   return this.state(false);
  }
  if(this.anchor)hands.sort((a,b)=>distance(a.center,this.anchor)-distance(b.center,this.anchor));else hands.sort((a,b)=>b.span-a.span);
  const [a,b]=hands;
  this.span=a.span;
  if(this.anchor&&distance(a.center,this.anchor)>.44)this.reset();
  if(this.lostSince!=null){this.changed+=now-this.lostSince;this.lostSince=null}
  this.anchor=a.center;this.lastSeen=now;
  const threshold=.242+.172*this.sensitivity;
  const pinch=a.otherCount>=2&&a.pinch<threshold+(this.pinchLock?.144:0);
  this.pinchLock=pinch;
  const gap=b?distance(a.center,b.center):0;
  if(b)this.armedUntil=-1;
  if(b){
   const next=[a,b].map(h=>({x:1-h.center.x,y:h.center.y})).sort((u,v)=>u.x-v.x);
   this.hands=next.map((p,j)=>this.hands?{x:p.x*.68+this.hands[j].x*.32,y:p.y*.68+this.hands[j].y*.32}:p);
  }else this.hands=null;
  const pose=b&&handHeart(a,b)?'heart':b?(a.opened&&b.opened&&gap>.105?'zoom':'idle'):
    pinch?'pinch':a.opened?'open':a.closed?'fist':a.index?'point':a.vee?'vee':'idle';
  const xy=pose==='point'?a.point:pose==='pinch'?a.tip:a.center;
  if(pose==='open'){
   this.openTrace.push({x:1-a.center.x,y:a.center.y,t:now});
   this.openTrace=this.openTrace.filter(m=>now-m.t<475);
  }else this.openTrace=[];
  if(this.candidate!==pose||!this.frames){
   this.candidate=pose;this.since=now;this.frames=1;
   if((pose==='point'||pose==='pinch')&&this.mode!==pose){this.filtered=null;this.velocity=0}
  }else this.frames++;
  if(pose==='point'||pose==='pinch'||pose==='fist')this.smooth(xy,now);
  const wait=({point:55,pinch:104,open:85,fist:102,heart:225,vee:210,zoom:110,idle:95})[pose]*(1.29-.56*this.sensitivity)*(a.span<.109?1.20:1);
  if(this.candidate!==this.mode&&this.frames>=2&&now-this.since>=wait){
   const old=this.mode;
   this.mode=pose;this.changed=this.since;this.fired=false;
   this.centred=null;this.charge=this.focus=0;this.primed=false;
   if(pose==='zoom')this.baseGap=this.peak=gap;
   else this.zoom=1;
   if(pose==='open'&&now<this.armedUntil){this.event('salvo',now,this.filtered,1350);this.openTrace=[]}
   if(pose!=='idle')this.armedUntil=-1;
   if(pose!=='fist')this.charge=0;
   if(old==='point'&&!b&&!['pinch','vee'].includes(pose))this.fire('lift');
  }
  if(pose!==this.mode||this.frames<2)return this.state(true);
  const age=now-this.changed;
  if(pose==='open'&&this.openTrace.length>=4){
   const left=this.openTrace[0],right=this.openTrace.at(-1),dx=right.x-left.x;
   if(Math.abs(dx)>.27&&Math.abs(right.y-left.y)<.15&&right.t-left.t>=124){
    this.event('meteor',now,{dir:Math.sign(dx)},2450);this.openTrace=[];
   }
  }
  if(pose==='point'){
   if(distance(this.filtered,{x:.5,y:.5})<.125){
    this.centred??=now;this.charge=limit01((now-this.centred)/1300);
    if(!this.fired&&this.charge>=1){this.fired=true;this.event('tunnel',now,null,5900)}
   }else{this.centred=null;this.charge=0;this.fired=false}
  }
  if(pose==='fist'){
   this.charge=limit01(age/(605-205*this.sensitivity));this.focus=limit01(age/1650);
   if(this.charge>=1&&!this.fired)this.armedUntil=now+690;
   if(this.focus>=1&&!this.fired){
    this.armedUntil=-1;this.fired=true;this.event('hole',now,null,3600);
   }
  }
  if(pose==='heart'||pose==='vee')this.charge=limit01(age/(pose==='heart'?365:455));
  if(pose==='zoom'){
   this.zoom+=.62*(Math.max(.73,Math.min(1.54,1+(gap-this.baseGap)*(1.21+.94*this.sensitivity)))-this.zoom);
   this.peak=Math.max(this.peak,gap);
   if(gap-this.baseGap>.136)this.primed=true;
   if(!this.fired&&this.primed&&this.peak-gap>.147&&age>280){
    this.fired=true;this.event('fusion',now,null,2600);
   }
   if(!this.primed&&gap>.48&&Math.abs(this.hands[0].y-this.hands[1].y)<.18){
    this.centred??=now;
    this.charge=limit01((now-this.centred)/1240);
    if(this.charge>=1&&!this.fired){
     this.fired=true;this.event('finale',now,null,5600);
    }
   }else{this.centred=null;this.charge=0}
  }
  if(!this.fired){
   if(pose==='pinch'){this.fired=true;this.event('pinch',now,this.filtered,520)}
   if(pose==='heart'&&age>365){this.fired=true;this.event('heart',now,null,1900)}
   if(pose==='vee'&&age>455){this.fired=true;this.event('year',now,null,1950)}
  }
  return this.state(true);
 }
 state(seen){
  return {seen,mode:this.mode,pos:this.filtered,aim:seen&&this.mode===this.candidate&&this.mode==='point',zoom:this.zoom,charge:this.charge,focus:this.focus,spent:this.fired,primed:this.primed,
   hands:this.hands,span:this.hands?distance(...this.hands):0,small:this.span<.108};
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports={describeHand,handHeart,HandInterpreter};