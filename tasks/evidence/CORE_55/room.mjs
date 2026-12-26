import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const [port,out]=process.argv.slice(2),browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const page=await browser.newPage({viewport:{width:1280,height:640}});page.on('pageerror',e=>console.log('ERR',e.message))
await page.route(/src\/cities\/arequipa\/start\.ts/,async r=>{const a=await r.fetch();const b=await a.text();await r.fulfill({response:a,body:b.replace(/installDebug\(\{\s*renderer,\s*scene,\s*walk\s*\}\)/,'(window.__g={renderer,scene,walk,camera,lighting},installDebug({renderer,scene,walk}))')})})
await page.goto(`http://127.0.0.1:${port}/?play&quality=high`)
await page.waitForFunction(()=>window.__g?.walk.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:90000})
const go=async(x,z,yaw)=>{await page.evaluate(async([x,z,yaw])=>(await import('/src/debug/hooks.ts')).walkHook().place(x,z,yaw),[x,z,yaw]);await page.waitForTimeout(1200)}
const off=()=>page.evaluate(async()=>{const {blocks,visible}=await import('/src/blocks.ts'),g=window.__g,names=new Map(blocks.map(b=>[b.name,b]));return {camera:g.camera.position.toArray().map(v=>+v.toFixed(1)),off:g.scene.children.filter(o=>!o.visible).map(o=>[o.name||'(no name)',names.has(o.name)?(visible(names.get(o.name),g.camera.position)?'SHOULD SHOW':'by rule'):'NO RULE',o.children.length])}})
const views={a:[-178,-300,0],b:[-274,-311,1.57],c:[-120,-436,1.57]}
for(const k in views){await go(...views[k]);await page.screenshot({path:`${out}/room-${k}-1.jpg`,type:'jpeg'})}
console.log('before',JSON.stringify(await off()))
const site=await page.evaluate(async()=>{const s=await import('/src/interiors/shelter.ts');const c=s.cafeGlow;return {site:c.site,left:c.left,right:c.right,far:c.far,near:c.near}});console.log(JSON.stringify(site))
const {yaw}=site.site,u=(site.left+site.right)/2,v=(site.far+site.near)/2
await go(10.3,-131.5,Math.PI)
console.log('in cafe',JSON.stringify(await off()))
for(const k in views){await go(...views[k]);await page.screenshot({path:`${out}/room-${k}-2.jpg`,type:'jpeg'})}
console.log('after',JSON.stringify(await off()))
}finally{await browser.close()}
