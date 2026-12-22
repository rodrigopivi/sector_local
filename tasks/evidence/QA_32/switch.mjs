// Watches every frame while the door changes between the procedural and the Blender version.
//   node switch.mjs DIST   DIST made with CORE_25's phone.mjs build
// Counts the frames in which no door at all was drawn, and those in which the door that is shown was
// missing from a sun shadow map that was drawn. Afterwards the picture at rest is compared with one drawn
// anew in full, which shows stale shadows.
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const port=9100+Math.floor(Math.random()*90),out='qa-output/QA_32/switch';mkdirSync(out,{recursive:true})
const s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',process.argv[2],'qa-output/QA_32/reports',String(port)]);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{for(const [name,ctx,gl,slow] of [['phone WebGPU',devices['iPhone 14 landscape'],'',4],['phone WebGL 2',devices['iPhone 14 landscape'],'&gl',4],['desktop WebGPU',{viewport:{width:960,height:600}},'',1],['desktop WebGL 2',{viewport:{width:960,height:600}},'&gl',1]]){
  const c=await b.newContext({...ctx,deviceScaleFactor:1}),p=await c.newPage(),cdp=await c.newCDPSession(p);p.on('pageerror',e=>console.log('PAGE',e.message))
  await p.goto(`http://127.0.0.1:${port}/?play&portal=control&portalAudit&quality=${slow>1?'low':'high'}&t=play${gl}`);await p.waitForFunction(()=>window.__game?.walk.feet&&window.__portal&&window.__game.residents.ready,null,{timeout:80000,polling:50});await p.waitForTimeout(6000)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow})
  const r=await p.evaluate(async()=>{
    const g=window.__game,e=g.renderer.domElement,k=document.createElement('canvas');k.width=300;k.height=200;const x=k.getContext('2d',{willReadFrequently:true})
    let depth=6,sway=0;const hold=cam=>{cam.position.set(66.5,4.4,-453.65+depth);cam.lookAt(69,4.9,-453.65);cam.updateMatrixWorld();window.__portal.update();return !!sway}
    Object.defineProperty(window,'__frame',{get:()=>hold,set(){}})
    const grab=()=>{const w=e.width,h=e.height;x.drawImage(e,w*.25,h*.1,w*.5,h*.8,0,0,300,200);return x.getImageData(0,0,300,200).data}
    const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45)n++;return 100*n/(a.length/4)}
    const rest=ms=>new Promise(q=>setTimeout(q,ms)),one=()=>new Promise(q=>{window.__after=()=>{window.__after=null;q(grab().slice())}})
    const res={},shots={};sway=1;await rest(1500)
    // Follow each door mesh into the draw calls of the picture and of the shadow maps.
    const B=g.renderer.backend,D=B.draw,door=o=>{for(let q=o;q;q=q.parent)if(q.name==='SanFranciscoDoor'||q.name.startsWith('SanFranciscoPortal'))return q.name;return ''}
    let view={},shadow={};B.draw=function(o,i){const n=door(o.object);if(n){const m=o.camera===g.camera?view:o.camera.isOrthographicCamera?shadow:{};m[n]=(m[n]||0)+1}return D.call(this,o,i)}
    async function change(label,act){
      const frames=[],start=grab().slice();let f=performance.now();window.__after=()=>{const n=performance.now();frames.push({ms:n-f,view,shadow,level:document.body.dataset.portal,d:Object.keys(view).length?null:grab().slice()});view={};shadow={};f=performance.now()}
      await rest(300);const from=frames.length;await act();await rest(3000);window.__after=null
      const t=frames.slice(from),empty=t.filter(z=>!Object.keys(z.view).length),wrong=t.filter(z=>Object.keys(z.view).length===1&&Object.keys(z.shadow).length&&!z.shadow[Object.keys(z.view)[0]])
      if(empty[0]){x.putImageData(new ImageData(new Uint8ClampedArray(empty[0].d),300,200),0,0);shots[label]=k.toDataURL('image/png')}
      sway=0;await rest(600);const still=await one(),real=g.lighting.render;await rest(80);g.lighting.render=()=>real(true);const full=await one();g.lighting.render=real;sway=1;await rest(200)
      res[label]={frames:t.length,no_door:empty.length,no_door_ms:Math.round(empty.reduce((n,z)=>n+z.ms,0)),both_doors:t.filter(z=>Object.keys(z.view).length>1).length,wrong_shadow:wrong.length,longest_ms:Math.round(Math.max(...t.map(z=>z.ms))),stale_pct:+diff(still,full).toFixed(2),level:t.at(-1).level}
    }
    await change('first use',()=>window.__portal.switchTo(true));await change('back',()=>window.__portal.switchTo(false));await change('again',()=>window.__portal.switchTo(true))
    await change('to middle',async()=>{depth=0;for(let d=6;d<40;d+=.5){depth=d;await rest(16);if(document.body.dataset.portal==='middle')break}})
    await change('to near',async()=>{for(let d=depth;d>3;d-=.5){depth=d;await rest(16);if(document.body.dataset.portal==='near')break}})
    return {res,shots,size:[e.width,e.height]}})
  console.log('\n'+name,r.size.join('x'));console.table(r.res);for(const [l,u] of Object.entries(r.shots))writeFileSync(`${out}/${(name+' '+l).replace(/ /g,'-')}.png`,Buffer.from(u.split(',')[1],'base64'));await c.close()
}}finally{await b.close();s.kill()}
