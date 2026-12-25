// The game must start and show the same ground when the worker cannot load, and leave no worker behind.
//   node tasks/evidence/ENG_02/fallback.mjs DIST OUT   (DIST from tools/engine/profile/build.mjs)
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {serve,launch,open} from '../../../tools/engine/profile/open.mjs'
const [dist,out]=process.argv.slice(2),site=await serve(dist),result={};mkdirSync(out,{recursive:true})
for(const webgl of [false,true])for(const way of ['worker','refused']){
  const b=await launch()
  try{
    const {page}=await open(b,'about:blank',{webgl,ready:false}),warnings=[];page.on('console',m=>/worker/i.test(m.text())&&warnings.push(m.text().slice(0,90)))
    if(way==='refused')await page.route('**/ground.worker*',r=>r.abort())
    await page.goto(site.url+'?play&quality=high',{waitUntil:'commit'});await page.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:120000})
    const ground=await page.evaluate(async()=>{const o={};for(const m of __game.scene.children)if(m.isMesh&&m.geometry.attributes.position.count>5e4){const h=[];for(const a of [m.geometry.attributes.position,m.geometry.attributes.normal,m.geometry.index])if(a)h.push([...new Uint8Array(await crypto.subtle.digest('SHA-1',a.array))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join(''));o[m.geometry.attributes.position.count]=h}return o})
    result[(webgl?'webgl ':'webgpu ')+way]={ground,warnings,workers:page.workers().filter(w=>/ground/.test(w.url())).length}
  }finally{await b.close()}
}
await site.close();writeFileSync(out+'/fallback.json',JSON.stringify(result,null,1));console.log(JSON.stringify(result))
for(const g of ['webgpu ','webgl ']){assert.deepEqual(result[g+'worker'].ground,result[g+'refused'].ground);assert.ok(Object.keys(result[g+'worker'].ground).length);assert.equal(result[g+'worker'].warnings.length,0);assert.ok(result[g+'refused'].warnings.length);assert.equal(result[g+'worker'].workers,0)}
console.log('same ground in every way')
