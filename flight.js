// Metres above the bay. Forward is +z, and world coordinates stay fixed during a pass.
const lagoon=[.12,.83,1],flame=[1,.275,.045],orchid=[.72,.23,1];
const flight={};
let manualAim=null;
function restartFlight(){
 Object.assign(flight,{x:0,y:2.4,z:0,speed:0,yaw:0,pitch:0,bank:0,rate:0,climb:0,
   weight:0,blend:0,anchor:null,aim:null,tunnel:0,until:0,next:0,rows:[],gates:[],bursts:[],lastAim:-10,
   lens:.854,fireAt:0,serial:0,hand:null,wake:[],carry:0,random:randomSource(543)});
}
restartFlight();
function enterTunnel(){
 flight.until=ticks+5.6;
 if(!flight.weight)flight.next=0;
}
function scatterShell(i,x,y,z,start,radius,palette,side){
 const rand=randomSource(3193+i*1831+(side?63:0)),particles=[];
 const count=side?212:706;
 for(let j=0;j<count;j++){
  const w=rand()*2-1,h=Math.sqrt(1-w*w),theta=rand()*TAU;
  const inner=j%5===0,reach=radius*(.80+.265*rand())*(inner?.32+.37*rand():1);
  particles.push({x:reach*h*cos(theta),y:reach*h*sin(theta),z:reach*w,
   tint:inner?palette[1]:rand()<.18?pearl:palette[0],phase:rand()*TAU,
   size:.56+.82*rand(),life:1.42+rand()*1.08,tail:.22+rand()*(i%3===0?.57:.36)});
 }
 return {x,y,z,start,radius,side,particles,palette,willow:i%3===0,crackle:i%3===1||i%3===2};
}
function relativeToPilot(f,s){
 const x=s.x-f.x,y=s.y-f.y,z=s.z-f.z;
 const u=x*cos(f.yaw)-z*sin(f.yaw),d=z*cos(f.yaw)+x*sin(f.yaw);
 const v=y*cos(f.pitch)-d*sin(f.pitch);
 return {right:u,up:v,forward:d*cos(f.pitch)+y*sin(f.pitch),distance:Math.hypot(x,y,z)};
}
function stageShell(f,t,yTarget){
 const i=f.serial++,sign=i%2?1:-1;
 const palette=[[honey,ice],[lagoon,pearl],[pink,gold],[pearl,amber],[orchid,ice],[gold,skyBlue]][i%6];
 const yaw=f.yaw+clip(.22*f.rate,-.13,.13),dx=sin(yaw),dz=cos(yaw);
 const fuse=.57,d=35.8+2.5*sin(7*i);
 const height=clip(yTarget,f.y-8,f.y+11);
 const x=f.x+d*dx,z=f.z+d*dz,y=Math.max(11.4,height+2.4);
 f.bursts.push(scatterShell(i,x,y,z,t+fuse,13.6+1.25*sin(i*13),palette,false));
 const offset=sign*(17+4*sin(i*31));
 f.bursts.push(scatterShell(i,x+offset*dz+13*dx,y+6+4*cos(i),z-offset*dx+13*dz,
    t+fuse+.43,8.4,[palette[1],pearl],true));
 f.fireAt=t+2.06+.16*cos(i*8);
}
function pilotStep(dt,aim){
 const f=flight,t=ticks;
 if(aim){f.lastAim=t;f.aim=aim}
 const tunnel=t<f.until,drive=t-f.lastAim<.22||tunnel;
 if(!drive&&f.weight===0)return;
 if(drive&&!f.anchor)f.anchor=flightFrame(timeline);
 const smooth=rate=>1-exp(-dt*rate);
 const rate=smooth(drive?10.4:5.65);
 f.blend=mix(f.blend,drive?1:0,rate);
 f.weight=mix(f.weight,f.blend,rate);
 if(!drive&&f.weight<.006){restartFlight();return}
 f.tunnel=mix(f.tunnel,tunnel?1:0,smooth(5));
 const stick=aim||(tunnel?{x:.5,y:.46}:f.aim);
 const axis=u=>Math.sign(u)*ease((Math.abs(u)-.022)/.46);
 const x=drive&&stick?axis(stick.x-.5):0,y=drive&&stick?axis(.5-stick.y):0;
 const channel=spanPassed?1:ease((f.z-deckZ-2)/8);
 const velocity=drive?(tunnel?18.4:19.6+2.4*channel-3*Math.abs(x)):0;
 f.speed=mix(f.speed,velocity,smooth(drive?3.85:2.35));
 const turn=x*(tunnel?.31:mix(.288,.835,channel));
 f.rate=mix(f.rate,clip((turn-f.yaw)*3.65,-1.19,1.19),smooth(6.8));
 f.yaw+=f.rate*dt;
 f.bank=mix(f.bank,clip(-.341*f.rate-.16*x,-.312,.312)*(portrait?.74:1),smooth(6.9));
 const target=tunnel?3.91+y*2.17:3.42+y*(y>0?19.7:2.75);
 const rise=drive?clip((Math.min(target,4.61+channel*19)-f.y)*2.12,-10.4,10.9):0;
 f.climb=mix(f.climb,rise,smooth(5.55));
 f.y=clip(f.y+f.climb*dt,.6,23.4);
 f.pitch=mix(f.pitch,.083+.74*Math.atan2(f.climb,Math.max(f.speed,14))+y*.114,smooth(6));
 f.x+=sin(f.yaw)*f.speed*dt;f.z+=cos(f.yaw)*f.speed*dt;
 if(f.z>=deckZ+6)spanPassed=true;
 while(f.next<f.z+68){
  const z=f.next,targetX=f.x+Math.tan(f.yaw)*(z-f.z);
  const last=f.rows.at(-1)?.x??f.x;
  f.rows.push({x:last+clip(targetX-last,-2.75,2.75),z,y:f.y});
  f.next+=4;
 }
 f.rows=f.rows.filter(v=>v.z>f.z-8);
 f.bursts=f.bursts.filter(v=>v.z>f.z-20&&t-v.start<2.65);
 if(aim&&!tunnel&&f.z>(spanPassed?4:17)&&t>=f.fireAt)stageShell(f,t,target);
 for(const shell of f.bursts){
  if(!shell.fired&&t>=shell.start){shell.fired=true;if(drive)soundPass(f,shell)}
  if(shell.audio)moveSound(f,shell);
 }
 if(tunnel){
  let z=f.gates.length?f.gates.at(-1).z+6.8:f.z+10;
  while(z<f.z+62){
   const ahead=z-f.z,prev=f.gates.at(-1)?.x??f.x;
   const u=prev+clip(f.x+Math.tan(f.yaw)*ahead-prev,-2,2);
   f.gates.push({x:u,y:3.96+.55*sin(z*.12),z,start:t,i:Math.round(z/6.8)});
   z+=6.8;
  }
 }
 f.gates=f.gates.filter(v=>v.z>f.z-5);
}
function pilotedFrame(t){
 const f=flight,l=f.weight,c=flightFrame(t);
 if(l&&f.anchor){
  const locked=f.anchor;
  const shift=-f.yaw*.79-.36*Math.tanh(.018*f.x);
  c.pan=mix(c.pan,locked.pan+shift*.79,l);
  c.zoom=mix(c.zoom,locked.zoom*(1+.13*(1-exp(-f.z*.014))),l);
  c.roll=mix(c.roll,f.bank,l);
  // Screen-space cropping for bank must not change the angle of view.
  const crop=1.022+.85*Math.sqrt(sin(c.roll)**2+.0008)*Math.max(ratio,1/ratio);
  f.lens=mix(.854,((portrait?.674:.875)-.183*clip(f.speed/22))/crop,l);
  c.sea=mix(c.sea,.5-Math.tan(f.pitch)*f.lens,l);
  c.flightZ=mix(c.flightZ,locked.flightZ,l);
  c.progress=mix(c.progress,locked.progress,l);
 }
 c.zoom*=view.zoom;c.handZoom=view.zoom;c.flightX=-c.pan*.78;
 c.drive=l;c.track=[f.x,f.z];c.altitude=f.y;c.bearing=f.yaw;
 return c;
}
// Pass a short impulse to live embers inside the fingertip's swept disc.
// The kick is stored in world coordinates and continues after the finger stops.
function stirEmbers(dt,aim){
 const f=flight,prior=f.hand;
 if(!f.weight)return;
 f.wake=f.wake.filter(e=>ticks-e.t<e.life);
 const follow=1-exp(-dt*19);
 f.hand=aim&&prior?{x:mix(prior.x,aim.x,follow),y:mix(prior.y,aim.y,follow)}:aim;
 if(!aim||!prior||!dt||f.weight<.22)return;
 const cam=viewAt(timeline);
 const [x0,y0]=screenPlane(prior.x,prior.y,cam),[x1,y1]=screenPlane(f.hand.x,f.hand.y,cam);
 const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
 if(len<.00065||len>.42)return;
 const strength=ease((len/dt-.064)/.49);
 if(strength<.01)return;
 const a=cos(f.yaw),b=sin(f.yaw),p=sin(f.pitch),q=cos(f.pitch),ux=dx/len,uy=dy/len;
 const colors=[pearl,honey];
 for(const s of f.bursts){
  const age=ticks-s.start;
  if(age<.32||age>2.44)continue;
  colors.push(...s.palette);
  const r=1-exp(-1.74*age);
  for(const e of s.particles){
   if(e.kick||age>e.life)continue;
   const x=s.x+e.x*r+.46*age-f.x,y=s.y+e.y*r-1.8*age*age-f.y,z=s.z+e.z*r-f.z;
   const depth=(z*a+x*b)*q+y*p;
   if(depth<1||depth>21)continue;
   const m=f.lens/depth,px=(x*a-z*b)*m-x0,py=y*m/q-y0;
   const along=clip(px*ux+py*uy,0,len),side=py*ux-px*uy;
   const d=Math.hypot(px-ux*along,py-uy*along);
   if(d>.108)continue;
   const push=strength*ease((.108-d)/.099)*Math.min(2.8,.144/m);
   if(push<.052)continue;
   const spin=clip(side*15,-1,1)+.46*sin(e.phase),vx=push*(ux-uy*spin);
   e.kick={at:age,x:vx*a,y:push*(uy+ux*spin+.23),z:-vx*b};
  }
 }
 // Small detached sparks scatter on either side of the moving fingertip.
 const rand=f.random;
 f.carry+=len*strength*246;
 const count=Math.min(32,Math.floor(f.carry));f.carry-=Math.floor(f.carry);
 for(let i=0;i<count;i++){
  const u=(i+rand())/count,d=9+rand()*13,side=(rand()-.5)*.068;
  const sx=x0+dx*u-uy*side,sy=y0+dy*u+ux*side;
  const right=sx*d/f.lens,up=sy*d*q/f.lens,forward=(d-up*p)/q;
  if(f.y+up<.15)continue;
  const spread=(rand()-.5)*2.24,speed=(.37+rand())*strength;
  const vx=(ux*speed-uy*spread)*1.18;
  f.wake.push({x:f.x+a*right+b*forward,y:f.y+up,z:f.z+a*forward-b*right,
   vx:a*vx,vy:(uy*speed+ux*spread)*1.16+.49,vz:-b*vx+.36*rand(),t:ticks,
   tint:colors[Math.floor(rand()*colors.length)],life:.38+.46*rand(),size:.43+.92*rand()});
 }
 if(f.wake.length>220)f.wake.splice(0,f.wake.length-220);
}
function projectBay(){
 const f=flight,l=f.weight,b=sin(f.yaw),a=cos(f.yaw),p=sin(f.pitch),q=cos(f.pitch),lens=f.lens;
 function project(x,y,z){
  const dx=x-f.x,dy=y-f.y,dz=z-f.z;
  const depth=(dz*a+dx*b)*q+dy*p;
  if(depth<.11)return null;
  const m=lens/depth,X=(dx*a-dz*b)*m,Y=dy*m/q;
  if(Math.abs(X)>ratio*.92||Math.abs(Y)>1.08)return null;
  return {x:X,y:Y,m,depth};
 }
 function segment(A,B,r,col,energy){
  if(A&&B)emit(A.x,A.y,B.x,B.y,r,col,energy*l);
 }
 function flare(P,r,col,power){
  if(!P)return;
  dot(P.x,P.y,r,col,power*l);dot(P.x,P.y,5*r,col,.095*power*l);
 }
 // Focus at eight metres. Nearer emitters spread their energy over a larger disc.
 function emberLight(head,tail,width,tint,power){
  const coc=clip(89*(1/head.depth-1/8),0,34);
  const softness=ease(coc/Math.max(width*1.45,3));
  if(softness<1){
   segment(head,tail,width*.91,tint,power*(1-softness));
   flare(head,width,tint,power*(1-softness)*1.7);
  }
  if(softness>0){
   const w=Math.hypot(width,coc),k=Math.min(1,1.83*width/w);
   const end=tail||head;
   const reach=Math.min(.58,.00091*w/(.0001+Math.hypot(head.x-end.x,head.y-end.y)));
   emit(head.x,head.y,mix(head.x,end.x,reach),mix(head.y,end.y,reach),4096+w,tint,l*power*softness*k*.96);
   dot(head.x,head.y,2.42*w,tint,l*power*softness*k*.16);
  }
 }
 // Sparse navigation lamps. Each has a fixed position on the water.
 for(const row of f.rows){
  const i=row.z/4;
  if(i%5!==1||row.z>98)continue;
  const x=row.x+(i%2?-1:1)*(5+1.27*sin(i*32)),col=i%2?red:celadon;
  const tip=project(x,.61+.054*sin(row.z+ticks*3),row.z);
  const fade=ease((61-row.z+f.z)/24)*ease((102-row.z)/40);
  if(tip){
   const r=clip(34*tip.m,1.36,6.4);
   segment(tip,project(x,0,row.z),r*.52,ice,.19*fade);
   flare(tip,r,col,3.7*fade);
  }
 }
 if(!spanPassed){
  const fade=ease((l-.5)/.48);
  for(let i=-8;i<=8;i++){
   const u=i*4;
   const lamp=project(u,9.05,deckZ-2.41);
   if(lamp)flare(lamp,clip(47*lamp.m,1.42,5.4),pearl,3.6*fade);
  }
  for(const x of [-11,11])flare(project(x,18.78,deckZ-2.64),3.1,red,2.8*fade);
 }
 // Fixed explosion centres. After ignition each shell has an outer layer, a
 // slower core and ribbons of cooling sparks drawn in the same world space.
 for(const bloom of f.bursts){
  const age=ticks-bloom.start,energy=(bloom.side?.81:1)*(1-f.tunnel);
  const {x,y,z,palette}=bloom;
  if(energy<.004)continue;
  function rocket(t){
   const v=clip(1+t/.57);
   return project(x+1.54*(1-v),.24+(y-.24)*v*(1.45-.45*v),z+.84*(1-v));
  }
  if(age<.18){
   let nose=rocket(Math.min(0,age));
   if(age<0)flare(nose,3.96,pearl,energy*3.2);
   for(let i=1;i<=23;i++){
    const next=rocket(age-.012*i);
    segment(nose,next,2.43-.083*i,honey,energy*(1-i/24)*1.38*ease((.18-age)*6));
    nose=next;
   }
  }
  if(age<0)continue;
  const flash=energy*exp(-age*10);
  const core=project(x,y,z);
  flare(core,35,pearl,flash*2.31);
  if(core)dot(core.x,core.y,-clip(core.m*(4710+8400*age),40,340),palette[0],l*flash*.44);
  for(let j=0;j<21;j++){
   const radius=(.66+.32*sin(j*39))*bloom.radius*(1-exp(-1.57*age));
   const smoke=project(x+radius*sin(j*13)+age*.69,y+radius*cos(j*21)-.8*age*age,z+radius*sin(j*5));
   if(smoke)dot(smoke.x,smoke.y,-clip(smoke.m*(1560+age*2750),16,340),
    j%4?palette[0]:ice,l*energy*(.067+.052*sin(j*11))*exp(-age*1.12));
  }
  for(const ember of bloom.particles){
   const u=age,life=ease((ember.life-u)/.69);
   if(!life)continue;
   function pos(t,shutter=0){
    const r=1-exp(-1.74*t);
    const kick=ember.kick;
    const drift=kick&&t>kick.at?1-exp(-5*(t-kick.at)):0;
    const px=x+.46*t+ember.x*r+(drift?kick.x*drift:0);
    const py=y-1.8*t*t+ember.y*r+(drift?kick.y*drift:0);
    const pz=z+ember.z*r+(drift?kick.z*drift:0);
    if(py<.09)return null;
    return project(px+shutter*f.speed*b,py+shutter*f.climb,pz+shutter*f.speed*a);
   }
   const head=pos(u);
   if(!head&&u<.35)continue;
   const strength=life*energy*ember.size*(.81+.27*sin(u*14+ember.phase)+.18*cos(u*29+3*ember.phase));
   const tint=ember.tint;
   const exposure=.013+.006*ember.size;
   if(head){
    const r=clip(head.m*32*ember.size,1.34,11);
    const prev=pos(Math.max(0,u-exposure*.5),exposure*.5);
    const glint=ember.kick?1+1.45*exp(-6*(u-ember.kick.at)):1;
    emberLight(head,prev,r,tint,strength*1.29*glint);
   }
   // Short crackling branches leave the main embers at staggered times.
   const delay=u-.53-.38*ember.size;
   if(bloom.crackle&&ember.phase<.86&&delay>0&&delay<.53){
    const k=1-exp(-4.8*delay),s=ember.phase*239,heat=strength*ease((.53-delay)/.38);
    const reach=1-exp(-1.74*u);
    for(let j=0;j<14;j++){
     const angle=j*2.4+s,depth=1-.15*j,r=Math.sqrt(1-depth*depth);
     const px=x+.46*u+ember.x*reach+1.42*k*r*cos(angle);
     const py=y+ember.y*reach-1.8*u*u+1.42*k*r*sin(angle);
     const pz=z+ember.z*reach+1.42*k*depth;
     if(py<.1)continue;
     const pt=project(px,py,pz);
     if(!pt)continue;
     const tail=project(px-.17*r*cos(angle)+.28*b,py-.17*r*sin(angle),pz-.17*depth+.28*a);
     emberLight(pt,tail,clip(22*pt.m,1.3,5),j%3?palette[1]:ice,heat*(.81+.56*cos(s+32*u+j*83)));
    }
   }
   let prev=head;
   for(let k=1;k<=9;k++){
    const t=u-ember.tail*(k/9)**1.51;
    const pt=pos(Math.max(0,t),exposure*(1-exp(-.83*k))),cool=1-k/10;
    if(pt&&prev){
     const w=clip(pt.m*23*ember.size,1.13,5.3)*(.18+.82*ease((pt.depth-1.2)/5));
     const thin=(bloom.willow?1:.82)*ease((pt.depth-1.7)/4.3),decay=1-.88*ease((u-.49)/.49)*ease((k-1)/3);
     segment(pt,prev,w*(.48+.56*cool),tint,strength*cool*(.36+.42*cool)*thin*decay);
     const flicker=sin(ember.phase*17+u*5+k*21);
     if(flicker>.27){
      const d=.0027*k*pt.m;
      dot(pt.x+d*cos(k+ember.phase),pt.y+d*sin(k+ember.phase),w*.94,k%3?tint:pearl,
          l*strength*cool*flicker*2.02);
     }
    }
    if(t<=0)break;
    prev=pt;
   }
  }
 }
 for(const e of f.wake){
  const age=ticks-e.t;
  function drifting(t,shutter){
   const k=1-exp(-3.9*t),y=e.y+e.vy*k-2.81*t*t;
   if(y<.12)return null;
   return project(e.x+e.vx*k+shutter*f.speed*b,y+shutter*f.climb,e.z+e.vz*k+shutter*f.speed*a);
  }
  const head=drifting(age,0);if(!head)continue;
  const tail=drifting(Math.max(0,age-.037),.012);
  const light=ease(age/.052)*ease((e.life-age)/.38)*(.92+.51*cos(e.x*61+age*27));
  emberLight(head,tail,clip(head.m*31*e.size,1.63,7.5),e.tint,1.86*light*e.size);
 }
 // Nested firework gates. Heads coasting out of the ring have their own depth.
 for(const gate of f.gates){
  const alpha=ease((ticks-gate.start)/.36)*f.tunnel*ease((60-gate.z+f.z)/22);
  if(alpha<.01)continue;
  const col=gate.i%3===0?lagoon:gate.i%3===1?gold:pearl;
  for(let j=0;j<244;j++){
   const a=TAU*j/244+gate.i*.17;
   const extent=.25+.84*(.5+.5*sin(j*25+gate.i))**2;
   const phase=(.09*j+ticks*1.2)%1;
   const point=(r,z)=>project(gate.x+r*cos(a),gate.y+r*sin(a)-.12*phase*phase,gate.z+z);
   const head=point(3.48+extent*phase,.35*sin(j*11)+phase*.29);
   if(!head)continue;
   const s=clip(head.m*25,1.16,5.2);
   const foot=point(3.47,0);
   segment(foot,head,.54*s,col,alpha*(1.2-phase));
   flare(head,s,col,(1.09-phase)*2.35*alpha);
   if(foot)dot(foot.x,foot.y,s,col,alpha*l*1.54);
   if(j%6===0){
    const z1=6.8*((ticks*.79+j*.37)%1);
    const trail=point(3.69,z1),tail=point(3.69,z1+1.2);
    segment(trail,tail,.92,col,alpha*.72);
    flare(trail,1.9,col,alpha*1.64);
   }
   const ember=point(3.49+extent*phase*.74+.05*cos(j*7),.26*cos(j)+.16);
   if(ember)dot(ember.x,ember.y,s*.77,ice,l*alpha*.9);
  }
 }
 // Fine embers are passed by the camera, not locked to the centre of the screen.
 const shutter=.024;
 for(const row of f.rows){
  const dz=row.z-f.z,fade=ease((43-dz)/21);
  if(!fade||dz<-5)continue;
  for(let i=0;i<39;i++){
   const seed=row.z*73.42+i*92.731;
   const x=row.x+9.4*sin(seed),y=.52+Math.abs(row.y+9.15*cos(seed*9.62)+.18*sin(ticks*3+seed));
   const z=row.z+3.97*sin(seed*2.3);
   const pt=project(x,y,z);if(!pt)continue;
   const energy=clip(pt.m*3.9,.038,1)*fade*(.44+.32*cos(seed+ticks*4))*clip(f.speed/16);
   const tail=project(x+shutter*f.speed*b,y+shutter*f.climb,z+shutter*f.speed*a);
   const col=i%4?pearl:ice;
   emberLight(pt,tail,clip(9*pt.m,1.25,4.3),col,energy*.81);
  }
 }
}
function trialAim(t){
 // The demo sends ordinary stick positions through the same controller as a fingertip.
 const route=[[0,.51,.59],[.73,.64,.764],[1.42,.597,.38],[2.65,.545,.272],
 [3.62,.30,.239],[4.97,.326,.204],[5.88,.458,.316],[6.87,.736,.389],
 [7.65,.672,.405],[8.71,.584,.327],[9.37,.314,.248],[10.44,.351,.264],
 [11.65,.559,.319],[12.74,.614,.331],[13.75,.527,.284]];
 let i=1;while(i<route.length-1&&t>route[i][0])i++;
 const a=route[i-1],b=route[i],k=ease((t-a[0])/(b[0]-a[0]));
 return {x:mix(a[1],b[1],k),y:mix(a[2],b[2],k)};
}