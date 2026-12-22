// Laptop, pretend iPhone 14, processor slowed four times: frame rate from the first picture until the crowd is complete,
// and the graphics memory asked for.   node arrival.mjs PHONE DIST
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const [phone,dist]=process.argv.slice(2),port=8700+Math.floor(Math.random()*90),s=spawn('node',[phone,'serve',dist,'qa-output/CORE_27/arrivals',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),c=await b.newContext({...devices['iPhone 14 landscape']}),p=await c.newPage(),cdp=await c.newCDPSession(p);p.on('pageerror',e=>console.log('PAGE',e.message))
try{
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
  await p.addInitScript(()=>{const f=window.__f=[];let n=0;const go=t=>{if((window.__drew??0)!==n){n=window.__drew;f.push(t)}requestAnimationFrame(go)};requestAnimationFrame(go)
    window.__mb=0;const D=GPUDevice.prototype,B=D.createBuffer,T=D.createTexture,size={r8unorm:1,rg8unorm:2,rgba16float:8,rg16float:4,r16float:2},keep=(o,n)=>{__mb+=n;const d=o.destroy.bind(o);let on=true;o.destroy=()=>{if(on)__mb-=n;on=false;d()};return o}
    D.createBuffer=function(d){return keep(B.call(this,d),d.size/1e6)};D.createTexture=function(d){const z=d.size;return keep(T.call(this,d),(z.width??z[0])*(z.height??z[1]??1)*(z.depthOrArrayLayers??z[2]??1)*(size[d.format]??4)*(d.sampleCount??1)*((d.mipLevelCount??1)>1?4/3:1)/1e6)}})
  await p.goto(`http://127.0.0.1:${port}/?play&quality=low&t=play`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000,polling:50});const done=await p.evaluate(()=>performance.now());await p.waitForTimeout(6000)
  console.log(JSON.stringify(await p.evaluate(done=>{const at=__f[0],stat=(a,z)=>{const l=__f.filter(t=>t>=a&&t<z),d=l.slice(1).map((t,i)=>t-l[i]).sort((x,y)=>x-y);return {fps:+(d.length/(l.at(-1)-l[0])*1000).toFixed(1),median:Math.round(d[d.length>>1]),p95:Math.round(d[Math.floor(d.length*.95)]),worst:Math.round(d.at(-1)),over100:d.filter(x=>x>100).length}}
    return {firstPicture:Math.round(at),crowdComplete:Math.round(done),arriving:stat(at,done),after:stat(done+3000,1e9),MB:Math.round(__mb)}},done)))
}finally{await b.close();s.kill()}
