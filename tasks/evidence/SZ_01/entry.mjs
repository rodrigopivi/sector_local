// Pass a retained production dist, the candidate dist and a fresh output file.
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [base,candidate,out]=process.argv.slice(2)
assert.ok(base&&candidate&&out&&resolve(base)!==resolve(candidate))
const servers=[],samples=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const dir of [base,candidate])
    servers.push(await preview({build:{outDir:resolve(dir)},preview:{host:'127.0.0.1',port:0,open:false},logLevel:'error'}))
  for(const gl of [false,true])for(const pilot of [false,true])for(const i of (gl!==pilot?[1,0]:[0,1])){
    const page=await browser.newPage({viewport:{width:960,height:600}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(gl=>{
      if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
      performance.setResourceTimingBufferSize(500)
      const observer=new MutationObserver(()=>{
        const feet=document.querySelector('.walking .walk-toggle')?.dataset.feet
        if(!feet)return
        window.walkReady={ms:performance.now(),feet:JSON.parse(feet)}
        observer.disconnect()
      })
      observer.observe(document,{attributes:true,subtree:true,childList:true})
    },gl)
    const url='http://127.0.0.1:'+servers[i].httpServer.address().port+'/?quality=low&walkAudit&'+(pilot?'pilot=mercaderes':'play')
    for(const warm of [false,true]){
      await page.goto(url)
      await page.waitForFunction(()=>window.walkReady,null,{timeout:90000})
      const sample=await page.evaluate(()=>{
        const {ms,feet}=window.walkReady
        const files=performance.getEntriesByType('resource').filter(r=>r.responseEnd<=ms)
        const sum=key=>files.reduce((n,r)=>n+r[key],0)
        return {backend:document.querySelector('canvas').dataset.backend,ms:Math.round(ms),feet,
          resourceBytes:sum('encodedBodySize'),transferBytes:sum('transferSize'),
          pilotFiles:files.map(r=>new URL(r.name).pathname).filter(p=>p.includes('pilot'))}
      })
      assert.equal(sample.backend,gl?'WebGL 2':'WebGPU')
      assert.deepEqual(errors,[])
      assert.equal(sample.pilotFiles.length,pilot?2:0)
      assert.equal(sample.feet[0]>100,pilot)
      samples.push({build:i?'candidate':'base',pilot,warm,...sample})
      console.log(i,pilot,warm,sample.backend,sample.ms,sample.transferBytes)
    }
    await page.close()
  }
  writeFileSync(out,JSON.stringify({chrome:browser.version(),samples},null,2)+'\n',{flag:'wx'})
}finally{
  await browser.close()
  for(const server of servers)await server.close()
}
