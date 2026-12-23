// Carries the player through every street with streaming on or off (GEO_09).
//   node tools/geo/stream/ride.mjs DIST ride|stress off|MB [gl] [phone]
// DIST comes from: node tasks/evidence/CORE_25/phone.mjs build DIST
// ride: 1.2 km at 14 m/s, faster than the bicycle. The first lap is cold, the second warm.
// stress: rain, fast reversals and jumps, with parts released again and again.
// phone: a pretend iPhone 14 with the processor slowed four times. Run it alone.
import {chromium,devices} from 'playwright-core'
import {spawn} from 'node:child_process'
const [dist,what,budget,...flags]=process.argv.slice(2),gl=flags.includes('gl'),phone=flags.includes('phone')
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/GEO_09/reports',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage(phone?devices['iPhone 14 landscape']:{viewport:{width:960,height:540}}),problems={}
  const note=t=>{t=t.slice(0,140);problems[t]=(problems[t]??0)+1}
  let requests=0
  page.on('pageerror',e=>note(e.message));page.on('console',m=>['error','warning'].includes(m.type())&&note(m.text()))
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&quality=${phone?'low':'high'}${budget==='off'?'':'&sectors='+budget}`)
  await page.waitForFunction(()=>window.__game?.walk.feet&&__game.residents.ready,null,{timeout:90000})
  await page.waitForTimeout(8000)
  page.on('request',()=>requests++)
  if(phone)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:4})
  const result=await page.evaluate(async what=>{
    const g=window.__game,w=g.walk,B=g.renderer.backend,names=['Calle Mercaderes','Calle San Francisco','Calle Santa Catalina','Moral · Ugarte · Zela']
    const wait=n=>new Promise(r=>setTimeout(r,n)),blocks=w.blocks.length
    const held=()=>{const seen=new Set();let v=0
      for(const n of names)g.scene.children.find(c=>c.name===n).traverse(m=>{if(m.geometry)for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)]){const k=a?.isInterleavedBufferAttribute?a.data:a;if(k&&!seen.has(k)){seen.add(k);if(B.has(k))v+=k.array.byteLength}}})
      return v/1e6}
    let peak=0,sum=0,looks=0
    const sample=()=>{const v=held();peak=Math.max(peak,v);sum+=v;looks++}
    const place=(x,z)=>{w.feet.x=x;w.feet.z=z}
    const line=(points,speed)=>new Promise(done=>{
      let i=0,last=performance.now(),[x,z]=points[0];const frames=[];let n=0
      window.__after=()=>{
        const now=performance.now(),dt=Math.min(.1,(now-last)/1000);frames.push(now-last);last=now
        let left=speed*dt
        while(left>0){const t=points[i+1];if(!t){window.__after=undefined;return done(frames)}
          const d=Math.hypot(t[0]-x,t[1]-z);if(d<=left){[x,z]=t;left-=d;i++}else{x+=(t[0]-x)/d*left;z+=(t[1]-z)/d*left;left=0}}
        place(x,z);if(n++%30===0)sample()
      }})
    const stats=f=>{f=f.slice(2).sort((a,b)=>a-b);const q=v=>+f[Math.floor((f.length-1)*v)].toFixed(1);return {frames:f.length,median:q(.5),p95:q(.95),p99:q(.99),worst:q(1),over50:f.filter(v=>v>50).length,over100:f.filter(v=>v>100).length}}
    const loop=[[0,-20],[60,-62],[180,-62],[67,-62],[67,-430],[-57,-432],[-57,-70],[-40,-50],[0,-20]]
    const out={renderer:B.isWebGPUBackend?'WebGPU':'WebGL 2'}
    if(what==='ride'){out.cold=stats(await line(loop,14));out.atPlaza=+held().toFixed(1);out.warm=stats(await line(loop,14))}
    else{
      const rain=[...document.querySelectorAll('button')].find(b=>/lluvia|rain/i.test(b.textContent+b.title+b.ariaLabel));rain.click();await wait(5000);out.rain=rain.getAttribute('aria-pressed')
      const spots=[[200,-62],[67,-250],[0,-186],[-57,-380],[0,0],[-57,-150],[67,-420]],memory=[],rest=[]
      for(let lap=0;lap<3;lap++){
        for(const [x,z] of spots){place(x,z);sample();await wait(1200);sample()}
        // In the square no street is drawn, so everything may go.
        place(0,0);await wait(10000);sample();rest.push(+held().toFixed(1))
        memory.push(g.renderer.info.memory.geometries)
      }
      const back=[];for(let i=0;i<10;i++)back.push([67,i%2?-160:-120])
      out.reversals=stats(await line(back,14));out.geometriesByLap=memory;out.restingMB=rest
    }
    out.streetMB={peak:+peak.toFixed(1),mean:+(sum/looks).toFixed(1),end:+held().toFixed(1)}
    out.collisionBlocks=[blocks,w.blocks.length];out.geometries=g.renderer.info.memory.geometries
    const s=g.renderer.domElement.dataset.sectors;out.stream=s?.startsWith('{')?JSON.parse(s):s
    return out
  },what)
  console.log(what,budget,phone?'phone settings':'laptop',JSON.stringify({...result,requests,problems}))
}finally{await browser.close();server.kill()}
