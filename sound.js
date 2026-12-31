const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const voices=new Set();
let airNoise;
function stopVoices(){
 for(const voice of voices)voice.stop();
 voices.clear();
}
function releaseVoices(t=ctx?.currentTime){
 if(!ctx)return;
 for(const src of voices){
  const gain=src.envelope;
  if(!gain)continue;
  src.envelope=null;
  if(src.when>=t){src.stop(t);continue}
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
  else{
   const level=gain.value;
   gain.cancelScheduledValues(t);gain.setValueAtTime(level,t);
  }
  gain.linearRampToValueAtTime(0,t+.26);src.stop(t+.27);
 }
}
function updateAudioFocus(){
 const track=soundLayers[0];
 if(track.source&&track.mix)track.mix.gain.setTargetAtTime(1-.73*backgroundDim,ctx.currentTime,.12);
}
// Generate the close impacts from pitched air noise and a descending bass transient.
function voice(t,seconds,from,to,level,pan,kind='sine',attack=.034,spatial=null){
 if(!ctx||!soundLayers[0].on)return;
 let src,head;
 if(kind==='air'){
  if(!airNoise||airNoise.sampleRate!==ctx.sampleRate){
   const rand=randomSource(183);
   airNoise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
   const data=airNoise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
  }
  src=ctx.createBufferSource();src.buffer=airNoise;src.loop=true;
  head=ctx.createBiquadFilter();head.type='bandpass';head.Q.value=.89;src.connect(head);
 }else{src=ctx.createOscillator();src.type=kind;head=src}
 head.frequency.setValueAtTime(from,t);head.frequency.exponentialRampToValueAtTime(to,t+seconds*.82);
 const gain=ctx.createGain();
 gain.gain.setValueAtTime(.00001,t);gain.gain.linearRampToValueAtTime(level,t+attack);
 gain.gain.exponentialRampToValueAtTime(.00001,t+seconds);
 head.connect(gain);
 if(spatial)gain.connect(spatial);
 else{
  const pos=ctx.createStereoPanner();pos.pan.value=clip(pan,-.92,.92);
  gain.connect(pos).connect(ctx.destination);
  if(take?.bus)pos.connect(take.bus);
 }
 src.when=t;src.envelope=gain.gain;voices.add(src);src.onended=()=>voices.delete(src);
 src.start(t);src.stop(t+seconds+.03);
}
function soundFlight(t=ctx?.currentTime){
 if(!ctx||!soundLayers[0].on)return;
 for(const i of [-1,1])voice(t+.16+i*.064,2.44,180,1100,.19,i*.39,'air',.97);
}
// Rotate the sound field with the listener. Web Audio looks down -Z.
function moveSound(f,s,t=ctx?.currentTime){
 if(!ctx||!soundLayers[0].on)return;
 const {node,filter}=s.audio;
 const rel=relativeToPilot(f,s),c=cos(f.bank),b=sin(f.bank);
 const behind=clip(-rel.forward/10);
 const cutoff=clip(16200/(1+.037*rel.distance)*(1-.67*behind),1600,16500);
 const set=(param,value)=>param.setTargetAtTime(value,t,.022);
 set(node.positionX,c*rel.right-b*rel.up);
 set(node.positionY,b*rel.right+c*rel.up);
 set(node.positionZ,-rel.forward);
 set(filter.frequency,cutoff);
}
function soundPass(f,s,t=ctx?.currentTime){
 if(!ctx||!soundLayers[0].on)return;
 const node=ctx.createPanner(),filter=ctx.createBiquadFilter();
 node.panningModel='HRTF';node.distanceModel='inverse';
 node.refDistance=7;node.rolloffFactor=.52;node.maxDistance=180;
 filter.type='lowpass';filter.Q.value=-3;
 filter.connect(node).connect(ctx.destination);
 if(take?.bus)node.connect(take.bus);
 s.audio={node,filter};
 const rel=relativeToPilot(f,s),delay=rel.distance/343;
 const hit=t+delay,m=s.side?.75:1;
 voice(hit,1.16,139,36,.24*m,0,'sine',.017,filter);
 voice(hit,1.43,1480,134,1.14*m,0,'air',.011,filter);
 voice(hit+.016,.51,3820,646,.48*m,0,'air',.016,filter);
 // A dim return off the opposite shore follows the direct sound.
 voice(hit+.215,1.3,502,122,.135*m,clip(-rel.right*.041,-.84,.84),'air',.106);
 if(!s.side){
  const pass=clip(rel.forward/Math.max(10,f.speed),.75,1.49);
  voice(t+pass-.65,1.27,540,2730,.36,0,'air',.49,filter);
  voice(t+pass-.13,.94,2310,220,.42,0,'air',.13,filter);
  const rand=randomSource(77+f.serial);
  for(let i=0;i<14;i++)voice(t+pass-.34+rand()*.76,.11+rand()*.12,2280+rand()*4650,563,.04+.118*rand(),0,'air',.003,filter);
 }
}
function powerAudio(p,t=ctx?.currentTime){
 if(!ctx||!soundLayers[0].on)return;
 const at=t+p.delay,pan=(p.x-.5)*1.7;
 if(p.name==='hole'){
  voice(t,1.7,58,148,.086,0,'sine',1.23);voice(t,1.57,182,2610,.245,0,'air',1.22);
 }else{
  voice(t,p.delay+.38,535,2630,.17,pan-.16,'air',p.delay*.645);
  voice(t,p.delay+.18,285,1334,.03,pan+.19,'sine',p.delay*.51);
 }
 const hit=(start,x,m)=>{
  voice(start,.87,119,35,.208*m,x,'sine',.014);
  voice(start,1.3,310,72,.82*m,x,'air',.015);
  voice(start,.33,3040,110,.29*m,x,'air',.006);
  voice(start+.15,1.23,704,140,.22*m,-x*.47,'air',.094);
 };
 hit(at+.028,pan,p.name==='meteor'?.23:.93);
 for(let i=1;i<p.shots.length;i++){
  const shot=p.shots[i];
  if(i%2===1||p.name==='pinch')hit(at+.04+shot.lag,shot.x*1.82-.91,p.name==='pinch'?.47:.226);
 }
 if(p.name==='finale'){
  hit(at+1.9,0,.84);
  voice(at+1.54,2.82,3300,770,.19,.13,'air',.57);
 }
 if(p.name==='year')hit(at+2.81,0,.69);
 if(p.name==='heart'||p.name==='meteor'){
  for(let i=0;i<6;i++)voice(at+.21+i*.158,.76,[1318,1174,988,880,784,659][i],520,.012,cos(i)*.57);
 }
}