// node ride.mjs PORT SECONDS SPEED OUT [query]
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const [port,secs,speed,out,extra='']=process.argv.slice(2),root=process.cwd()
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:960,height:480}}),problems={},note=t=>{t=t.slice(0,260);problems[t]=(problems[t]??0)+1}
  page.on('pageerror',e=>note(e.message));page.on('console',m=>['error','warning'].includes(m.type())&&note(m.text()))
  if(extra.includes('gl=1'))await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.route(/src\/cities\/arequipa\/start\.ts/,async r=>{const a=await r.fetch();let b=await a.text();const c=b.replace(/installDebug\(\{\s*renderer,\s*scene,\s*walk\s*\}\)/,'(window.__g={renderer,scene,walk,camera,lighting},installDebug({renderer,scene,walk}))');if(c===b)throw Error('no hook');await r.fulfill({response:a,body:c})})
  await page.goto(`http://127.0.0.1:${port}/?play&quality=high${extra}`)
  await page.waitForFunction(()=>window.__g?.walk.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:90000})
  await page.waitForTimeout(3000)
  if(extra.includes('wet'))await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/lluvia|rain/i.test(b.textContent+b.title+b.ariaLabel))?.click())
  // The same places before and after, each in four directions.
  const spots=[[-178,-400],[-274,-400],[-274,-311],[-300,-308.5],[-178,-436],[-243,-190],[-274,-150],[-178,-250]]
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  const tour=async()=>{const all={};for(const [x,z] of spots)for(const yaw of [0,1.57,3.14,4.71]){
    await page.evaluate(async([x,z,yaw])=>{const h=await import('/src/debug/hooks.ts');h.walkHook().place(x,z,yaw)},[x,z,yaw])
    await page.waitForTimeout(260);const k=x+','+z+','+yaw
    all[k]=await page.evaluate(()=>{const g=window.__g;const c=g.renderer.info.render;return {tri:c.triangles,calls:c.drawCalls}});all[k].png=await page.screenshot({type:'jpeg',quality:60})}return all}
  const before=await tour()
  const result=await page.evaluate(async({secs,speed})=>{
    const g=window.__g,{renderer,scene,walk,camera}=g,B=renderer.backend,Q=renderer._attributes
    const {Frustum,Matrix4}=await import('/node_modules/three/src/math/Frustum.js').then(async f=>({...f,...await import('/node_modules/three/src/math/Matrix4.js')}))
    // What is really drawn for the player's camera
    let drawn=new Map(),bad=new Map();const draw=B.draw
    B.draw=function(o,i){
      if(o.camera===camera){
        let why='ok'
        const p=o.getDrawParameters();if(!p||!p.vertexCount)why='no vertices'
        const idx=o.getIndex(),all=[...(idx?[idx]:[]),...o.getVertexBuffers()]
        for(const a of all)if(!B.get(a).buffer&&!B.get(a).bufferGPU)why='no buffer'
        if(o.geometry!==o.object.geometry)why='old geometry'
        const own=o.object.geometry.attributes
        for(const a of o.getAttributes())if(a.name===undefined)why='?'
        drawn.set(o.object,why)
      }
      return draw.call(this,o,i)}
    const names=await import('/src/sectors.ts').then(m=>m.sectors),blocks=await import('/src/blocks.ts')
    const wanted=[];scene.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh){let n=o,s;while(n&&!s){s=blocks.blocks.find(b=>b.name===n.name)?.name;n=n.parent}if(s)wanted.push({o,s})}})
    const f=new Frustum(),m=new Matrix4(),faults={},trace=[];let frames=0
    const vis=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return n.name||'unnamed';return ''}
    const stateOf=()=>{const s=renderer.domElement.dataset.sectors;const {parts,bytes,released,loaded}=JSON.parse(s);return {parts,MB:+(bytes/1e6).toFixed(1),released,loaded}}
    const check=()=>{
      m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);f.setFromProjectionMatrix(m,renderer.coordinateSystem)
      for(const {o,s} of wanted){
        const hidden=vis(o),b=blocks.blocks.find(b=>b.name===s),should=blocks.visible(b,camera.position)
        let what
        if(should&&hidden&&!/Jerusal/.test(hidden))what='hidden by '+hidden
        else if(!hidden&&f.intersectsObject(o)){const d=drawn.get(o);if(!d)what='not drawn';else if(d!=='ok')what=d}
        if(what){const k=s+' / '+(o.name||'-')+' : '+what,v=faults[k]??={n:0,first:frames,x:Math.round(camera.position.x),z:Math.round(camera.position.z)};v.n++;v.last=frames}
      }
      drawn=new Map();frames++}
    const W=[[-57,-300],[-57,-432],[-120,-436],[-178,-436],[-178,-311],[-243,-311.4],[-275,-310],[-334,-304],[-357,-296],[-330,-330],[-300,-400],[-270,-460],[-250,-500],[-230,-548],[-150,-556],[-60,-552],[-57,-432],[-178,-436],[-274,-436],[-274,-311],[-178,-311],[-178,-190],[-243,-190],[-310,-192],[-390,-205],[-380,-240],[-357,-296],[-300,-308.5],[-243,-311],[-57,-309],[0,-309],[67,-309],[67,-186],[0,-186],[-57,-186]]
    const {createTraversal}=await import('/src/traversal.ts')
    let i=0,[x,z]=W[0],last=performance.now();const t0=last
    await new Promise(done=>{const step=()=>{
      const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now
      check()
      let left=speed*dt
      while(left>0){const t=W[(i+1)%W.length],d=Math.hypot(t[0]-x,t[1]-z);if(d<=left){[x,z]=t;left-=d;i++;trace.push([i,Math.round((now-t0)/1000),stateOf()])}else{x+=(t[0]-x)/d*left;z+=(t[1]-z)/d*left;left=0}}
      const F=walk.feet;F.x=x;F.z=z
      if(now-t0>secs*1000)return done()
      requestAnimationFrame(step)};requestAnimationFrame(step)})
    return {frames,meshes:wanted.length,state:stateOf(),laps:i/W.length,faults,trace:trace.filter((_,i)=>i%6===0)}
  },{secs:+secs,speed:+speed})
  const after=await tour()
  const cmp=await page.evaluate(async L=>{const rd=async s=>{const i=await createImageBitmap(await(await fetch('data:image/jpeg;base64,'+s)).blob()),c=new OffscreenCanvas(240,120),g=c.getContext('2d');g.drawImage(i,0,0,240,120);return g.getImageData(0,0,240,120).data}
    const o={};for(const [k,a,b] of L){const p=await rd(a),q=await rd(b);let n=0;for(let i=0;i<p.length;i+=4)if(Math.max(...[0,1,2].map(j=>Math.abs(p[i+j]-q[i+j])))>24)n++;o[k]=+(400*n/p.length).toFixed(1)}return o},Object.keys(before).map(k=>[k,before[k].png.toString('base64'),after[k].png.toString('base64')]))
  const worst=Object.entries(cmp).sort((a,b)=>b[1]-a[1]).slice(0,8);console.log('pictures',JSON.stringify(worst.map(([k,v])=>[k,v+'%',before[k].tri,after[k].tri])))
  worst.slice(0,3).forEach(([k],i)=>{writeFileSync(out+`-${i}-before.jpg`,before[k].png);writeFileSync(out+`-${i}-after.jpg`,after[k].png)})
  writeFileSync(out+'.json',JSON.stringify({...result,problems},null,1))
  const F=Object.entries(result.faults).sort((a,b)=>b[1].n-a[1].n);console.log(JSON.stringify({frames:result.frames,state:result.state,laps:result.laps,problems},null,1));for(const [k,v] of F.slice(0,40))console.log(k,JSON.stringify(v))
}finally{await browser.close()}
