// CORE_50. Blender was not at hand, so the files were made from the last cathedral.json with the packer of the export.
//   node tasks/evidence/CORE_50/convert.mjs --write   makes them
//   node tasks/evidence/CORE_50/convert.mjs           compares every number of the old file with what the game reads, and measures
import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {readFileSync,writeFileSync} from 'node:fs'
import {brotliCompressSync,gunzipSync,gzipSync} from 'node:zlib';import {pack} from '../../../tools/blender/cathedral/pack.mjs'
const text=execFileSync('git',['show','9327a1b:src/cathedralModel/cathedral.json'],{maxBuffer:1e7}),old=JSON.parse(text),{definition,raw,file}=pack(old),to='src/cathedralModel/cathedral.'
if(process.argv.includes('--write')){writeFileSync(to+'json',definition);writeFileSync(to+'bin',file)}
const names=readFileSync(to+'json','utf8'),stored=readFileSync(to+'bin'),bytes=gunzipSync(stored)
assert.equal(names,definition);assert.ok(raw.equals(bytes))
const {createServer}=await import('vite'),vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const {unpack}=await vite.ssrLoadModule('/src/cathedralModel/packed.ts'),buffer=Uint8Array.from(bytes).buffer,now=JSON.parse(names),parts=unpack(now.parts,buffer)
await vite.close()
let numbers=0;const same=(a,b,what)=>{assert.equal(a.length,b.length,what);for(let i=0;i<a.length;i++){if(!Object.is(a[i],b[i]))assert.fail(`${what} ${i}: ${a[i]} ${b[i]}`);numbers++}}
assert.deepEqual(Object.keys(parts),Object.keys(old.parts))
for(const [name,p] of Object.entries(old.parts)){const q=parts[name];assert.equal(p.material,q.material);same(p.position,q.position,name);same(p.index,q.index,name);assert.equal(!p.open,!q.open);if(p.open)same(Array.from(p.open,c=>c.charCodeAt(0)-40),q.open,name)}
same(old.places.flat(),now.places.flat(),'places')
console.log(numbers,'numbers and names are the same')
const size=b=>`${b.length} raw, ${gzipSync(b,{level:9}).length} gzip, ${brotliCompressSync(b).length} brotli`
console.log('before, cathedral.json:',size(text));console.log('now, cathedral.json:',size(Buffer.from(names)));console.log('now, cathedral.bin:',stored.length,'as stored. Its numbers:',size(bytes))
const time=f=>{const t=[];for(let i=0;i<300;i++){const a=performance.now();f();t.push(performance.now()-a)}const first=t[0];t.sort((a,b)=>a-b);return `${t[150].toFixed(2)} ms median, ${t[285].toFixed(2)} p95, ${first.toFixed(2)} the first time`}
const s=text.toString();console.log('before, JSON.parse:',time(()=>JSON.parse(s)));console.log('now, both files, with gunzip:',time(()=>{const d=JSON.parse(names).parts,b=gunzipSync(stored);unpack(d,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}))
