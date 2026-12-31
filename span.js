// The camera passes one fixed span. The two shorelines are much further away.
const deckZ=28;
let spanPassed=false,drawSpan,spanVAO,vertexCount;
function makeSpan(){
 const vertices=[];
 function beam(x0,y0,x1,y1,z,width,depth,color){
  const dx=x1-x0,dy=y1-y0,r=width*.5/Math.hypot(dx,dy),nx=-r*dy,ny=r*dx;
  const plane=d=>[[x0-nx,y0-ny,d],[x1-nx,y1-ny,d],[x1+nx,y1+ny,d],[x0+nx,y0+ny,d]];
  const [a,b,c,d]=plane(z-depth*.5),[e,f,g,h]=plane(z+depth*.5);
  function face(u,v,w,t,k){
   for(const p of [u,v,w,u,w,t])vertices.push(...p,color[0]*k,color[1]*k,color[2]*k);
  }
  face(a,b,c,d,1);face(e,f,g,h,.65);
  face(a,e,f,b,.25);face(c,g,h,d,1.18);
  face(a,d,h,e,.48);face(b,c,g,f,.43);
 }
 const steel=[.067,.117,.164],shadow=[.027,.049,.082],blue=[.29,.61,.96],brass=[2.31,1.13,.32];
 const cross=(y,z,w,d,c)=>beam(-90,y,90,y,z,w,d,c);
 cross(7.18,deckZ,.76,5.4,steel);
 for(const dz of [-2.52,-1.29,0,1.29,2.52])cross(6.73,deckZ+dz,.24,.25,shadow);
 for(let i=-40;i<=40;i++){
  const x=i*1.5;
  beam(x,6.5,x,6.94,deckZ,.185,5.2,steel);
  if(i%3===0)beam(x-.32,6.5,x+.32,6.5,deckZ,.048,.08,brass);
 }
 for(const side of [-1,1]){
  const z=deckZ+side*2.71;
  cross(7.49,z,.12,.22,blue);
  cross(7.95,z,.058,.076,steel);
  cross(7.09,z,.036,.132,brass);
  for(const x of [-34,-11,11,34]){
   beam(x,0,x,6.9,z-side*.34,1.28,1.29,steel);
   beam(x,.12,x,1.19,z-side*.34,1.77,1.71,shadow);
   beam(x-1.32,6.19,x+1.32,6.19,z-side*.34,.72,1.64,steel);
   for(const i of [-1,1]){
    beam(x+i*.52,.21,x+i*.52,6.42,z-side*.34,.072,1.36,blue);
    beam(x+i*.24,7.44,x+i*.24,18.7,z,.29,.56,steel);
    beam(x+i*.36,7.48,x+i*.36,18.66,z,.06,.59,blue);
   }
   beam(x,18.64,x,18.87,z,.24,.35,[4.1,.08,.035]);
   for(let j=0;j<7;j++)beam(x-.33,9.1+1.4*j,x+.33,9.1+1.4*j,z,.22,.56,steel);
  }
  const sag=x=>8.68+9.72*((Math.abs(x)>11?Math.abs(x)-22.5:x)/(Math.abs(x)>11?11.5:11))**2;
  for(let i=-68;i<68;i++){
   const x=i*.5;
   beam(x,sag(x),x+.5,sag(x+.5),z,.085,.085,[.32,.47,.65]);
   if(i%2===0){
    beam(x,7.52,x,sag(x),z,.037,.045,steel);
    beam(x,7.46,x,7.84,z,.085,.18,shadow);
   }
   if(i%3===0)beam(x-.046,sag(x),x+.046,sag(x),z,.093,.145,brass);
   if(i%8===0){
    beam(x,7.66,x,9.02,z-side*.23,.057,.057,steel);
    beam(x-.15,9.02,x+.15,9.02,z-side*.23,.091,.14,brass);
   }
  }
 }
 spanVAO=gl.createVertexArray();gl.bindVertexArray(spanVAO);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 vertexCount=vertices.length/6;
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i)}
 gl.bindVertexArray(null);
 drawSpan=program(`#version 300 es
 precision highp float;
 in vec3 tint;
 uniform float opacity;
 out vec4 frag;
 void main(){frag=vec4(tint,opacity);}`,`#version 300 es
 ${bayLight}
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 color;
 out vec3 tint;
 uniform vec2 track;
 uniform float bearing,skyTilt,altitude,lens,ratio;
 void main(){
  vec2 p=pos.xz-track;
  float right=dot(p,vec2(cos(bearing),-sin(bearing)));
  float fwd=dot(p,vec2(sin(bearing),cos(bearing)));
  float dy=pos.y-altitude;
  float up=dy*cos(skyTilt)-fwd*sin(skyTilt);
  float z=fwd*cos(skyTilt)+dy*sin(skyTilt);
  gl_Position=vec4(2.*lens*right/ratio,2.*lens*up,z-.10,z);
  vec2 screen=lens*vec2(right,up)/max(1.,z)+vec2(0.,lens*tan(skyTilt));
  vec3 fire=illumination(screen,1.);
  tint=(color+fire*(vec3(.086)+color*.86))*exp(-.008*max(0.,z));
 }`);
}
function renderSpan(base,vars){
 gl.bindFramebuffer(gl.FRAMEBUFFER,base.fb);
 if(!base.depth){
  base.depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,base.depth);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,base.depth);
 }
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.bindVertexArray(spanVAO);
 drawSpan(base,{...vars,opacity:ease((vars.drive-.44)/.53)*ease((deckZ+6-flight.z)/3)},{},-vertexCount);
 gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
}