import {createServer} from 'vite'
import {launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await server.listen()
const browser=await launch()
try{
 for(const gl of [true,false])for(const pilot of [false,true]){
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(instrument,gl)
  await page.addInitScript(()=>{
    window.calls=0
    for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
      if(!proto)continue
      for(const key of ['draw','drawIndexed','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
        const fn=proto[key]
        if(fn)proto[key]=function(...args){window.calls++;return fn.apply(this,args)}
      }
    }
  })
  await page.goto(server.resolvedUrls.local[0]+'?quality=low&walkAudit&play'+(pilot?'&pilot=mercaderes':''))
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&window.__residents?.ready,null,{timeout:90000})
  for(const cold of [true,false]){
    const sample=await page.evaluate(async()=>{
      const hook=(await import('/src/debug/hooks.ts')).walkHook()
      window.qaFrames=[]
      let count=0,sync=0
      for(let i=0;i<4;i++)for(const place of ['pasaje','bici','calle','catalina','monasterio','plaza']){
        const before=window.calls
        if(window.__aqpDebug.go(place).placed)count++
        hook.place(121.8189,-66.6042,0)
        count++
        if(window.calls!==before)sync++
        await new Promise(resolve=>setTimeout(resolve,120))
      }
      return {count,sync,frames:window.qaFrames}
    })
    const {frames,...result}=sample
    console.log(JSON.stringify({gl,pilot,cold,...result,...frameStats(frames),errors}))
    assert.equal(result.count,48)
    assert.equal(result.sync,0)
    assert.ok(frames.length>5)
    assert.deepEqual(errors,[])
  }
  await page.close()
 }
}finally{await browser.close();await server.close()}
