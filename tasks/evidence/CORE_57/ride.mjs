// node tasks/evidence/CORE_57/ride.mjs PORT OUT [high|medium|low] [wet]
// Rides down Bolognesi over the bridge and counts the frames in which the graphics chip still has the old list of a street.
// Keeps the picture of the first such frame at the bridge, and the one two frames later.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [port,out,quality='high',wet]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:1100,height:720}});page.on('pageerror',e=>console.log('ERR',e.message))
  await page.route(/src\/cities\/arequipa\/start\.ts/,async r=>{const a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace(/installDebug\(\{\s*renderer,\s*scene,\s*walk\s*\}\)/,'(window.__g={renderer,scene,walk,camera,lighting},installDebug({renderer,scene,walk}))')})})
  await page.goto(`http://127.0.0.1:${port}/?play&quality=${quality}`)
  await page.waitForFunction(()=>window.__g?.walk.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:90000})
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  if(wet){await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/lluvia|rain/i.test(b.textContent+b.title+b.ariaLabel))?.click());await page.waitForTimeout(6000)}
  const result=await page.evaluate(async()=>{
    const g=window.__g,Q=g.renderer._attributes,up=Q.update,sent=new Map(),names=new Map();window.__names=names
    g.scene.traverse(m=>{if(/ parts$/.test(m.name))names.set(m.geometry.attributes.partIndex,m)})
    // The version that the chip has, and how many times each list was written.
    Q.update=function(a,t){up.call(this,a,t);if(names.has(a))sent.set(a,a.version)}
    const start=new Map([...names.keys()].map(a=>[a,a.version])),work=[],draw=g.lighting.render
    g.lighting.render=c=>{const t=performance.now();draw(c);work.push(performance.now()-t)}
    // Asked at the moment the player's camera draws a street, not after the frame: another pass may send the list too late.
    const B=g.renderer.backend,put=B.draw,meshes=new Set(names.values());let late=[]
    B.draw=function(o,i){if(o.camera===g.camera&&meshes.has(o.object)){const a=o.object.geometry.attributes.partIndex;if((sent.get(a)??-1)<a.version)late.push(o.object.name)}return put.call(this,o,i)}
    const old=()=>{const l=late;late=[];return l}
    const streets={};let shot,picture
    // The picture that is on the screen now, and the next one.
    const kept=async()=>{const grab=async()=>{const b=await createImageBitmap(g.renderer.domElement),c=new OffscreenCanvas(b.width,b.height);c.getContext('2d').drawImage(b,0,0);const f=new FileReader();return new Promise(async d=>{f.onload=()=>d(f.result);f.readAsDataURL(await c.convertToBlob({type:'image/jpeg',quality:.8}))})}
      const now=await grab();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return [now,await grab()]}
    let frames=0,bad=0
    const ride=async list=>{let [x,z]=list[0]
      for(const [tx,tz] of list.slice(1)){const n=Math.ceil(Math.hypot(tx-x,tz-z)/.2),x0=x,z0=z
        for(let i=1;i<=n;i++){g.walk.feet.x=x0+(tx-x0)*i/n;g.walk.feet.z=z0+(tz-z0)*i/n;await new Promise(requestAnimationFrame)
          frames++;const o=old();if(o.length){bad++;if(!shot&&o.some(s=>/su puente/.test(s))&&x<-445&&g.camera.matrixWorld.elements[8]<-.9){shot=[g.walk.feet.x,g.walk.feet.z].map(v=>+v.toFixed(1));picture=await kept()}for(const s of o)streets[s]=(streets[s]??0)+1;}}
        [x,z]=[tx,tz]}}
    const {walkHook}=await import('/src/debug/hooks.ts')
    // Once looking ahead, then on the bridge in four directions.
    await ride([[-330,54],[-470,54],[-520,52]])
    for(let k=0;k<8;k+=2){walkHook().place(-487,54,k*Math.PI/4);for(let i=0;i<40;i++)await new Promise(requestAnimationFrame);late=[];await ride([[-462,54.5],[-505,52.8],[-462,54.5]])}
    const o={frames,'frames with an old list':bad,streets,'lists written':[...start].reduce((s,[a,v])=>s+a.version-v,0),'median work ms':+work.sort((a,b)=>a-b)[work.length>>1].toFixed(2)}
    if(shot)o['pictures at']=shot;return {o,picture}})
  console.log(quality,wet?'wet':'dry',JSON.stringify(result.o))
  result.picture?.forEach((p,i)=>writeFileSync(`${out}/${i?'two-frames-later':'flash'}.jpg`,Buffer.from(p.split(',')[1],'base64')))
}finally{await browser.close()}
