// Run from the candidate checkout with a clean, dependency-installed baseline.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [control,out]=process.argv.slice(2)
assert.ok(control&&out,'Expected baseline root and a fresh output directory')
mkdirSync(out)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const results={}
try{
  for(const [name,root] of [['control',control],['candidate','.']]){
    const server=await createServer({root:resolve(root),logLevel:'error',
      cacheDir:resolve('qa-output/SZ_01/cache-'+name),server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
    try{
      await server.listen()
      for(const gl of [false,true]){
        const backend=gl?'gl':'gpu'
        const page=await browser.newPage({viewport:{width:960,height:600}})
        const errors=[]
        page.on('pageerror',e=>errors.push(e.message))
        await page.addInitScript(gl=>{
          if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
          let n=33
          Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
        },gl)
        await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?quality=low&walkAudit&pilot=mercaderes')
        await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&window.__residents?.ready,null,{timeout:90000})
        assert.equal(await page.locator('canvas[data-backend]').first().getAttribute('data-backend'),gl?'WebGL 2':'WebGPU')
        await page.evaluate(async()=>{
          window.walk=(await import('/src/debug/hooks.ts')).walkHook()
          window.walk.place(120.877,-69.506,0)
        })
        for(const stage of ['approach','greeting','resume']){
          if(stage==='greeting'){
            await page.keyboard.press('e')
            await page.locator('dialog[open]').waitFor()
          }
          if(stage==='resume'){
            await page.keyboard.press('Escape')
            await page.locator('dialog[open]').waitFor({state:'detached'})
          }
          await page.waitForTimeout(1200)
          const id=[name,backend,stage].join('-')
          results[id]=await page.evaluate(async()=>{
            const gaps=[]
            let last
            for(let i=0;i<=60;i++){
              const t=await new Promise(requestAnimationFrame)
              if(i)gaps.push(t-last)
              last=t
            }
            gaps.sort((a,b)=>a-b)
            const {drawCalls,triangles,geometries,textures}=window.__aqpDebug.perf()
            const c=window.__camera
            return {pose:[...c.position,...c.quaternion,c.fov,c.zoom],drawCalls,triangles,geometries,textures,
              p95:+gaps[56].toFixed(2),max:+gaps[59].toFixed(2),
              blocks:[window.walk.player.blocks.length,window.__residents.blocks.length]}
          })
          console.log(id,results[id].drawCalls,results[id].p95)
          await page.screenshot({path:out+'/'+id+'.jpg',quality:85})
        }
        assert.deepEqual(errors,[])
        await page.close()
      }
    }finally{await server.close()}
  }
}finally{
  writeFileSync(out+'/report.json',JSON.stringify({browser:browser.version(),results},null,2)+'\n')
  await browser.close()
}
for(const backend of ['gl','gpu']){
  for(const stage of ['approach','greeting','resume']){
    const key=backend+'-'+stage
    const a=results['control-'+key],b=results['candidate-'+key]
    assert.deepEqual(b.blocks,a.blocks)
    assert.ok(b.pose.every((v,i)=>Math.abs(v-a.pose[i])<.001),key)
  }
}
