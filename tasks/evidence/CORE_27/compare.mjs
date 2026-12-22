// Laptop checks on a pretend iPhone 14. PHONE is CORE_25's phone.mjs, DIST a build made with it.
//   node compare.mjs PHONE DIST pictures OUT   kept shadows against a full redraw of the same moment
//   node compare.mjs PHONE DIST cost           time and graphics memory with the processor slowed four times
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process';import {writeFileSync} from 'node:fs'
const [phone,dist,mode,out,gl]=process.argv.slice(2),port=8470+Math.floor(Math.random()*100)
const s=spawn('node',[phone,'serve',dist,'qa-output/CORE_27/reports',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),c=await b.newContext({...devices['iPhone 14 landscape']}),p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,200))})
try{
  await p.goto(`http://127.0.0.1:${port}/?play&quality=low&cap=60&t=play${gl?"&gl":""}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:60000});await p.waitForTimeout(6000)
  await p.evaluate(()=>{
    window.places={plaza:[0,30],corner:[50,-45],mercaderes:[140,-62]}
    window.path=(x,z)=>{const s=performance.now();return c=>{const t=(performance.now()-s)/1000,a=t*.7;c.position.set(x+Math.sin(t*.5)*3,2,z+t*.6);c.lookAt(c.position.x+Math.sin(a)*20,1.6,c.position.z-Math.cos(a)*20);c.updateMatrixWorld();return true}}
  })
  if(mode==='cost'){
    const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
    console.log(JSON.stringify(await p.evaluate(async()=>{const r={},g=window.__game,render=g.lighting.render
      for(const [n,[x,z]] of Object.entries(places)){window.__frame=path(x,z);await new Promise(q=>setTimeout(q,2000));const ms=[],from=performance.now();let a=0;const f=g.lighting.render;g.lighting.render=v=>{const t=performance.now();f(v);ms.push(performance.now()-t)};await new Promise(q=>setTimeout(q,8000));g.lighting.render=f
        const fps=ms.length/((performance.now()-from)/1000);ms.sort((a,b)=>a-b);r[n]={fps:+fps.toFixed(1),p50:+ms[ms.length>>1].toFixed(1),p95:+ms[Math.floor(ms.length*.95)].toFixed(1)}}
      const e=g.renderer.domElement;return {size:[e.width,e.height],...r}})))
  }else{
    const shots=await p.evaluate(async()=>{const g=window.__game,e=g.renderer.domElement,k=document.createElement('canvas');k.width=e.width;k.height=e.height;const x=k.getContext('2d',{willReadFrequently:true}),grab=()=>{x.drawImage(e,0,0);return x.getImageData(0,0,k.width,k.height)},res=[]
      // Three draws a shadow map once per animation frame. Pretend that the next one has begun.
      const tick=()=>g.renderer._nodes.nodeFrame.update(),real=g.renderer._renderObjects;let layers=0;g.renderer._renderObjects=function(l,cam,...a){if(l.length>1&&cam.isOrthographicCamera)layers++;return real.call(this,l,cam,...a)}
      for(const [n,[px,pz]] of Object.entries(places)){window.__frame=path(px,pz);await new Promise(q=>setTimeout(q,1500));let left=12,skip=0
        await new Promise(done=>{window.__after=()=>{if(skip++%7||!left)return;const kept=grab(),ku=left===6?k.toDataURL('image/png'):null;tick();g.lighting.render(false);const again=grab();tick();layers=0;g.lighting.render(true);const full=grab(),redrawn=layers
          const d=(a,b)=>{let far=0,sum=0;for(let i=0;i<a.data.length;i+=4){const v=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]));sum+=v;if(v>24)far++}return [+(sum/a.data.length*4).toFixed(3),+(far/a.data.length*400).toFixed(3)]}
          const h=[0,0];for(let i=0;i<full.data.length;i+=400)h[0]=Math.max(h[0],full.data[i])
          res.push({n,redrawn,noise:d(kept,again),diff:d(kept,full),bright:h[0],kept:ku,full:ku&&k.toDataURL('image/png')});if(!--left){window.__after=null;done()}}})}
      return res})
    for(const n of ['plaza','corner','mercaderes']){const l=shots.filter(s=>s.n===n);console.log(n,'mean difference (0-255), worst',Math.max(...l.map(s=>s.diff[0])),'| pixels off by more than 24, worst %',Math.max(...l.map(s=>s.diff[1])),'| same moment twice',Math.max(...l.map(s=>s.noise[1])),'| layers redrawn for the comparison',Math.min(...l.map(s=>s.redrawn)),'| brightest',l[0].bright)
      const k=l.find(s=>s.kept);for(const w of ['kept','full'])writeFileSync(`${out}/${n}-${w}.png`,Buffer.from(k[w].split(',')[1],'base64'))}
  }
  // The tail holds the memory estimate made by the probe.
  await p.waitForTimeout(11000)
}finally{await b.close();s.kill()}
