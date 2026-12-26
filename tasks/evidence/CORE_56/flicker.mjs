// node tasks/evidence/CORE_56/flicker.mjs PORT OUT
// The picture keeps one view. Only the shadow layers are told that the view widens, as it does when a bicycle speeds up.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [port,out]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:640}});page.on('pageerror',e=>console.log('ERR',e.message))
  await page.route(/src\/cities\/arequipa\/start\.ts/,async r=>{const a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace(/installDebug\(\{\s*renderer,\s*scene,\s*walk\s*\}\)/,'(window.__g={renderer,scene,walk,camera,lighting},installDebug({renderer,scene,walk}))')})})
  await page.goto(`http://127.0.0.1:${port}/?play&quality=high`)
  await page.waitForFunction(()=>window.__g?.walk.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:90000})
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  await page.evaluate(()=>{const g=window.__g,c=g.lighting.cascades,f=c.updateFrustums
    c.updateFrustums=function(){const old=g.camera.fov;g.camera.fov=window.__told??old;f.call(this);g.camera.fov=old;g.camera.updateProjectionMatrix()}
    // The game stops. From here on only this script draws.
    const draw=g.lighting.render;window.__one=()=>draw('moving');window.__draw=async()=>{for(let i=0;i<8;i++){await new Promise(requestAnimationFrame);draw('moving')}};g.lighting.render=()=>{};g.stop=v=>{g.lighting.render=v?()=>{}:draw}})
  const places={plaza:[30,20,.6],passage:[0,-112,1.57],ugarte:[-200,-311,1.57],mercaderes:[90,-62,-1.57]}
  const size=()=>page.evaluate(()=>window.__g.lighting.cascades.lights.map(l=>+(200*l.shadow.camera.right/l.shadow.mapSize.width).toFixed(3)))
  for(const [name,[x,z,yaw]] of Object.entries(places)){
    await page.evaluate(async([x,z,yaw])=>{window.__told=undefined;window.__g.stop(false);(await import('/src/debug/hooks.ts')).walkHook().place(x,z,yaw)},[x,z,yaw])
    await page.waitForTimeout(1200)
    await page.evaluate(()=>{const g=window.__g;g.stop(true);g.scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=false})})
    const shot=async fov=>{await page.evaluate(v=>{window.__told=v;return window.__draw()},fov);return page.screenshot({type:'png'})}
    const run=async list=>{const shots=[],sizes=[];for(const v of list){shots.push(await shot(v));sizes.push(await size())}return {shots,sizes}}
    const diff=(a,b)=>page.evaluate(async([a,b])=>{const rd=async s=>{const i=await createImageBitmap(await(await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height),g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data}
      const [p,q]=[await rd(a),await rd(b)];let n=0;for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>12)n++;return n},[a.toString('base64'),b.toString('base64')])
    const still=await run([69,69,69,69]),wide=await run([69,69.3,69.6,69.9,70.2,70.5])
    const pairs=async r=>{const o=[];for(let i=1;i<r.shots.length;i++)o.push(await diff(r.shots[i-1],r.shots[i]));return o}
    console.log(name,'| view still:',(await pairs(still)).join(' '),'| view widens:',(await pairs(wide)).join(' '),'| cm of ground in a point:',wide.sizes[0].join('/'),'to',wide.sizes.at(-1).join('/'))
    // The work of one moving frame, with the size kept and, by asking for it anew each time, with the size of the view as before.
    const cost=await page.evaluate(async()=>{const g=window.__g,c=g.lighting.cascades,o={};if(!c.refit)return;const mid=l=>+l.sort((a,b)=>a-b)[l.length>>1].toFixed(2)
      const list={kept:[[],[]],view:[[],[]]};
      for(let r=0;r<8;r++)for(const k of r%2?['kept','view']:['view','kept']){
        c.refit();if(k==='kept'){window.__told=65;c.updateFrustums();window.__told=66;c.updateFrustums()}
        for(let i=0;i<24;i++){await new Promise(requestAnimationFrame);window.__told=73.9+.02*(i%2);if(k==='view')c.refit()
          const t=performance.now();window.__one();if(i>7){list[k][0].push(performance.now()-t);list[k][1].push(g.renderer.info.render.triangles/1e6)}}}
      for(const k in list)o[k]={ms:mid(list[k][0]),millionTriangles:mid(list[k][1])};return o})
    if(cost)console.log('  work of a frame at full speed',JSON.stringify(cost))
    writeFileSync(`${out}/${name}-a.png`,wide.shots[1]);writeFileSync(`${out}/${name}-b.png`,wide.shots[2])
  }
}finally{await browser.close()}
