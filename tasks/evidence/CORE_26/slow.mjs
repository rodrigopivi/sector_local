// Slow WebGPU's background pipeline preparation down on purpose and play.
//   node tasks/evidence/CORE_26/slow.mjs OUT [DELAY_MS]     development server, WebGPU
// The page also sees a 120 Hz screen, on which the game skips every second frame.
// alive: draws were still submitted in the last second. A stopped game has none.
import {chromium} from 'playwright-core';import {createServer} from 'vite'
const [out,delay='1500']=process.argv.slice(2)
const s=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:'qa-output/CORE_26/cache',logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const drag=async(p,dx)=>{await p.mouse.move(550,350);await p.mouse.down();await p.mouse.move(550+dx,350,{steps:12});await p.mouse.up()}
const cases={
  control:async()=>{},
  spin:async p=>{for(let i=0;i<12;i++)await drag(p,i%4<2?450:-450)},
  ...Object.fromEntries([1,2,3].map(i=>['rain'+i,async p=>{await p.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready');await p.waitForTimeout(4000);await p.getByRole('button',{name:/^(Tarde|Afternoon)$/}).click();await p.waitForTimeout(1800);await p.locator('button.weather').click()}])),
}
async function one(name){
  const p=await b.newPage({viewport:{width:1100,height:700}}),errors=[];p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
  p.on('console',m=>{if(/Destroyed|Invalid|synchronization|validation/i.test(m.text()))errors.push('console: '+m.text().slice(0,120))})
  await p.addInitScript(delay=>{window.__late=0;window.__submits=0
    // Run the queue at every native frame and again half a frame later.
    const native=requestAnimationFrame.bind(window);let queue=[],id=0
    const run=t=>{const q=queue;queue=[];for(const [,f] of q)try{f(t)}catch(e){reportError(e)}}
    window.requestAnimationFrame=f=>{queue.push([++id,f]);return id};window.cancelAnimationFrame=i=>{queue=queue.filter(q=>q[0]!==i)}
    const beat=t=>{run(t);setTimeout(()=>run(t+8.33),8);native(beat)};native(beat)
    const make=GPUDevice.prototype.createRenderPipelineAsync;GPUDevice.prototype.createRenderPipelineAsync=function(d){window.__late++;return make.call(this,d).then(async x=>{await new Promise(r=>setTimeout(r,delay));return x})}
    const submit=GPUQueue.prototype.submit;GPUQueue.prototype.submit=function(...a){window.__submits++;return submit.apply(this,a)}
    window.__gaps=[];let last=0;const f=t=>{if(last)window.__gaps.push(t-last);last=t;requestAnimationFrame(f)};requestAnimationFrame(f)},+delay)
  await p.goto(s.resolvedUrls.local[0]+'?play');await p.waitForFunction(()=>window.__aqpDebug?.state().player,null,{timeout:40000})
  await p.evaluate(()=>{window.__gaps.length=0});await cases[name](p);await p.waitForTimeout(name.startsWith('rain')?14000:9000)
  const before=await p.evaluate(()=>window.__submits);await p.waitForTimeout(1000)
  const r=await p.evaluate(b=>({late:window.__late,alive:window.__submits-b>5,longest:Math.round(Math.max(...window.__gaps))}),before)
  await p.screenshot({path:`${out}/${name}.png`,timeout:8000}).catch(()=>{});await p.close();console.log(JSON.stringify({name,delay:+delay,...r,errors:[...new Set(errors)],count:errors.length}))
}
const names=Object.keys(cases);await Promise.all(names.slice(0,2).map(one));await Promise.all(names.slice(2).map(one));await b.close();await s.close()
