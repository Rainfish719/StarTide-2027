'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p+'.js'),'utf8');
const bay=read('bay');
vm.runInNewContext([bay.slice(bay.indexOf('const clip='),bay.indexOf('const quad')),read('span'),read('burst').split('let sequence')[0],
 read('special').split('\n').find(l=>l.startsWith('const ruby=')),read('flight'),`
 const flightFrame=()=>({}),soundPass=()=>{},portrait=false;
 let timeline=0,ticks=0;
 for(const fps of [60,24,90]){
  const distances=new Map();let bridges=0;
  restartFlight();spanPassed=false;
  for(let i=0;i<fps*35;i++){
   timeline=ticks=i/fps;
   const was=spanPassed;
   pilotStep(1/fps,ticks<13.75?trialAim(ticks):ticks<17?null:{x:.44,y:.25});
   const f=flight;
   if(!was&&spanPassed)bridges++;
   if(ticks>=17)assert.ok(spanPassed);
   if(ticks>=13.75)continue;
   for(const s of f.bursts){
    if(s.side||ticks<s.start)continue;
    const age=ticks-s.start,dx=f.x-s.x-.46*age,dy=f.y-s.y+1.8*age*age,dz=f.z-s.z;
    const r=s.radius*(1-exp(-1.74*age)),dist=Math.hypot(dx,dy,dz);
    if(!distances.has(s))distances.set(s,{t:s.start.toFixed(2),min:100,inside:0});
    const stat=distances.get(s);
    if(dist<r*.81)stat.inside+=1/fps;
    if(dist<stat.min)Object.assign(stat,{min:dist,r:r.toFixed(1),age:age.toFixed(2),dx:dx.toFixed(1),dy:dy.toFixed(1)});
   }
  }
  const list=[...distances.values()].map(s=>({...s,min:+s.min.toFixed(2),inside:+s.inside.toFixed(2)}));
  const crossed=list.filter(s=>s.inside>=.26).length;
  if(fps===60)console.table(list);
  console.log({fps,crossed,bridges});assert.equal(bridges,1);assert.equal(crossed,6);
 }
 `].join('\n'),{assert,console});