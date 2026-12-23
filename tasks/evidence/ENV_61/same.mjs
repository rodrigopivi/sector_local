// ENV_61. The ordinary map without ?interiors: every shader it has and all its sound, as hashes. Geometry, collision, floors and camera: ENV_60/same.mjs.
// node tasks/evidence/ENV_61/same.mjs DIST CHECKOUT    Run it for main and for this branch, each with its own build.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
const [dist,root='.']=process.argv.slice(2),hash=s=>createHash('sha256').update(s).digest('hex').slice(0,24)
const s=await createServer({root,configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {soundscape}=await s.ssrLoadModule('/src/ambience.ts')
// A context that only writes down what it is asked to do.
const trace=[]
const param=n=>new Proxy({value:0},{get:(o,k)=>k==='value'?o.value:(...a)=>{trace.push(n,k,...a.map(String))},set:(o,k,v)=>{trace.push(n,k,v);o[k]=v;return true}})
let nodes=0
const node=()=>{const id=nodes++,own={};return new Proxy(own,{get:(o,k)=>k==='connect'?t=>t:k==='start'||k==='stop'?(...a)=>trace.push(id,k,...a):o[k]??=param(id+String(k)),set:(o,k,v)=>{o[k]=v;if(typeof v!=='object')trace.push(id,k,v);return true}})}
const ctx=new Proxy({currentTime:0,destination:{}},{get:(o,k)=>k in o?o[k]:k==='createBuffer'?(c,n)=>({getChannelData:()=>new Float32Array(n)}):()=>node()})
const mix=soundscape(ctx,{x:-23,z:-80})
for(let i=0;i<400;i++){ctx.currentTime=i*.2;mix.update({x:Math.sin(i)*40,z:-60+i*.1,rightX:1,rightZ:0,inside:i%90>70,rain:i%100/100},[{x:0,z:0,state:i%50?'idle':'flee'}],80)}
console.log('sound     ',hash(trace.join()),trace.length)
await s.close()
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ENV_61',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const p=await b.newPage({viewport:{width:640,height:360}})
  await p.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=high`)
  await p.waitForFunction(()=>window.__game?.walk.feet && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:90000})
  await p.getByText('Noche',{exact:true}).first().click();await p.getByText('Lluvia',{exact:true}).first().click();await p.waitForTimeout(12000)
  const list=await p.evaluate(async()=>{
    const {renderer,scene,camera}=window.__game,seen=new Set(),out=[]
    const meshes=[];scene.traverse(o=>{if(o.isMesh && !Array.isArray(o.material) && !seen.has(o.material)){seen.add(o.material);meshes.push(o)}})
    for(const o of meshes)try{const c=await renderer.debug.getShaderAsync(scene,camera,o);out.push(c.vertexShader+c.fragmentShader)}catch(e){out.push('failed '+o.type)}
    return out
  })
  // Three numbers its nodes as it makes them, so only the numbers may differ.
  const plain=list.map(t=>t.replace(/\d{2,}/g,'#')).sort()
  console.log('shaders   ',hash(plain.join('\n')),plain.length,'materials,',plain.filter(t=>t.startsWith('failed')).length,'unreadable')
}finally{await b.close();server.kill()}
