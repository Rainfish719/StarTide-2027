// Bake the relative flux of the NASA SVS map to an R8 log-radiance WebGL texture.
// Feed this script the full-resolution GBR float planar output from the OpenEXR decoder.
const fs=require('node:fs'),path=require('node:path');
const b=fs.readFileSync(path.join(__dirname,'radiance.bin')),n=4096*2048;
if(b.byteLength!==12*n)throw Error('Expected 4k galactic map');
const f=new Float32Array(b.buffer,b.byteOffset,n*3),tex=new Uint8Array(n);
for(let i=0;i<n;i++){
 const power=.64*f[i]+.11*f[i+n]+.25*f[i+2*n];
 tex[i]=Math.min(255,Math.max(0,Math.round(Math.log2(1+power*512)*22)));
}
fs.writeFileSync(path.join(__dirname,'assets','galaxy.r8'),tex);