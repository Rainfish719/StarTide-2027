'use strict';
// Classic Worker keeps the WASM module loader off the animation thread.
let model;
const js='text/javascript';
async function unpack(text,type){
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(text):new Uint8Array(0);
 let blob;
 if(bytes.length)blob=new Blob([bytes]);
 else{
  const parts=[];
  for(let k=0;k<text.length;k+=131072)parts.push(Uint8Array.from(atob(text.slice(k,k+131072)),c=>c.charCodeAt(0)));
  blob=new Blob(parts);
 }
 const stream=blob.stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream,{headers:{'Content-Type':type}}).blob();
}
async function start(pack,noSimd){
 const url=async(data,type)=>URL.createObjectURL(await unpack(data,type));
 const bundle=await url(pack.lib,js);
 const {HandLandmarker,FilesetResolver}=await import(bundle);
 const simd=!noSimd&&await FilesetResolver.isSimdSupported();
 const [wasmLoaderPath,wasmBinaryPath,task]=await Promise.all([
  url(simd?pack.loader:pack.loaderOld,js),url(simd?pack.wasm:pack.wasmOld,'application/wasm'),unpack(pack.task,'application/octet-stream')]);
 const buf=new Uint8Array(await task.arrayBuffer());
 model=await HandLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
  baseOptions:{modelAssetBuffer:buf,delegate:'CPU'},numHands:2,runningMode:'VIDEO',
  minHandDetectionConfidence:.50,minHandPresenceConfidence:.50,minTrackingConfidence:.49
 });
 for(const u of [bundle,wasmLoaderPath,wasmBinaryPath])URL.revokeObjectURL(u);
 postMessage({ready:true,simd});
}
// Sample exposure infrequently. On a miss, look closer in the centre for distant hands.
// Transform the crop back to the original coordinates before returning landmarks.
let probe,prep,frames=0,misses=0,gain=1,closeView=false;
function prepare(frame){
 if(typeof OffscreenCanvas==='undefined')return {input:frame,crop:1};
 const w=frame.width,h=frame.height;
 if(!probe)probe=new OffscreenCanvas(24,18).getContext('2d',{willReadFrequently:true});
 if(frames++%10===0){
  probe.drawImage(frame,0,0,24,18);
  const pixels=probe.getImageData(3,2,18,14).data;
  let luma=0;
  for(let j=0;j<pixels.length;j+=4)luma+=.2126*pixels[j]+.7152*pixels[j+1]+.0722*pixels[j+2];
  const mean=luma*4/pixels.length;
  gain=mean<(gain>1?76:60)?Math.min(2.65,92/Math.max(24,mean)):1;
 }
 const crop=closeView||misses>=3&&misses%5>=3?.66:1;
 if(crop===1&&gain===1)return {input:frame,crop:1};
 if(!prep||prep.canvas.width!==w||prep.canvas.height!==h)prep=new OffscreenCanvas(w,h).getContext('2d',{alpha:false});
 prep.filter=gain>1?'brightness('+gain+') contrast(1.08)':'none';
 prep.drawImage(frame,(1-crop)*w*.5,(1-crop)*h*.5,crop*w,crop*h,0,0,w,h);
 return {input:prep.canvas,crop};
}
onmessage=async function({data}){
 try{
  if(data.pack)return await start(data.pack,data.noSimd);
  const {frame,at}=data;
  const {input,crop}=prepare(frame);
  const {landmarks:hands}=model.detectForVideo(input,at);
  if(crop<1)for(const hand of hands)for(const p of hand){
   p.x=.5+(p.x-.5)*crop;p.y=.5+(p.y-.5)*crop;p.z*=crop;
  }
  misses=hands.length?0:misses+1;
  closeView=crop<1&&hands.length>0&&hands.every(hand=>hand.every(p=>Math.abs(p.x-.5)<.288&&Math.abs(p.y-.5)<.288));
  postMessage({at,hands,enhanced:gain>1,close:crop<1});
 }catch(error){
  postMessage({error:String(error.message||error).split('blob:')[0].slice(0,160)});
 }finally{if(data.frame)data.frame.close()}
};