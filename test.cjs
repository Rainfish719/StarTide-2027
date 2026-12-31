'use strict';
const assert=require('node:assert/strict');
const {describeHand,HandInterpreter}=require('./recognition.js');
const aspect=4/3;
function hand(shape='open',x=.5,mirror=false){
 const p=[[0,.79],[-.07,.74],[-.11,.66],[-.16,.60],[-.19,.54]];
 for(let f=0;f<4;f++){
  const u=(f-1.5)*.055;
  const up=shape==='open'||(shape==='point'&&f===0)||(shape==='v'&&f<2)||(shape==='pinch'&&f>0);
  p.push([u,.55],[u*1.17,.45],up?[u*1.53,.345]:[u,.54],up?[u*1.81,.241+f*.02]:[u*.93,.598]);
 }
 if(shape==='pinch'){p[4]=[-.139,.476];p[8]=[-.132,.46]}
 if(shape==='heart'){p[4]=[.16,.56];p[8]=[.16,.345]}
 return p.map(([dx,y])=>({x:x+(mirror?-1:1)*dx,y}));
}
const a=hand(),f=hand('fist'),v=hand('v'),p=hand('point'),pincer=hand('pinch');
const heart=[hand('heart',.34),hand('heart',.66,true)];
const palms=gap=>[hand('open',.5-gap/2),hand('open',.5+gap/2,true)];
const events=[],r=new HandInterpreter((name,pos)=>events.push(name));
let now=0;
function feed(hands,frames=10){
 let res;
 for(let i=0;i<frames;i++)res=r.step(hands,aspect,now+=57);
 return res;
}
function check(...expected){
 assert.deepEqual(events.splice(0),expected);
 now+=2300;r.reset();
}
assert.equal(feed([p]).aim,true);assert.ok(feed([p]).pos.x>.5);
feed([a]);check('lift');
feed([p],1);feed([a]);check();
feed([f],7);feed([a]);check();
assert.equal(feed([f],13).charge,1);feed([a],22);check('salvo');
feed([f],15);feed([],1);feed([a]);check();
feed([f],15);feed([],16);feed([a]);check();
feed([pincer],30);feed([a]);feed([pincer]);check('pinch','pinch');
feed([pincer],1);feed([a]);check();
feed([pincer]);const drift=hand('pinch');drift[8].x+=.061;
assert.equal(feed([drift]).mode,'pinch');feed([pincer]);check('pinch');
feed([v],50);check('year');
feed(heart,34);feed(heart.slice().reverse());check('heart');
assert.equal(feed(palms(.50)).mode,'zoom');assert.ok(feed(palms(.71)).zoom>1.2);assert.ok(feed(palms(.24)).zoom<.85);assert.equal(feed([a]).zoom,1);check('fusion');
feed([f],16);feed(palms(.4));feed([a]);check();
assert.equal(feed([[]]).seen,false);check();
for(const shape of ['point','fist','pinch','v','open']){
 const raw=hand(shape),base=describeHand(raw,aspect),rotated=raw.map(pt=>({x:.5+(pt.y-.5)/aspect,y:.5-(pt.x-.5)*aspect}));
 const rhs=describeHand(rotated,aspect);
 assert.deepEqual(rhs.extended,base.extended);assert.ok(Math.abs(base.pinch-rhs.pinch)<1e-6);
}
feed([f],39);feed([a],10);check('hole');
feed(palms(.57),41);feed(palms(.52),7);check('finale');
feed(palms(.58),9);feed([],3);feed([a]);check();
for(let i=0;i<10;i++)feed([hand('open',.32+i*.048)],1);
check('meteor');
const centred=p.map(pt=>({x:pt.x+.148,y:pt.y+.245}));
feed([centred],48);check('tunnel');
const far=p.map(pt=>({x:pt.x*.29+.36,y:pt.y*.29+.19}));
assert.equal(feed([far]).aim,true);check();
if(require('node:fs').existsSync(__dirname+'/points.json')){
 const recorded=new HandInterpreter(name=>events.push(name));
 for(const [t,,h] of require('./points.json'))recorded.step(h,aspect,t);
 check('lift','salvo');console.log('recorded sequence passed');
}
console.log('gesture tests passed');