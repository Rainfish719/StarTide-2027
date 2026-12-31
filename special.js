// The hands have their own launch, recoil and detonation timelines.
let powers=[],holds=[],backgroundDim=0;
// Fade each outgoing effect once. Repeated switches must not restart its tail.
const remaining=(p,t)=>p.release==null?1:1-ease((t-p.release)/.64);
function switchGesture(action){
 for(const p of powers)p.release??=ticks;
 for(const fig of formations){
  if(fig.gesture||action==='heart'||action==='year'||action==='point')fig.release??=ticks;
 }
 if(action!=='tunnel')flight.until=0;
 releaseVoices();
}
function blendHold(state,dt){
 if(state&&!holds.some(h=>h.mode===state.mode))holds.push({mode:state.mode,gain:0});
 for(const h of holds){
  const active=h.mode===state?.mode;
  if(active)h.pose=state;
  h.gain=mix(h.gain,active?1:0,1-exp(-dt*(active?17:10)));
 }
 holds=holds.filter(h=>h.gain>.006||h.mode===state?.mode);
}
function wellStrength(t,warp=false){
 let k=0;
 for(const p of powers)if(p.name==='hole'){
  const age=t-p.t;
  k=Math.max(k,remaining(p,t)*ease(age/(warp?p.delay:.19))*ease((p.delay-age)/.17));
 }
 return k;
}
const ruby=[1,.027,.096],mint=[.16,1,.79],violet=[.46,.16,1],skyBlue=[.09,.64,1];
const timing={
 pinch:[.79,3.85],salvo:[.64,4.14],hole:[1.48,5.11],meteor:[1.26,4.01],
 fusion:[.51,3.78],finale:[.74,5.73],heart:[.79,5.24],year:[.66,5.78]
};
function startPower(name,pos){
 if(!timing[name])return;
 const [delay,life]=timing[name],seed=seq++;
 const one={name,seed,t:ticks,delay,life,x:.5,y:.335,shots:[],dir:pos?.dir||1};
 if(name==='pinch'&&pos){one.x=clip(pos.x,.22,.78);one.y=.176+.26*clip(pos.y)}
 if(name==='salvo'&&pos)one.x=.5+.48*(pos.x-.5);
 const add=(x,y,r,color,lag=0,count=280,mode='bloom')=>{
  one.shots.push({x,y,r,color,lag,count,mode,phase:one.shots.length*27+seed});
 };
 switch(name){
  case 'pinch':
   for(let i=0;i<4;i++){
    const side=i%2?1:-1;
    add(one.x+side*(i<2?.145:.052),one.y+(i<2?.034:-.025),i<2?.22:.267,[lagoon,orchid,ice,skyBlue][i],i*.14,205,'twist');
   }
   break;
  case 'salvo':
   add(one.x,.314,.437,pearl,0,790,'crown');
   add(one.x,.314,.278,flame,.19,405,'lotus');
   for(let j=0;j<9;j++){
    const a=TAU*j/9;
    add(one.x+.216*sin(a),.345+.197*cos(a),.102,j%2?gold:ruby,.49+.081*sin(7*a),99);
   }
   break;
  case 'fusion':add(.5,.354,.47,lagoon,0,620,'twist');add(.5,.354,.39,pink,.164,520,'lotus');break;
  case 'heart':case 'year':{
   const love=name==='heart';
   add(.5,.326,.30,love?pink:gold,0,502,'lotus');
   form(love?'heart':'text',love?pink:gold,love?'':'2027',delay+.186).gesture=true;
   if(!love)for(let i=-2;i<=2;i++)add(.5+i*.152,.34+.022*i*i,.214,i%2?honey:pearl,2.81+.08*Math.abs(i),241,'crown');
   break;
  }
  case 'hole':
   add(.5,.36,.54,violet,0,824,'twist');
   add(.5,.36,.372,lagoon,.1,500,'crown');
   for(let i=0;i<12;i++){
    const a=TAU*i/12;
    add(.5+.242*cos(a),.36+.231*sin(a),.16,i%2?orchid:ice,.55+.14*cos(2*a),113);
   }
   break;
  case 'meteor':
   for(let i=0;i<14;i++)add(.095+.81*((i*7.46)%13)/13,.19+.236*(.5+.5*sin(i*45.7)),.077+.033*sin(81*i),i%3?ice:lagoon,i*.107,84,'comet');
   break;
  case 'finale':
   for(let j=-5;j<=5;j++){
    add(.5+j*.084,.40+.008*j*j,.19,[ruby,gold,lagoon][Math.abs(j)%3],.105*Math.abs(j),168,'lotus');
   }
   for(let j=-2;j<=2;j++)add(.5+j*.196,.234+.029*j*j,.327,j%2?pearl:honey,1.54-.153*Math.abs(j),392,'crown');
   add(.5,.281,.493,pearl,1.86,745,'crown');
   break;
 }
 powers=powers.filter(p=>remaining(p,ticks)>.002).slice(-2);
 powers.push(one);
 powerAudio(one);
}
function impactRoll(){
 let e=0;
 for(const p of powers){
  const d=ticks-p.t-p.delay;
  if(d>0&&d<.55)e+=remaining(p,ticks)*sin(41*d)*exp(-8.4*d)*(p.name==='meteor'?.002:p.name==='pinch'?.006:.015);
 }
 return reduced?0:e;
}
function blendLighting(dt){
 let level=flight.weight*.934;
 for(const h of holds)level=Math.max(level,h.gain*(h.mode==='fist'?h.pose.charge*.78:.41));
 for(const p of powers){
  const d=ticks-p.t;
  const gain=p.name==='trace'?.42:p.name==='meteor'?.73:.954;
  // Hold the existing exposure while the next launch comes up to brightness.
  if(d<.25&&p.release==null)level=Math.max(level,Math.min(gain,backgroundDim));
  level=Math.max(level,gain*remaining(p,ticks)*ease(d/.275)*ease((p.life-d)/1.12));
 }
 const rate=level>backgroundDim?18:5.8;
 backgroundDim=mix(backgroundDim,level,1-exp(-dt*rate));
 if(backgroundDim<.001)backgroundDim=0;
}
function shadeOrdinary(cam){
 const weight=backgroundDim;
 if(!weight)return;
 const light=1-weight;
 const well=wellStrength(ticks,true);
 const [cx,cy]=screenPlane(.5,.36,cam);
 for(let i=0;i<cursor;i+=8){
  if(well){
   for(let j=i;j<=i+2;j+=2){
    const u=batch[j]-cx,v=batch[j+1]-cy;
    const a=well*(3.02+.34/(.21+u*u+v*v)),co=cos(a),si=sin(a);
    batch[j]=cx+(u*co+v*si)*(1-well);batch[j+1]=cy+(v*co-u*si)*(1-well);
   }
  }
  const dim=(light+well*.11)*(1-.99*ease((well-.71)/.29));
  batch[i+4]*=dim;batch[i+5]*=dim;batch[i+6]*=dim;
 }
}
function spark(x,y,r,c,k){
 dot(x,y,r,c,k);
 dot(x,y,r*3.84,c,k*.142);
}
function shock(x,y,r,a,color,energy,tilt=1,spin=0){
 if(a<=0||a>1.32)return;
 const front=r*(1-exp(-3.84*a));
 const gain=energy*exp(-2.48*a)*ease(a/.044);
 const c=cos(spin),s=sin(spin);
 let x0,y0;
 for(let i=0;i<=324;i++){
  const th=i*TAU/324,rough=1+.005*sin(th*17-a*7.2);
  const h=cos(th)*front*rough,v=sin(th)*front*rough*tilt;
  const X=x+h*c+v*s,Y=y+v*c-h*s;
  if(i)emit(x0,y0,X,Y,1.77,color,gain*(.36+.34*cos(th*6+a*7)**2));
  if(i%2===0)dot(X,Y,3.8,color,gain*.32);
  if(i%4===0)dot(X,Y,18.4,color,gain*.053);
  x0=X;y0=Y;
 }
}
// A pair of tapering helical strands arcs out of the foreground.
function ascent(x,y,fromX,fromY,u,phase,col,twist=1){
 if(u<0||u>1.82)return;
 const life=ease((1.72-u)*1.4);
 const dx=x-fromX,dy=y-fromY,len=Math.max(.01,Math.hypot(dx,dy));
 for(let branch=0;branch<2;branch++){
  let ax,ay;const tint=branch?stone(col,ice,.57):col;
  for(let i=0;i<=99;i++){
   const k=u-i*.008;
   if(k<0)break;
   if(k>1)continue;
   const orbit=phase+branch*Math.PI+k*15.84;
   const side=(.014+.057*(1-k))*sin(orbit)*sin(k*Math.PI)*twist;
   const d=k*(1.33-.33*k);
   const X=fromX+dx*d+side*dy/len+.03*sin(Math.PI*d)*cos(phase);
   const Y=fromY+dy*d-side*dx/len+.047*sin(Math.PI*d);
   const b=(1-i/100)**1.72*life*(1-.28*k);
   const width=(2.86-1.22*k)*(1.04+.3*cos(orbit))*(1-i*.006);
   if(i===0){
    dot(X,Y,42,col,b*.25);spark(X,Y,7,ice,4.8*b);
   }else if(ax!=null){
    emit(X,Y,ax,ay,width,tint,2.36*b);
    dot(X,Y,width*4,col,.14*b);
    const s=sin(i*476+phase);
    const drift=i*.00054;
    const tx=X+drift*s,ty=Y+drift*(cos(i*392)-.48);
    dot(tx,ty,.98+1.12*s*s,col,b*(1.44+s));
   }
   ax=X;ay=Y;
  }
 }
}
function handBurst(s,age,x,y,r){
 if(age<0||age>3.17)return;
 const {count,color,mode,phase}=s;
 const exposure=portrait?clip(1.33*scale*scale,.27,1):1;
 const crown=mode==='crown',swirl=mode==='twist',lotus=mode==='lotus';
 const flash=exp(-10*age)*clip(r*5,.29,1);
 dot(x,y,200*clip(r*4,.38,1),color,.58*flash);
 spark(x,y,17,ice,5.18*flash);
 if(r>.15)dot(x,y,-309*r*(1-exp(-3.7*age)),color,.09*exp(-1.2*age));
 for(let i=0;i<count;i++){
  const seed=i*46.737+phase;
  const z=(i+.5)*2/count-1;
  const fract=.5+.5*sin(seed),zlife=(crown?2.72:swirl?1.98:1.52)*(.68+.39*fract);
  const t=age-.048*fract;
  if(t<0||t>zlife)continue;
  const theta=i*2.39996+phase;
  const radius=r*(lotus?.55+.41*Math.abs(cos(theta*6)):swirl?.68+.32*(.5+.5*sin(theta*5)):.87+.13*cos(i*77))*Math.sqrt(1-z*z);
  const hue=i%6===0?ice:i%5===0?pearl:color;
  const burn=exposure*(.81+.42*sin(17*t+seed)**2)*ease((zlife-t)*2.35)*(.14+.86*ease(t/.24));
  const n=crown?16:swirl?12:8;
  const duration=Math.min(t,crown?.9:.463);
  let ax,ay;
  for(let j=0;j<=n;j++){
   const a=t-j*duration/n;
   const d=1-exp(-a*(crown?2.15:3.32));
   const R=radius*d/(1+z*d*.34);
   const th=theta+(swirl?(1.17*a-.27*a*a):lotus?.12*d:0);
   const drag=(crown?.095:.046)*a*a*(.73+.27*fract)*(portrait?.62:1);
   const X=x+R*cos(th)+.008*a*a,Y=y+R*sin(th)-drag;
   if(Y<.002){ax=null;continue}
   if(j&&ax!=null){
    const k=1-j/(n+1);
    emit(ax,ay,X,Y,(.54+1.12*k)*(.82+.31*fract),hue,1.17*burn*k);
    if(j%2===1){
     const d=(1-k)*.011*sin(seed*43+j*125);
     dot(X+d,Y+d*cos(i+j),1.24,pearl,burn*k*.91);
    }
   }else if(j===0){
    const size=(1.75+1.62*fract)*(crown?1.12:.9);
    spark(X,Y,size,hue,2.3*burn);
    if(i%17===0)dot(X,Y,size*7,hue,.085*burn);
   }
   ax=X;ay=Y;
  }
 }
}
function chargeOrb(x,y,t,strength,c,gravity=false){
 const a=clip(strength);
 const width=(.024+.045*a)*scale;
 for(let j=0;j<640;j++){
  const v=(j*.32751+t*.922)%1;
  const r=width+(.47+.15*sin(j*.176))*(1-v)**2*scale;
  const theta=j*16.29+t*1.8+v*2.91;
  const brightness=ease(v*3.1)*ease((1.-v)*16)*(.29+.74*a);
  const X=x+r*cos(theta),Y=y+r*sin(theta)*(gravity?.64:1);
  const dx=.0035*cos(theta)+.049*r*sin(theta);
  const dy=.0035*sin(theta)-.049*r*cos(theta);
  emit(X+dx,Y+dy,X,Y,1.27,c,brightness);
  dot(X,Y,2.03,j%5?c:ice,brightness*1.81);
 }
 if(!gravity){
  dot(x,y,26+72*a,c,.87+a);spark(x,y,9+18*a,pearl,3.2);
 }
 for(let lane=0;lane<3;lane++){
  const tilt=gravity?.19+.077*lane:.28+.17*lane;
  const angle=gravity?.41+.045*lane:lane*2.22+t*.7;
  for(let j=0;j<312;j++){
   const th=j*2.39996+4.68*t;
   const r=width*(1.06+.27*lane+.122*cos(j*126));
   const X=cos(th)*r,Y=sin(th)*r*tilt;
   const u=x+X*cos(angle)-Y*sin(angle),v=y+X*sin(angle)+Y*cos(angle);
   dot(u,v,1.26+1.34*(.5+.5*cos(j*67)),j%11?c:ice,.7+1.1*sin(th*2+t)**2);
  }
 }
}
function linkHands(L,R,t,level){
 for(let i=0;i<2;i++){
  const [x,y]=i?R:L;
  const col=i?pink:lagoon;
  spark(x,y,10,col,3.1);dot(x,y,47,col,.52);
 }
 for(let j=0;j<4;j++){
  let x0,y0;
  for(let i=0;i<=160;i++){
   const u=i/160,a=TAU*u*3+7.6*t+j*1.571;
   const x=mix(L[0],R[0],u),y=mix(L[1],R[1],u)+sin(u*Math.PI)*(.012+.048*level)*cos(a);
   const hue=stone(lagoon,pink,u);
   if(i)emit(x0,y0,x,y,1.57,hue,.8+.49*sin(a));
   if(i%3===0)dot(x,y,4.03,hue,.46);
   x0=x;y0=y;
  }
 }
}
function roseRain(x,y,t){
 for(let i=0;i<530;i++){
  const phase=i*5.923;
  const v=t-.977*(.5+.5*cos(phase));if(v<0||v>2.5)continue;
  const d=.012*sin(phase+v*5);
  const X=x+scale*(.36*sin(i*631)+d+.036*v),Y=y+.161*cos(phase*7)-v*v*.113;
  const r=1.14+1.73*(.5+.5*sin(phase*23));
  const k=ease(v*4)*ease((2.5-v)*2.3)*(.65+.43*cos(phase*2+t*6.3));
  emit(X+d*.41,Y+.006,X,Y,r,i%4===0?pearl:pink,k*1.7);
  dot(X,Y,6,pink,.166*k);
 }
}
function waterfall(t){
 for(let i=0;i<1630;i++){
  const u=.5+.5*sin(i*71.73);
  const age=t-u*1.56;if(age<0||age>2.34)continue;
  const x=.495*ratio*sin(i*87.23)+.013*sin(age*2+i*.37);
  const y=.58+.13*cos(i*.037)-.142*age*age;
  const gain=ease(age*3)*ease((2.34-age)*1.37)*(.54+.46*sin(i*38.12+age*16));
  emit(x,y,x-.003*cos(2*i),y+.041*age,1.02,gold,gain*.75);
  spark(x,y,1.86,pearl,gain*1.22);
 }
}
function drawHold(loc,h){
 if(h.mode==='fist'){
  const [x,y]=loc(.5+.48*((h.pos?.x??.5)-.5),.377);
  const focus=ease((h.focus-.6)/.235),gain=particleGain;
  if(focus<1){
   particleGain=gain*(1-focus);
   chargeOrb(x,y,ticks,h.charge,gold,false);
  }
  if(focus>0){
   particleGain=gain*focus;
   chargeOrb(x,y,ticks,h.charge,orchid,true);
  }
 }else if(h.mode==='zoom'){
  const pair=h.hands||[{x:.31,y:.53},{x:.69,y:.53}];
  const ends=pair.map(p=>loc(clip(p.x,.06,.94),.13+.52*p.y));
  linkHands(ends[0],ends[1],ticks,clip(h.span||.4));
 }
}
function drawPowers(cam){
 const loc=(x,y)=>screenPlane(x,y,cam);
 for(const h of holds){
  particleGain=h.gain;
  drawHold(loc,h.pose);
 }
 for(const p of powers){
  const age=ticks-p.t,a=age-p.delay,n=p.name;
  particleGain=remaining(p,ticks)*ease(age/.115)*ease((p.life-age)/.27);
  const [x,y]=loc(p.x,n==='hole'?.36:p.y);
  if(n==='hole'&&a<0){
   particleGain*=ease(-a/.115);
   chargeOrb(x,y,age,1,orchid,true);
   shock(x,y,.46*scale,1.41-age,lagoon,1.86,.44,-.37);
  }
  if(n==='fusion'){
   for(const i of [-1,1]){
    const from=loc(.5+i*.433,.47);
    ascent(x,y,...from,age/p.delay,i,i>0?pink:lagoon,1.41);
   }
  }
  if(n==='heart'||n==='year'){
   for(const i of [-1,1]){
    const from=loc(.5+i*.389,.95);
    ascent(x,y,...from,age/p.delay,i,n==='heart'?pink:gold,1.23);
   }
   if(n==='heart'&&a>1.26)roseRain(x,y,a-1.26);
   if(n==='year')shock(x,y,.58*scale,a-2.8,gold,2.18);
  }
  if(n==='finale'&&a>1.23)waterfall(a-1.23);
  if(n==='salvo'){
   const from=loc(p.x,.917);
   ascent(x,y,...from,age/p.delay,0,flame,1.3);
   for(let i=-3;i<=3;i++){
    const to=loc(p.x+i*.111,.401+i*i*.017);
    ascent(...to,...from,age/p.delay,i*.14,gold,.21);
   }
  }
  if(n!=='meteor'&&n!=='trace'&&a>=0){
   const c=n==='hole'?orchid:n==='fusion'||n==='pinch'?lagoon:n==='heart'?pink:gold;
   shock(x,y,.441*scale,a,c,2.74);
   shock(x,y,.712*scale,a-.122,c,2.55,.387,.156);
   if(n==='fusion'||n==='hole')shock(x,y,.682*scale,a-.22,ice,2.55,.36,-.47);
  }
  for(let j=0;j<p.shots.length;j++){
   const s=p.shots[j],u=(age-s.lag)/p.delay;
   const [X,Y]=loc(s.x,s.y);
   if(n==='pinch'){
    const start=loc(j%2?.8:.2,1.046);
    ascent(X,Y,...start,u,j*2.12,s.color,1.52);
   }
   if(n==='finale'){
    const start=loc(.5+(s.x-.5)*.344,1.041);
    ascent(X,Y,...start,u,j,s.color,.43);
   }
   if(n==='meteor'){
    const head=u*1.052;
    if(head>0&&head<1.59){
    const from=loc(s.x-p.dir*(.51+.15*cos(j*731)),-.19);
    for(let z=0;z<56;z++){
     const f=head-z*.009;
     if(f<0||f>1)continue;
     const tx=mix(from[0],X,f),ty=mix(from[1],Y,f)+.105*sin(f*Math.PI);
     const g=(1-z/56)**2;
     if(!z)spark(tx,ty,4.2,s.color,3.6);
     emit(tx,ty,tx+(X-from[0])*.009,ty+.009*(Y-from[1]+.33*cos(f*Math.PI)),1.96*g,s.color,2.1*g);
     dot(tx+.014*cos(z)*z/56,ty,1.3,pearl,g);
    }
    }
   }
   handBurst(s,a-s.lag,X,Y,s.r*scale);
  }
 }
 particleGain=1;
}