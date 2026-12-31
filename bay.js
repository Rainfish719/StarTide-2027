'use strict';
const byId = id => document.getElementById(id);
const screenCanvas = byId('bay');
const gl = screenCanvas.getContext('webgl2',{alpha:false,antialias:false,premultipliedAlpha:false,depth:false,stencil:false,powerPreference:'high-performance'});
const clip=(a,l=0,h=1)=>Math.min(h,Math.max(l,a));
const ease=t=>clip(t)**2*(3-2*clip(t)), mix=(a,b,t)=>a+(b-a)*t;
const TAU=2*Math.PI, sin=Math.sin, cos=Math.cos, exp=Math.exp;
function randomSource(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const cycle=18;
const quad = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const header=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform vec2 size;
uniform float time,ratio,sea,pan,zoom;
uniform sampler2D grain;
float n(vec2 p){return texture(grain,p/256.).r;}
float cloud(vec2 p){
 return n(p)*.50+n(p*2.09+11.2)*.26+n(p*4.24)*.14+n(p*9.11)*.10;
}
float rand(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
`;
const skyFS=header+bayLight+`
uniform sampler2D town,bridge,galaxy;
uniform float bX,bW,stars,drive,skyHeading,lens,skyTilt,showSpan;
// Sky directions depend only on camera orientation, never its forward speed.
vec3 brightStars(vec2 p,float freq,float cut){
 vec2 grid=p*freq,id=floor(grid);
 float v=rand(id);
 if(v<cut)return vec3(0.);
 float k=rand(id-35.);
 vec2 offset=.12+.76*vec2(rand(id+7.),k);
 vec2 q=(fract(grid)-offset)*min(1250.,size.y)/freq;
 float t=(v-cut)/(1.-cut),s=t*t*t;
 float light=.85+.12*sin(91.*k+time*(.86+v*1.3))+.052*sin(71.*v+time*3.);
 float d=dot(q,q);
 float spot=exp(-d*(2.9-1.94*s))+.093*exp(-d*.108)*s;
 if(t>.944){
   vec2 a=abs(q);
   spot+=.075*exp(-.38*min(a.x,a.y)-.53*max(a.x,a.y))*exp(-2.2*min(a.x,a.y));
 }
 return mix(vec3(.49,.723,1.),vec3(1.,.80,.57),k*k)*light*(.23+1.34*s)*spot;
}
vec3 nightSky(vec2 p){
 float cp=cos(skyTilt),sp=sin(skyTilt);
 vec3 dir=normalize(vec3(p.x,p.y*cp,lens/cp-p.y*sp));
 float a=skyHeading+.11;
 dir.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*dir.xz;
 // Tilt the galactic equator diagonally across the upper third of the bay.
 dir.yz=mat2(.911,.412,-.412,.911)*dir.yz;
 dir.xy=mat2(.838,-.546,.546,.838)*dir.xy;
 vec2 angle=vec2(atan(dir.x,dir.z),asin(clamp(dir.y,-1.,1.)));
 vec2 texUV=.5+angle*vec2(.15915494,-.31830989);
 float logFlux=texture(galaxy,texUV,-.42).r;
 float cloudLevel=textureLod(galaxy,texUV,3.75).r;
 float flux=(exp2(11.59*logFlux)-1.)/512.;
 float body=(exp2(11.59*cloudLevel)-1.)/512.;
 float dust=max(0.,flux-.004);
 float warm=smoothstep(.025,.166,body);
 vec3 color=mix(vec3(.41,.64,1.),vec3(1.04,.833,.81),warm);
 vec3 belt=vec3(.009,.022,.049)*exp(-abs(angle.y)*3.9);
 belt+=color*(.31*body+.94*min(.218,dust));
 float spark=max(0.,flux-1.21*body-.012);
 float twinkle=.89+.104*sin(time*2.2+angle.x*741.+angle.y*624.);
 vec3 points=mix(vec3(.67,.791,1.),vec3(1.,.84,.64),warm*.69)*spark*1.83*twinkle;
 vec2 uvSky=angle*.789;
 points+=brightStars(uvSky,27.,.747)+.57*brightStars(uvSky+7.,64.,.78);
 return (belt+points)*smoothstep(.024,.193,p.y);
}
vec3 windows(vec2 p,float x,float w,float h,float offset){
 float u=(p.x-x)/w;
 float v=.73-p.y/h;
 vec3 building=texture(town,vec2(fract(offset+u*1.044),v),-1.08).rgb;
 float weight=smoothstep(.0,.055,u)*(1.-smoothstep(.94,1.,u))*smoothstep(.16,.38,v);
 return max(vec3(0.),building-.111)*weight;
}
void main(){
 vec2 p=vec2((uv.x-.5)*ratio,uv.y-sea);
 if(p.y<-.006){frag=vec4(0.);return;}
 float alt=max(p.y,0.);
 vec2 local=vec2(p.x-pan,alt)/zoom;
 float haze=exp(-100.*(alt-.089)*(alt-.089));
 float a=cloud(vec2((p.x-pan*.55)*2.35+time*.026,alt*12.-time*.012));
 float band=exp(-alt*7.6)*(.34+a*1.12);
 vec3 c = mix(vec3(.007,.017,.041),vec3(.0006,.002,.006),smoothstep(.0,.565,alt));
 c+=vec3(.006,.028,.049)*band+vec3(.001,.013,.022)*haze*(.38+a);
 c+=vec3(.083,.049,.018)*exp(-alt*41.)*(.45+a*.61);
 c+=vec3(.008,.014,.023)*smoothstep(.42,.92,a)*exp(-alt*2.5);
 // A distant bank, a nearer line of windows and the white span sit at different depths.
 if(alt>.016&&stars>.001){
  c+=nightSky(p)*stars;
  c+=vec3(.0031,.008,.021)*smoothstep(.0,.27,alt)*stars;
 }
 vec3 fire=illumination(p,1.);
 if(firePos[0].w>0.){
  vec2 cloudUV=vec2(4.1*(p.x-.57*pan)-time*.027,14.*alt+.012*time);
  float mist=cloud(cloudUV+vec2(a*1.63,a*.95));
  float edge=cloud(cloudUV*2.79+vec2(1.05,mist*.74));
  float ridge=smoothstep(.33,.78,.36*a+.46*mist+.18*edge);
  float layer=.22+.78*exp(-alt*2.81);
  c+=fire*(.017+.26*layer*ridge*(.59+.72*edge)+.082*exp(-alt*12.));
 }
 if(alt<.21){
  vec2 b=vec2(p.x-pan*.62,alt)/mix(1.,zoom,.53);
  vec3 farBank=windows(b,-1.46,1.05,.086,.38)+windows(b,.38,1.16,.073,.75);
  farBank+=windows(b,-.45,.90,.102,.18)*.72;
  c+=farBank*vec3(.42,.37,.314);
  vec3 lights=windows(local,-.96,.58,.153,.426);
  lights+=windows(local,-.048,.52,.211,.0);
  lights+=windows(local,.416,.692,.117,.782);
  lights+=windows(local,-1.50,.55,.126,.42);
  float dim=1.-.9*showSpan*(1.-drive)*(1.-smoothstep(.29,.54,abs((local.x-bX)/bW)));
  c+=lights*vec3(1.16,1.07,1.02)*dim;
  float wall=smoothstep(.009,.21,dot(lights+.46*farBank,vec3(.46,.42,.12)));
  c+=fire*(.38*wall+.72*lights+.37*farBank)*dim;
  vec2 tex=vec2(.5+(local.x-bX)/bW,.652-local.y/(bW*.6772));
  vec3 span=texture(bridge,tex,-.89).rgb;
  vec3 white=max(vec3(0.),span-vec3(.035,.082,.109));
  float mask=smoothstep(0.,.04,tex.x)*(1.-smoothstep(.96,1.,tex.x))*smoothstep(.27,.465,tex.y);
  c+=white*(vec3(1.12,1.08,1.02)+.72*fire)*mask*showSpan*(1.-smoothstep(.0,.78,drive));
  vec2 jet=vec2(local.x*296.,local.y*520.);
  float k=rand(vec2(floor(jet.x),44.1));
  float d=length(vec2(fract(jet.x)-.5,jet.y-.7-k*k*2.5));
  c+=mix(vec3(.94,.41,.13),vec3(.69,.87,.96),rand(vec2(floor(jet.x),37.)))*max(.0,1.-d*2.)*smoothstep(.42,.85,k)*(.63+.35*sin(k*300.+time*1.2));
 }
 frag=vec4(max(c,vec3(0.)),1.);
}`;
const blurFS=header+`
uniform sampler2D src;
uniform vec2 pixel;
void main(){
 vec2 d=pixel;
 vec3 c=texture(src,uv).rgb*4.;
 c+=texture(src,uv+d).rgb+texture(src,uv-d).rgb+
 texture(src,uv+vec2(d.x,-d.y)).rgb+texture(src,uv+vec2(-d.x,d.y)).rgb;
 c+=2.*(texture(src,uv+vec2(d.x,0.)).rgb+texture(src,uv-vec2(d.x,0.)).rgb+
 texture(src,uv+vec2(0.,d.y)).rgb+texture(src,uv-vec2(0.,d.y)).rgb);
 frag=vec4(c*.0625,1.);
}`;
const finishFS=header+bayLight+`
uniform sampler2D src,b1,b2,b3,b4,b5,b6;
uniform float roll,progress,drive,altitude,bearing,foreground,lens,skyTilt;
uniform vec2 track;
uniform float gravityWell,handScale;
vec3 scene(vec2 p){
 vec3 base=texture(src,p).rgb;
 vec3 spread=texture(b1,p).rgb*.34 + texture(b2,p).rgb*.34
 + texture(b3,p).rgb*.42 + texture(b4,p).rgb*.54
 + texture(b5,p).rgb*.55 + texture(b6,p).rgb*.45;
 vec3 glow=max(vec3(0.),spread-base*.115-vec3(.120,.169,.219));
 return base*1.065+glow*(.89/(1.+.235*max(glow.r,max(glow.g,glow.b))));
}
vec3 water(vec2 p,float h){
 float depth=.055+h;
 float x=(p.x-.5)*ratio;
 vec2 grid=vec2((x-pan*.58)*6.3/depth-pan*21.,11.7/depth+time*2.37+progress*6.);
 if(drive>.001){
  float span=altitude/((h+.002)*cos(skyTilt));
  float dist=span*lens/cos(skyTilt)-altitude*tan(skyTilt);
  vec2 waterPos=track+mat2(cos(bearing),-sin(bearing),sin(bearing),cos(bearing))*vec2(x*span,dist);
  grid=mix(grid,waterPos*vec2(1.72,4.3)+vec2(time*.83,-time*2.6),smoothstep(.12,.91,drive));
 }
 float tm=time*.74;
 float rip=n(grid+vec2(-tm,tm*2.05));
 float wave=n(grid*2.27+vec2(tm*1.8,-tm*2.9));
 float fleck=n(grid*vec2(6.4,4.1)-vec2(tm*1.2,tm*2.3));
 float broad=n(grid*vec2(.29,.22)+vec2(.25*tm,.64*tm));
 float sx=(rip-.5)*.31+(wave-.5)*.13+(fleck-.5)*.105+(broad-.5)*.27;
 float sy=(rip-.5)*.88+(wave-.5)*.9+(fleck-.5)*.32;
 float shear=mix(.019,.294,smoothstep(0.,.31,h));
 vec2 r=vec2(p.x+sx*shear/ratio,min(.996,sea+max(.001,h*(.53/max(.08,sea)+sy*.764)+sy*.014)));
 vec3 sky=texture(src,r).rgb;
 vec3 sh=texture(b1,r).rgb*.5+texture(b2,r).rgb*.58+texture(b3,r).rgb*.46;
 vec3 haz=texture(b4,r).rgb*.57+texture(b5,r).rgb*.77+texture(b6,r).rgb*.59;
 vec2 lightBand=vec2(clamp(r.x+sx*.024,0.,1.),sea+.236+.292*(h/sea)+.057*sy);
 vec3 spill=texture(b5,lightBand).rgb*.71+texture(b6,vec2(lightBand.x,sea+.254)).rgb*.78;
 vec3 bright=sky*.70+sh+haz*.75;
 float peak=max(.0,max(bright.r,max(bright.g,bright.b)));
 vec3 tint=mix(vec3(1.),vec3(.35)+.88*bright/max(vec3(.03),vec3(peak)),.54);
 bright*=tint;
 vec3 c=vec3(.003,.011,.025)*(.78+broad*.42)+vec3(.002,.009,.014)*rip*wave;
 float sparkle=.09+1.46*pow(.5*rip+.36*wave+.29*fleck,2.);
 c+=max(vec3(0.),bright-vec3(.009,.017,.031))*vec3(.603,.638,.684)*sparkle*exp(-3.68*h);
 c+=spill*.445*pow(max(.0,(.71*wave+1.02*fleck-.35)),2.6)*smoothstep(.0,.12,h);
 // Coloured highlights from the same flash, narrowed across the ripples.
 if(firePos[0].w>0.){
  vec2 mirror=vec2(x+sx*(.035+h*.51),.058+h*(.9+sy*.51));
  vec3 reflected=illumination(mirror,2.56+1.45*exp(-8.*h));
  float crest=smoothstep(.54,1.03,rip*.51+wave*.4+fleck*.27);
  c+=reflected*(.045+.71*crest*crest+.19*wave*broad)*exp(-2.58*h);
 }
 vec2 shore=vec2(r.x,sea+.015+wave*.035);
 vec3 streak=texture(b3,shore).rgb*.35+texture(b4,shore).rgb*.18;
 c+=streak*pow(max(0.,1.32*wave+.52*fleck-.46),3.)*1.20*exp(-h*5.3);
 return c;
}
void main(){
 vec2 xy=(uv-.5)*vec2(ratio,1.);
 float s=sin(roll),c=cos(roll);
 vec2 pos=.5+mat2(c,-s,s,c)*xy/vec2(ratio,1.)/(1.+.85*sqrt(s*s+.0008)*max(ratio,1./ratio)+.022);
 vec3 rgb=pos.y<sea? water(pos,sea-pos.y):scene(pos);
 if(foreground>.5&&pos.y<sea){
   rgb+=texture(src,pos).rgb+max(vec3(0.),texture(b1,pos).rgb*.64+texture(b2,pos).rgb*.58+texture(b3,pos).rgb*.5-vec3(.057,.077,.102));
 }
 if(gravityWell>.001){
  vec2 g=(uv-vec2(.5,.64))*vec2(ratio,1.)/max(.001,handScale*gravityWell);
  float d=length(g);
  float phi=atan(g.y,g.x);
  float radius=.064+.0008*sin(phi*9.+time*8.);
  float x=abs(d-radius);
  float limb=exp(-x*510.)+.185*exp(-x*72.);
  rgb*=mix(.002,1.,smoothstep(radius-.004,radius+.007,d));
  rgb+=limb*vec3(1.3,.67,2.6)*(.92+.36*sin(phi*3.-time*8.));
  vec2 disk=mat2(.91,-.415,.415,.91)*g;
  float height=.014*exp(-50.*abs(disk.x))-.008;
  float dust=exp(-abs(disk.y-height)*168.)*exp(-abs(disk.x)*5.);
  rgb+=dust*vec3(.92,.38,1.51)*(.77+.21*sin(disk.x*134.+time*6.));
 }
 vec2 edge=uv-.5;
 float vignette=1.-.53*dot(edge,edge);
 rgb=1.-exp(-max(rgb,vec3(0.))*vignette);
 rgb+=vec3(rand(gl_FragCoord.xy)-.5)*.0046;
 frag=vec4(rgb,1.);
}`;

const streakVS=`#version 300 es
precision highp float;
layout(location=0) in vec4 ends;
layout(location=1) in vec4 color;
uniform float ratio,sea;
uniform vec2 size;
out vec2 d;
flat out vec3 col;
flat out float len,smoke,defocus;
void main(){
 vec2 a=ends.xy,b=ends.zw;
 vec2 delta=b-a;float l=length(delta);
 // Positive widths above 4096 tag a circle of confusion, negative ones are smoke.
 defocus=step(4096.,color.w);
 float rad=max((abs(color.w)-4096.*defocus)*.001,.69/size.y);
 vec2 axis=l<.0000007?vec2(1.,0.):delta/l;
 vec2 norm=vec2(-axis.y,axis.x);
 int i=gl_VertexID;
 float u=(i==1||i==4||i==5)?1.:0.;
 float v=(i==2||i==3||i==5)?1.:-1.;
 len=l/rad;
 d=vec2(mix(-1.,len+1.,u),v);
 vec2 p=mix(a,b,u)+((2.*u-1.)*axis+v*norm)*rad;
 gl_Position=vec4((p/vec2(ratio,1.)+vec2(0.,sea-.5))*2.,0.,1.);
 col=color.rgb*min(1.,abs(color.w)*.001*size.y/.69);
 smoke=step(color.w,0.);
}`;
const streakFS=`#version 300 es
precision highp float;
in vec2 d;
flat in vec3 col;
flat in float len,smoke,defocus;
uniform vec2 size;
uniform float sea,time,pan,foreground;
uniform sampler2D grain;
out vec4 frag;
void main(){
 if(foreground<.5&&gl_FragCoord.y<size.y*sea)discard;
 vec2 delta=vec2(d.x-clamp(d.x,0.,len),d.y);
 float r2=dot(delta,delta);
 if(r2>=1.)discard;
 float f=exp2(-5.3*r2);
 if(defocus>.5){
  vec2 disc=vec2((d.x-.5*len)/(1.+.5*len),d.y);
  float rho=dot(disc,disc);
  f=(.36*exp2(-3.7*rho)+.54)*(1.-smoothstep(.18,1.,rho));
 }
 if(smoke>.5){
   vec2 p=gl_FragCoord.xy/size.y-vec2(pan+time*.016,sea+time*.0035);
   vec2 t=texture(grain,p*.049).rg;
   float gas=texture(grain,p*.082+vec2(.01*t.r,.007*t.g)).r*.52+
    texture(grain,p*.185-.021*t).r*.29+texture(grain,p*.41+.022*t).r*.19;
   f*=smoothstep(.03,.87,gas)*1.8;
 }
 frag=vec4(col*f,1.);
}`;
function shader(type,src){
 const s=gl.createShader(type);
 gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
 return s;
}
function program(fs,vs=quad){
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));
 gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
 const u={};
 for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);++i){
  const name=gl.getActiveUniform(prog,i).name;
  u[name.replace('[0]','')]=gl.getUniformLocation(prog,name);
 }
 return function(dst,vars,tex,count=0){
  gl.useProgram(prog);gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.fb:null);
  gl.viewport(0,0,dst?dst.w:W,dst?dst.h:H);
  for(const k in vars){
   if(!u[k])continue;
   const v=vars[k]; if(typeof v==='number')gl.uniform1f(u[k],v);
   else if(v.length===2)gl.uniform2fv(u[k],v);
   else gl.uniform4fv(u[k],v);
  }
  let index=0;
  for(const k in tex){
   gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,tex[k]);gl.uniform1i(u[k],index++);
  }
  if(count<0)gl.drawArrays(gl.TRIANGLES,0,-count);
  else if(count)gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);
  else gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
function texture(repeat=false,mips=false){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 const wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 return t;
}
async function loadTex(url){
 const im=new Image();im.src=url;await im.decode();
 const t=texture(false,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);return t;
}
let hdr,sky,streaks,down,resolve,grain,bridge,town,galaxy,gpuBuffer,vao,targets=[];
let W,H,ratio,portrait,bW,bX,scale,shore,unitX;
function target(w,h){
 const tex=texture(),fb=gl.createFramebuffer();
 gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('无法开启画面缓冲');
 return {tex,fb,w,h};
}
function sizeTo(w,h){
 if(w===W&&h===H)return;
 W=screenCanvas.width=w;H=screenCanvas.height=h;
 ratio=W/H;portrait=ratio<1.05;
 scale=clip(ratio/1.42,Math.min(.568,ratio*1.02),1);
 unitX=Math.min(ratio,2.1);shore=portrait?.276:.348;
 bW=portrait?Math.min(.51,ratio*.51):.481;
 bX=portrait?-.046*unitX:-.122*unitX;
 for(const t of targets){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fb);if(t.depth)gl.deleteRenderbuffer(t.depth)}
 targets=Array.from({length:7},(_,i)=>target(Math.max(1,W>>i),Math.max(1,H>>i)));
 score();
}
async function setup(){
 if(!gl)throw new Error('请在支持 WebGL 2 的浏览器中打开，或直接播放同目录里的视频。');
 hdr=!!gl.getExtension('EXT_color_buffer_float');
 makeSpan();sky=program(skyFS);streaks=program(streakFS,streakVS);down=program(blurFS);resolve=program(finishFS);
 const random=randomSource(8291);
 grain=texture(true,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,Uint8Array.from({length:256*256*2},()=>random()*256));gl.generateMipmap(gl.TEXTURE_2D);
 const encoded=byId('galaxyData').textContent.trim();
 const flux=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),k=>k.charCodeAt(0));
 galaxy=texture(true,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,4096,2048,0,gl.RED,gl.UNSIGNED_BYTE,flux);gl.generateMipmap(gl.TEXTURE_2D);
 [bridge,town]=await Promise.all(['a','c'].map(id=>loadTex('data:image/jpeg;base64,'+byId(id).textContent.trim())));
 vao=gl.createVertexArray();gl.bindVertexArray(vao);gpuBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,gpuBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,batch.byteLength,gl.DYNAMIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1)}
 gl.bindVertexArray(null);
}
const batch=new Float32Array(8*198000);
let cursor=0,nearPass=false,particleGain=1;
function emit(x0,y0,x1,y1,r,col,k){
 k*=particleGain;
 if(k<.002||(!nearPass&&y0<-.024)||cursor>=batch.length)return;
 batch[cursor++]=x0;batch[cursor++]=y0;batch[cursor++]=x1;batch[cursor++]=y1;
 batch[cursor++]=col[0]*k;batch[cursor++]=col[1]*k;batch[cursor++]=col[2]*k;batch[cursor++]=r;
}
const dot=(x,y,r,c,k)=>emit(x,y,x,y,r,c,k);
// Time, horizontal framing, height of the shoreline, bank and distance travelled towards the display.
const flightPath=[
 [0,-.106,.391,-.039,0],[1.45,-.025,.313,-.127,.079],[3.5,.155,.223,.035,.164],
 [5.42,.235,.328,.129,.253],[6.61,.13,.295,.063,.305],
 [8.02,-.052,.229,-.058,.368],[9.38,-.192,.255,-.105,.415],
 [11.36,-.225,.397,.022,.501],[12.45,-.121,.343,.113,.548],
 [13.92,.041,.289,.059,.566],[15.54,.094,.248,-.032,.592],
 [16.87,.023,.322,-.04,.301],[18,-.106,.391,-.039,0]
];
function flightFrame(t){
 t=((t%cycle)+cycle)%cycle;
 let i=0;while(t>flightPath[i+1][0])i++;
 const a=flightPath[i],b=flightPath[i+1],m=(t-a[0])/(b[0]-a[0]),m2=m*m;
 const before=flightPath[Math.max(0,i-1)],after=flightPath[Math.min(flightPath.length-1,i+2)];
 function arc(k){
  const l=i?(b[k]-before[k])*(b[0]-a[0])/(b[0]-before[0]):0;
  const r=i<flightPath.length-2?(after[k]-a[k])*(b[0]-a[0])/(after[0]-a[0]):0;
  return a[k]+(b[k]-a[k])*(3-2*m)*m2+l*m*(1-m)*(1-m)-r*m2*(1-m);
 }
 const progress=arc(4),fraction=clip(ratio/1.42,.28,1);
 const pan=arc(1)*fraction;
 return {pan,roll:arc(3)*(portrait?.56:1),sea:arc(2)*(portrait?.793:1),zoom:.877/(1-progress*.424),
   progress,flightX:-pan*.78,flightY:.016+.024*(1-cos(t*TAU/6.0)),flightZ:progress};
}
const view={x:0,y:0,zoom:1};
let starLevel=1;
function viewAt(t){
 const cam=pilotedFrame(t);
 cam.roll+=impactRoll();
 return cam;
}
function drawBatch(base,vars){
 if(cursor>0){
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gpuBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,batch,0,cursor);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  streaks(base,vars,{grain},cursor/8);
  gl.disable(gl.BLEND);gl.bindVertexArray(null);
 }
}
function paint(time,dt,scenic=false){
 const vars={size:[W,H],ratio,time:dt,bW,bX,stars:starLevel,...viewAt(time)};
 const base=targets[0];
 vars.gravityWell=wellStrength(dt);vars.handScale=scale;
 vars.foreground=+(flight.weight>0||powers.length>0||holds.length>0);
 vars.showSpan=spanPassed?0:1;
 vars.lens=flight.lens||.854;
 vars.skyTilt=Math.atan((.5-vars.sea)/vars.lens);
 vars.skyHeading=mix(-vars.pan*.23,vars.bearing,vars.drive);
 sources.length=0;
 cursor=0;
 if(!scenic){
  const curtain=backgroundDim;
  for(const e of sequence){
   if(curtain>.71&&e.seed%3!==0){
    if(curtain>.91)continue;
    const first=cursor;launch(e,time-e.t,vars);
    const gain=ease((.91-curtain)*5);
    for(let j=first+4;j<cursor;j+=8){batch[j]*=gain;batch[j+1]*=gain;batch[j+2]*=gain}
   }else launch(e,time-e.t,vars);
  }
  flyBy(time,vars);
  if(time>17.4){const fade=ease((18-time)/.6);for(let k=4;k<cursor;k+=8){batch[k]*=fade;batch[k+1]*=fade;batch[k+2]*=fade}}
 }
 for(const e of touches)launch(e,dt-e.t,vars);
 shadeOrdinary(vars);
 drawEffects(dt,vars);
 collectLights(vars);
 sky(base,vars,{bridge,town,grain,galaxy});
 if(!spanPassed&&vars.drive>.44&&flight.z<deckZ+6){
  drawBatch(base,vars);cursor=0;
  renderSpan(base,vars);
 }
 nearPass=true;
 if(flight.weight>0&&flight.rows.length)projectBay();
 drawPowers(vars);
 nearPass=false;
 drawBatch(base,vars);
 const samplers={src:base.tex,grain};
 for(let i=1;i<targets.length;i++){
  const last=targets[i-1],next=targets[i];
  down(next,{pixel:[1.31/last.w,1.31/last.h]},{src:last.tex});samplers['b'+i]=next.tex;
 }
 resolve(null,vars,samplers);
}
