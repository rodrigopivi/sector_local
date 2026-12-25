// CORE_50. Builds the Cathedral with the old and the new code in Node and compares every byte of what goes to the graphics chip.
//   node tasks/evidence/CORE_50/same.mjs OLD      (OLD: a copy of the project at 017def3)
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createServer} from 'vite'
async function shapes(root,now){
  const vite=await createServer({root,server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),load=f=>vite.ssrLoadModule(f)
  const {MeshStandardMaterial,Texture}=await load('three/webgpu'),{basilica}=await load('/src/cathedralModel/basilica.ts'),stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const {named}=await load('/src/cathedralModel/cathedral.ts'),parts=now&&(await load('/src/cathedralModel/packed.ts')).unpack(named,Uint8Array.from(gunzipSync(readFileSync('src/cathedralModel/cathedral.bin'))).buffer)
  const time=[];let root3;for(let i=0;i<9;i++){const a=performance.now();root3=basilica(stone,parts).root;time.push(performance.now()-a)}
  const out=[];root3.traverse(m=>{out.push([m.type,m.name,m.visible,m.castShadow,m.count,...m.matrix.elements].join());if(!m.geometry)return;for(const [name,a] of [...Object.entries(m.geometry.attributes),['index',m.geometry.index],['copies',m.instanceMatrix]])if(a)out.push([name,a.array.constructor.name,a.itemSize,a.normalized,a.count].join(),Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))})
  await vite.close();return {out,build:time.sort((a,b)=>a-b)[4]}
}
const old=await shapes(process.argv[2]),now=await shapes(process.cwd(),true);let bytes=0,arrays=0
assert.equal(old.out.length,now.out.length)
old.out.forEach((a,i)=>{const b=now.out[i];if(typeof a==='string')return assert.equal(a,b);assert.ok(a.equals(b),now.out[i-1]);bytes+=a.length;arrays++})
console.log(arrays,'arrays,',bytes,'bytes, all the same. Building it takes',old.build.toFixed(0),'ms before and',now.build.toFixed(0),'now (median of 9)')
