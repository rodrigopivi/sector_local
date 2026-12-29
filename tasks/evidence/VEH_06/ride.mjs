// Rides a bicycle in the game with real keys, as in VEH_05, and takes pictures on the steps of the passage. MODE=webgpu|webgl WAY='x,z;x,z' node tasks/evidence/VEH_06/ride.mjs
// A third number: 1 sprints, 2 stops and turns on the spot first.
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const gl=process.env.MODE==='webgl',out='qa-output/ride';mkdirSync(out,{recursive:true})
const way=process.env.WAY.split(';').map(p=>p.split(',').map(Number))
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
 const p=await b.newPage({viewport:{width:960,height:540}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
 if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play&walkAudit`)
 await p.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
 await p.evaluate(()=>window.__aqpDebug.go('bici'));await p.waitForTimeout(500);await p.keyboard.press('KeyE')
 await p.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:9000})
 await p.evaluate(()=>{window.__r=[];const f=()=>{const s=window.__aqpDebug.bikeState();if(s)window.__r.push({t:performance.now(),x:s.x,y:s.y,z:s.z,v:s.speed,stop:s.stopped});requestAnimationFrame(f)};f()})
 const taken=new Set(),held=new Set(),keys=async want=>{for(const k of held)if(!want.has(k)){await p.keyboard.up(k);held.delete(k)}for(const k of want)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}}
 for(const [n,[x,z,fast]] of way.entries()){const t0=Date.now();let shot=false
  if(fast===2){// Stop, and turn on the spot with a foot down.
   const now=()=>p.evaluate(()=>window.__aqpDebug.bikeState())
   await keys(new Set(['KeyS']));while(Math.abs((await now()).speed)>.3)await p.waitForTimeout(20)
   await keys(new Set());for(let i=0;i<600;i++){const s=await now(),want=Math.atan2(-(x-s.x),-(z-s.z)),e=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw));if(Math.abs(e)<.12)break;await keys(new Set([e>0?'KeyA':'KeyD']));await p.waitForTimeout(16)}
   await keys(new Set())}
  for(;;){const s=await p.evaluate(()=>window.__aqpDebug.bikeState()),dx=x-s.x,dz=z-s.z,l=Math.hypot(dx,dz);if(l<1.6)break
   if(Date.now()-t0>22000){console.log('NOT THERE',x,z,JSON.stringify([s.x,s.y,s.z,s.speed,s.stopped]));break}
   if(s.stopped==='wall'){await keys(new Set(['KeyS']));await p.waitForTimeout(2600);await keys(new Set());continue}
   const want=Math.atan2(-dx,-dz),e=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw)),k=new Set()
   if(Math.abs(e)<1.2||s.speed<1.5)k.add('KeyW');if(fast&&Math.abs(e)<.3)k.add('ShiftLeft');if(Math.abs(e)>.8&&s.speed>4)k.add('KeyS'),k.delete('KeyW')
   if(e>.06)k.add('KeyA');if(e<-.06)k.add('KeyD');await keys(k)
   for(const [k,q] of Object.entries({low:-27,high:-22.6}))if(s.z<-119&&Math.abs(s.x-q)<.35&&!taken.has(n+k)){taken.add(n+k);await p.screenshot({path:`${out}/${gl?'gl':'gpu'}-${n}-${k}.jpg`,type:'jpeg',quality:70})}
   if(!shot&&l<3){shot=true;await p.screenshot({path:`${out}/${gl?'gl':'gpu'}-${n}.jpg`,type:'jpeg',quality:70})}
   await p.waitForTimeout(25)}}
 await keys(new Set())
 const r=await p.evaluate(()=>window.__r);let jump=0;const stops=[],levels=[];let last
 for(let i=1;i<r.length;i++){jump=Math.max(jump,Math.abs(r[i].y-r[i-1].y));if(r[i].stop&&r[i].stop!==r[i-1].stop)stops.push([r[i].stop,r[i].x.toFixed(1),r[i].z.toFixed(1)].join(' '))
  const y=r[i].y,l=y<.02?'road':y>.09?'sidewalk':'plaza';if(l!==last&&r.slice(i,i+8).every(q=>Math.abs(q.y-y)<.02)){levels.push(l+' at '+r[i].v.toFixed(1)+' m/s');last=l}}
 console.log(gl?'WebGL 2':'WebGPU',r.length,'pictures | stops',stops.length?stops.join('; '):'none','| largest lift in one picture',(jump*100).toFixed(1)+' cm | errors',errors.length);console.log(levels.join(' → '))
 writeFileSync(`${out}/${gl?'gl':'gpu'}.json`,JSON.stringify(r))
}finally{await b.close();await server.close();process.exit()}
