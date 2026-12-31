'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const bin=f=>fs.readFileSync(path.resolve(__dirname,f)),read=f=>bin(f).toString('utf8');
const raw=f=>bin('assets/'+f).toString('base64');
function runtime(){
 const files={lib:'vision_bundle.mjs',loader:'vision_wasm_internal.js',wasm:'vision_wasm_internal.wasm',loaderOld:'vision_wasm_nosimd_internal.js',wasmOld:'vision_wasm_nosimd_internal.wasm',task:'hands.task'};
 const data={};
 for(const [k,n] of Object.entries(files))data[k]=zlib.gzipSync(bin('assets/mp/'+n),{level:5}).toString('base64');
 return data;
}
function build(dest=__dirname){
 const output=path.join(dest,'星潮3.2-银河穿焰.html');
 const code=['light.js','bay.js','span.js','burst.js','shapes.js','flight.js','special.js','sound.js','recognition.js','hands.js','starmap.js','keepsake.js','page.js'].map(read).join('\n');
 const photos=Array.from({length:14},(_,i)=>raw('photos/'+String(i+1).padStart(2,'0')+'.jpg'));
 const template=read('body.html')
  .replace('%%PHOTOS%%',()=>JSON.stringify(photos)).replace('%%CREDITS%%',()=>read('assets/photos/credits.txt')).replace('%%CSS%%',()=>read('studio.css'))
  .replace('%%MAP%%',()=>raw('galaxy.r8'))
  .replace('%%A%%',()=>raw('b46-wide.jpg')).replace('%%C%%',()=>raw('b29-wide.jpg'))
  .replace('%%FX%%',()=>raw('fx.mp3')).replace('%%SONG%%',()=>raw('melody.mp3'))
  .replace('%%JS%%',()=>code).replace('%%WORKER%%',()=>read('worker.js'))
  .replace('%%RUNTIME%%',()=>JSON.stringify(runtime())).replace('%%LICENSE%%',()=>read('assets/mp/LICENSE'));
 if(/%%[A-Z]+%%/.test(template))throw new Error('unresolved build marker');
 fs.mkdirSync(dest,{recursive:true});
 fs.writeFileSync(output,template);
 return output;
}
if(require.main===module)console.log(build(process.argv[2]||__dirname));
module.exports={build,runtime};