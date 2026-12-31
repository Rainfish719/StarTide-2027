const pearl=[1,.83,.54], honey=[1,.50,.16], amber=[1,.31,.062], gold=[1,.615,.32], pink=[1,.10,.34], red=[1,.035,.085], celadon=[.41,1,.637], ice=[.84,.94,1];
let sequence=[], touches=[];
const stone=(a,b,v)=>[mix(a[0],b[0],v),mix(a[1],b[1],v),mix(a[2],b[2],v)];
function shell(t,x,y,r,color,kind,seed,from=x,dur=1.04){
 const rand=randomSource(seed),willow=kind==='willow',fan=kind==='fan',palm=kind==='palm',crown=kind==='crown';
 const depth=.79+.50*rand(),stars=[];
 const N=Math.round(fan?20:palm?51:crown?95:willow?Math.min(190,99+375*r):Math.min(333,116+853*r));
 const jitter=rand()*TAU;
 for(let j=0;j<N;j++){
  const inner=(!willow&&!fan&&!palm&&j%5===1);
  const a=j*2.399963+jitter+.11*(rand()-.5);
  const z=fan?(rand()-.5)*.25:(j+rand())*2/N-1;
  const l=Math.sqrt(1-z*z);
  const len=r*(inner?.58+.16*rand():.874+.18*rand())*(fan?.82+.26*rand():1);
  const angle=fan?((j+.5)/N-.5)*1.79:(palm?((j+.5)/N-.5)*2.89:a);
  let vx=len*l*sin(angle),vy=len*l*cos(angle);
  if(willow){vy=len*(.17+.83*l*cos(angle));vx*=1.1}
  if(palm){vx*=1.48;vy*=1.12}
  let shade=stone(color,pearl,rand()*(inner?.48:.205));
  if(willow)shade=stone(honey,pearl,rand()*.55);
  if(crown)shade=stone(gold,pearl,rand()*.48);
  const grav=(willow?.142:palm?.115:fan?.055:crown?.063:.046)*(.84+.40*rand())*(.35+.65*scale);
  const lenLife=(fan?1.0:palm?1.49:crown?1.63:willow?2.56:1.8)*(.81+rand()*.36)*(inner?.88:1.);
  stars.push({vx,vy,vz:len*z*.73,k:(willow?1.72:fan?1.2:palm?1.41:2.10)*(.90+.25*rand()),grav,
    lag:rand()*.037,life:lenLife,tail:(willow?1.15:crown?.59:fan?.465:palm?.78:.527)*(.72+rand()*.59),
    w:(fan?2.0:palm?1.2:willow?.98:.98)*(.77+.48*rand()),warm:rand(),
    tint:shade,power:(.48+rand()*.85)*(inner?.88:1),phase:rand()*640.,
    scatter:(willow||crown||palm||fan)?1:rand()>.63?.76:.24});
 }
 const vapor=stone(color,[.82,.8,.86],.53);
 const embers=Array.from({length:102},()=>[rand(),rand()-.5,rand()]);
 return {t,x,y,r,color,depth,from,dur,willow,fan,palm,crown,stars,vapor,embers,seed};
}
function score(){
 sequence=[];touches=[];
 let seed=1404;
 function burst(t,x,y,r,col,type='',base=x,dur=1.04){
   const X=.5+(x-.5)*(portrait?.913:1.026);
   const lift=portrait&&!['fan','palm'].includes(type)?.079+(y-.25)*.29:0;
   const large=t<11.4?(type==='fan'?1.11:type==='willow'?1.244:1.305):1.152;
   const s=shell(t,(X-.5)*unitX,y+lift,r*scale*large,col,type,seed++,unitX*(base-.5),dur);
   const cam=flightFrame(t+.61);
   // Position the salvo in physical space for the camera's planned fly-past.
   s.focusZ=cam.flightZ;
   s.aim=cam.pan;
   sequence.push(s);
 }
 // High staggered peonies and their lower satellite bursts.
 burst(1.60,.441,.31,.139,pearl,'',.42,1.05);
 burst(1.94,.625,.233,.119,pink,'',.57,.93);
 burst(2.24,.326,.198,.124,honey,'',.386,.91);
 burst(2.54,.496,.376,.216,celadon,'',.48,1.23);
 burst(2.57,.496,.376,.136,pearl,'',.48,1.23);
 burst(2.86,.682,.302,.157,red,'',.603,1.11);
 burst(3.03,.557,.196,.093,pearl,'',.544,.9);
 burst(3.28,.265,.254,.147,pink,'',.346,.92);
 burst(3.76,.722,.16,.095,honey,'',.678,.88);
 burst(3.89,.402,.149,.084,amber,'',.452,.82);
 burst(4.09,.535,.316,.163,pearl,'',.55,1.11);
 // Long-lived kamuro trails over a red fan.
 burst(6.72,.517,.388,.242,gold,'willow',.513,1.26);
 burst(7.09,.333,.233,.155,pink,'',.424,.98);
 burst(7.21,.682,.23,.155,red,'',.6,1.03);
 burst(7.48,.486,.246,.161,red,'',.497,1.05);
 burst(7.69,.333,.239,.145,pearl,'willow',.41,1.14);
 burst(7.78,.682,.237,.145,pearl,'willow',.613,1.14);
 for(let i=-2;i<=2;i++){
  burst(7.56+Math.abs(i)*.104,.516+.024*i,.032,.227-Math.abs(i)*.026,i%2?red:pink,'fan',.505+.023*i,0);
 }
 burst(8.70,.508,.355,.222,honey,'willow',.516,1.24);
 burst(9.09,.409,.192,.133,pink,'',.44,.89);
 burst(9.19,.599,.19,.13,red,'',.573,.89);
 burst(9.42,.51,.23,.103,pearl,'',.511,.84);
 // Crossing comets and timed volleys over the span.
 const middle=portrait?.488:.483;
 for(let i=-3;i<=3;i++){
  if(portrait&&Math.abs(i)===3)continue;
  const x=middle+i*(portrait?.149:.096);
  burst(11.78+Math.abs(i)*.153,x,.011,.147-Math.abs(i)*.009,gold,'palm',x,0);
  burst(12.38+Math.abs(i)*.13,x,.26+.039*cos(i*1.7),.115,honey,'crown',x-.015*i,.91);
 }
 for(let i=-4;i<=4;i++){
  if(portrait&&Math.abs(i)>2)continue;
  const x=middle+(portrait?.151:.079)*i;
  burst(13.5+(i+4)*.085,x,.054,.148,gold,'palm',x,0);
  burst(14.09+(i+4)*.057,x,.301+.106*(1.-Math.abs(i)*.22),.144-.008*Math.abs(i),gold,'crown',x-.012*i,.95);
 }
 for(let i=-3;i<=3;i++) {
  if(portrait&&Math.abs(i)===3)continue;
  const x=middle+(portrait?.146:.096)*i;
  burst(14.62+.026*Math.abs(i),x,.018,.16,pearl,'palm',x,0);
  burst(14.92+.055*Math.abs(i),x,.265+.048*cos(i*1.41),.151-.011*Math.abs(i),gold,'willow',x-.022*i,1.04);
 }
 burst(15.04,middle,.381,.197,pearl,'crown',middle,1.1);
 // Secondary volleys pass from the wings to the middle.
 burst(1.20,.294,.173,.092,honey,'',.328,.74);
 burst(1.78,.740,.241,.138,celadon,'',.71,.93);
 burst(2.27,.222,.334,.135,red,'',.26,1.02);
 burst(2.82,.790,.168,.093,pearl,'',.737,.91);
 burst(3.42,.389,.371,.117,pink,'',.33,1.08);
 burst(4.10,.625,.269,.127,celadon,'',.575,1.14);
 burst(4.61,.27,.206,.129,gold,'crown',.322,.87);
 burst(4.79,.691,.232,.14,red,'',.64,.98);
 burst(5.70,.487,.181,.118,gold,'crown',.48,.85);
 burst(6.31,.275,.171,.109,red,'',.355,1.07);
 burst(6.48,.738,.184,.115,pink,'',.654,1.11);
 burst(7.07,.512,.408,.156,pearl,'crown',.52,1.10);
 burst(8.39,.228,.192,.105,red,'',.304,1.04);
 burst(8.48,.789,.195,.096,pink,'',.717,.97);
 burst(9.78,.286,.348,.135,gold,'willow',.34,1.13);
 burst(9.91,.712,.332,.129,gold,'willow',.658,1.04);
 burst(10.33,.505,.255,.179,red,'',.497,1.16);
 for(let j=-1;j<=1;j++){
  const x=.5+.188*j;
  burst(11.5+Math.abs(j)*.15,x,.322-Math.abs(j)*.125,.128,pearl,'crown',x-.044*j,1.14);
  burst(13.34+.12*Math.abs(j),x,.367-.041*Math.abs(j),.152,gold,'willow',x,.97);
  burst(15.80+.122*Math.abs(j),x,.182+.049*Math.abs(j),.12,gold,'crown',x,.76);
 }
}

function launch(e,t,cam){
 if(t< -e.dur||t>3.43)return;
 const {depth,from,dur,willow,fan,crown,palm,stars,vapor,embers}=e;
 const focus=e.focusZ??cam.flightZ;
 const z=depth+focus-cam.flightZ;
 const shift=(cam.pan-(e.aim??cam.pan)*.68)*(.56+.48/depth);
 const zoom=cam.handZoom*(depth/z)*(1.047+(.99-depth)*.109);
 const cx=e.x*zoom+shift,cy=e.y*zoom;
 const r=e.r*zoom;
 if(dur>.01&&t<.39){
  const u=(t+dur)/dur;
  const path=v=>v*(1.56-.56*v);
  const fx=(from*zoom+shift),rise=path(Math.min(1,u));
  const px=mix(fx,cx,rise),py=cy*rise;
  if(t<0){
   emit(px,py,mix(fx,cx,path(u-.027)),cy*path(u-.027),1.35,pearl,2.5);
   dot(px,py,3.05,pearl,4.25);dot(px,py,12,honey,.59);
   dot(px,py,41,gold,.102);
  }
  for(const q of embers){
    const lag=q[0]*.48;
    const at=u-lag/dur;if(at<0||at>1)continue;
    const ax=mix(fx,cx,path(at))+q[1]*lag*.019;
    const ay=cy*path(at)-lag*lag*.018;
    emit(ax,ay,ax,ay+.0019*(1-lag),.74+q[2]*.58,honey,(1.-lag*2)**2*(.4+1.25*q[2]));
  }
  const tip=Math.min(1,u);
  for(let j=1;j<10;j++){
   const v=j/10;if(v>tip)break;
   dot(mix(fx,cx,path(v))+(u-v)*.016,cy*path(v),18+17*(u-v),vapor,.031*exp(-2.3*(u-v)));
  }
 }
 if(t<0)return;
 const fade=e.focusZ==null?1:ease((18-timeline)/.6)*(e.seed%3===0?1:ease((.91-backgroundDim)*5));
 lightBurst(cx,cy,r,e.color,t,(1-backgroundDim)*fade);
 crackle(e,t,cx,cy,zoom);
 const f=exp(-t*12.6);
 const reach=1-exp(-1.88*t);
 const mist=(.75*exp(-t*1.17)+.32*exp(-1.68*(t-1.0)**2))*ease((3.4-t)/1.3);
 const strength=willow?.76:crown?.53:fan||palm?.31:.81;
 dot(cx+.025*t,cy+.014*t,-(80+r*1460*reach),vapor,(.122*mist+.34*f)*strength);
 for(let i=0;i<5;i++){
  const a=TAU*(.2*i+.075*e.seed);
  dot(cx+.026*t+r*.69*cos(a)*reach,cy+r*.49*sin(a)*reach+.006*t,-r*780*(.37+reach),vapor,.051*mist*strength);
 }
 if(t<.31){
  dot(cx,cy,75,pearl,1.05*f*strength);dot(cx,cy,13,ice,6.1*f*strength);
  dot(cx,cy,282,vapor,.175*f*strength);
  const shoot=e.fan||e.palm?6:19;
  for(let j=0;j<shoot;j++){
   const a=j*2.39996+e.seed;
   const radius=r*(.28+.33*sin(a*4.8))*(1.-exp(-9*t));
   const dx=sin(a)*radius,dy=cos(a)*radius;
   emit(cx+.17*dx,cy+.17*dy,cx+dx,cy+dy,1.34,pearl,3.2*strength*f);
  }
 }
 for(let j=0;j<stars.length;j++){
   const s=stars[j],age=t-s.lag;
   if(age<0||age>s.life+.28)continue;
   const burn=age/s.life;
   const fade=ease((1.08-burn)*3.7);
   const pulse=.72+.28*sin(s.phase+age*16)*sin(s.phase*.47+age*31);
   const light=s.power*fade*(.81+.19*pulse)*(e.t>11.5&&portrait?.628:willow?1.16:fan?1.35:1.02);
   const drag=s.k,phase=s.phase;
   const length=Math.min(age,s.tail*(.52+.78*ease(age*1.32)));
   const parts=Math.min(willow?25:palm?17:12,3+Math.floor(31*length));
   let x=0,y=0;
   for(let k=0;k<=parts;k++){
    const m=k/parts,lt=age-m*length;
    const velocity=(1.-exp(-lt*drag));
    const localZoom=zoom/(1.+s.vz*velocity/z);
    const gravity=s.grav*(lt-velocity/drag);
    const wind=lt*lt*.005;
    const nx=cx+(s.vx*velocity+wind+.0016*sin(phase+lt*6.3)*velocity)*localZoom;
    const ny=cy+(s.vy*velocity-gravity+.0012*sin(phase+lt*6.7)*velocity)*localZoom;
    if(k===0){
     const flicker=(.99+.26*pulse)*(1.+(.62*ease((burn-.28)*3.8))*sin(phase*.28+age*35.));
     const intensity=light*flicker;
     const sz=(1.37+s.w*.91)*(willow?.89:1.0);
     dot(nx,ny,sz,s.tint,intensity*(willow?2.08:2.48));
     dot(nx,ny,sz*3.15,s.tint,intensity*.194);
     if(s.warm>.70)dot(nx,ny,sz*6.84,s.tint,intensity*.045);
    }else{
     const value=(willow?.91:crown?.63:palm?.74:.722)*light;
     emit(x,y,nx,ny,s.w*(1.16-.48*m),s.tint,value*(1.0-m*.85));
     const tick=sin(phase+Math.floor(lt*58.)*13.823);
     if(tick>.04&&s.scatter>.5){
      const ash=m*(willow?.0049:.0033)*reach;
      const px=nx+tick*ash*cos(phase+lt*31.);
      const py=ny+ash*(sin(phase+lt*31.)-1.35*m);
      dot(px,py,.64+tick*.66,willow||crown?pearl:s.tint,light*s.scatter*tick*tick*(1.42-.58*m));
     }
    }
    x=nx;y=ny;
   }
 }
}

// Split stars fire as a delayed, small second sphere from a few large shells.
function crackle(e,t,cx,cy,z){
 if(t<.51||t>1.96||e.fan||e.palm||e.r<.107*scale||e.crown)return;
 const N=e.willow?14:9;
 for(let i=0;i<N;i++){
  const s=e.stars[(i*31+7)%e.stars.length];
  const start=.69+.327*(.5+.5*sin(s.phase*22.));
  const age=t-start;
  if(age<0||age>.77)continue;
  const p=1.-exp(-s.k*start);
  const x=cx+z*(s.vx*p+age*s.vx*.27+.005*t*t);
  const y=cy+z*(s.vy*p-s.grav*(start-p/s.k)+age*(s.vy*.28-s.grav*.85)-age*age*.045);
  const fade=ease(1-age/.77);
  const shade=e.willow?pearl:stone(e.color,pearl,.642);
  dot(x,y,14,shade,.43*fade*exp(-11*age));
  for(let j=0;j<10;j++){
   const a=s.phase+2.4*j;
   const len=(.012+.022*(.5+.5*cos(a*4.7)))*z*scale;
   const r=len*(1.-exp(-age*5.8)),rx=sin(a)*r,ry=cos(a)*r;
   const l=(.65+.55*cos(a*6+age*31))*fade;
   emit(x+rx,y+ry,x+rx*.75,y+ry*.75,.9,shade,.54*l);
   dot(x+rx,y+ry,1.46,shade,l*1.72);
  }
 }
}
// Close comets and burning fragments follow world trajectories past the camera.
const passes=[[.20,-1,.34],[1.38,1,.27],[4.52,-1,.21],[5.06,1,.35],[6.24,-1,.28],[9.77,1,.28],[10.36,-1,.30],[11.43,1,.24],[13.01,-1,.27],[15.43,1,.34]];
function flyBy(time,cam){
 const multiplier=portrait?.59:1;
 for(const [start,side,bias] of passes){
  const t=time-start;
  if(t<0||t>1.36)continue;
  let prevX=0,prevY=0;
  for(let j=0;j<67;j++){
   const u=t-j*.0067;if(u<0)break;
   const d=1.26-.923*t+.057*(t-u);
   if(d<.09)break;
   const lens=1/d;
   const x=unitX*(side*(bias+.026*sin(u*4.+start))*lens+cam.pan*.235);
   const y=(.446*u-.126*u*u)*lens*(portrait?.774:1);
   if(Math.abs(x)>ratio*.647||y>.96)break;
   if(j===0&&u<.972){
    dot(x,y,3.8*lens*multiplier,pearl,2.65);
    dot(x,y,19*lens*multiplier,honey,.59);
    dot(x,y,48*lens*multiplier,gold,.061);
   }else if(j>0){
    const ratioBurn=1-j/67;
    const hot=ratioBurn*ratioBurn*ease((.98-u)*7.2);
    emit(prevX,prevY,x,y,1.33*lens*multiplier,gold,hot*1.57);
    const drift=.00062*j*lens;
    const x1=x+drift*.45*sin(j*2.9+start);
    dot(x1,y-drift*.84,lens*1.64*multiplier,honey,hot*(.61+.52*sin(j*3.6)));
   }
   prevX=x;prevY=y;
  }
 }
 // Wind carries incandescent ash outward through the near field.
 for(let i=0;i<106;i++){
   const t=(time+.215*i)%2.42;
   const seed=i*236.7541,a=i*138.508;
   const active=ease((time-1.8)*1.3)*ease((17.94-time)*1.43);
   const hot=active*ease((2.3-t)*2.7)*ease(t*1.5);
   if(hot<.007)continue;
   const z=1.36-.484*t;
   const worldX=unitX*.788*sin(a)+.163*sin(seed)-cam.flightX*.51;
   const worldY=.49*cos(seed*.164)+.15-.094*t-cam.flightY;
   const x=worldX/z,y=worldY/z;
   if(y<.01||y>.82||Math.abs(x)>.54*ratio)continue;
   const mag=(.41+.31*sin(seed+time*9))*hot;
   const radius=(.62+.42*cos(a*.3))*multiplier/z;
   const tint=i%4?gold:honey;
   emit(x,y,worldX/(z+.014),(worldY+.002)/(z+.014),radius,tint,mag);
   dot(x,y,4.2*radius,tint,.17*mag);
 }
}
