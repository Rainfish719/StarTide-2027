'use strict';
// Light coordinates are measured in screen heights above the unbanked horizon.
// The same light field reaches clouds, façades, bridge beams and wave crests.
const bayLight=`
uniform vec4 firePos[8],fireTint[8];
vec3 illumination(vec2 p, float narrow){
 vec3 c=vec3(0.);
 for(int i=0;i<8;i++){
  vec4 s=firePos[i];
  if(s.w==0.)break;
  vec2 d=(p-s.xy)*s.z;
  d.x*=narrow;
  c+=fireTint[i].rgb*(s.w*exp2(-dot(d,d)));
 }
 return c/(1.+.52*max(c.r,max(c.g,c.b)));
}
`;
const firePos=new Float32Array(32),fireTint=new Float32Array(32),sources=[];
function lightBurst(x,y,r,color,t,level){
 if(t<0||t>2.2||level<=0)return;
 const pulse=ease(t/.068)*(.87*exp(-t*4.86)+.54*exp(-t*1.46))*ease((2.2-t)*2);
 const energy=level*pulse*clip(r*5.8,.13,1.48);
 if(energy<.006)return;
 sources.push({x,y,r:.155+Math.min(r,.55)*.91+.045*ease(t/.6),color,energy});
}
function collectLights(cam){
 for(const p of powers){
  const age=ticks-p.t-p.delay;
  for(const s of p.shots){
   if(age<s.lag||age-s.lag>2.2)continue;
   const [x,y]=screenPlane(s.x,s.y,cam);
   lightBurst(x,y,s.r*scale,s.color,age-s.lag,remaining(p,ticks)*.84);
  }
 }
 for(const h of holds){
  if(h.mode!=='fist')continue;
  const [x,y]=screenPlane(.5+.48*((h.pose.pos?.x??.5)-.5),.377,cam);
  lightBurst(x,y,.21,stone(gold,orchid,ease((h.pose.focus-.6)/.23)),.16,.5*h.gain*h.pose.charge);
 }
 for(const s of flight.bursts){
  const age=ticks-s.start;
  if(age<0||age>2.2)continue;
  const rel=relativeToPilot(flight,s);
  const radius=s.radius*(1-exp(-1.74*age));
  // A burst surrounds the camera for part of the flight. Integrate over its
  // projected extent to avoid a singular point of light as it passes overhead.
  const m=cam.lens/Math.hypot(rel.forward,Math.max(5,radius));
  const energy=cam.drive*(1-flight.tunnel)*(s.side?.78:1.72)*ease((rel.forward+16)/17);
  lightBurst(rel.right*m,rel.up*m+.5-cam.sea,s.radius*m,s.palette[0],age,energy);
 }
 firePos.fill(0);fireTint.fill(0);
 sources.sort((a,b)=>b.energy-a.energy);
 for(let i=0;i<Math.min(8,sources.length);i++){
  const v=sources[i],k=4*i;
  firePos[k]=v.x;firePos[k+1]=v.y;firePos[k+2]=1/v.r;firePos[k+3]=v.energy;
  fireTint.set(v.color,k);
 }
 cam.firePos=firePos;cam.fireTint=fireTint;
}