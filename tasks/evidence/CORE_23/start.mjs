// Production preview only. Intercept individual local files in disposable contexts.
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const server=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const origin='http://127.0.0.1:'+server.httpServer.address().port
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const fallback=process.argv.includes('--gl')
const measurements={chrome:browser.version(),samples:[]}
const cases=process.argv.includes('--repeat-low')?Array.from({length:3},()=>['low']):[['low'],['high'],['low','delay'],['low','hdr'],['low','residents'],['high','ktx2']]
try{
  for(const [quality,fault] of cases){
    const p=await browser.newPage({viewport:{width:960,height:600}})
    if(fallback)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    const errors=[],blocked=[],external=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(!r.url().startsWith(origin+'/')&&r.url().startsWith('http'))external.push(r.url())})
    if(fault==='delay'){
      await p.route('**/residents-*.bin',async route=>{
        await new Promise(resolve=>setTimeout(resolve,3000))
        await route.continue()
      })
    }else if(fault){
      const glob={hdr:'**/*.hdr',residents:'**/residents-*.bin',ktx2:'**/arm-*.ktx2'}[fault]
      await p.route(glob,route=>{
        blocked.push(new URL(route.request().url()).pathname)
        return route.abort('failed')
      })
    }
    try{
      await p.goto(origin+'/?play&walkAudit&quality='+quality)
      if(fault==='hdr'){
        await p.waitForFunction(()=>document.querySelector('footer').textContent.includes('Recarga'))
      }else{
        await p.waitForSelector('.walk-toggle[data-feet]',{state:'attached',timeout:60000})
        await p.evaluate(()=>{
          const button=document.querySelector('.walk-toggle')
          const [x,,z]=JSON.parse(button.dataset.feet)
          const observer=new MutationObserver(()=>{
            const [a,,b]=JSON.parse(button.dataset.feet)
            if(Math.hypot(x-a,z-b)>.01){
              window.firstMove=performance.now()
              observer.disconnect()
            }
          })
          observer.observe(button,{attributes:true,attributeFilter:['data-feet']})
        })
        await p.keyboard.down('KeyW')
        await p.waitForFunction(()=>window.firstMove)
        await p.keyboard.up('KeyW')
        await p.waitForFunction(()=>{
          const d=document.querySelector('canvas').dataset
          return ['ready','failed'].includes(d.residents)&&['low','high','fallback'].includes(d.paving)
        },null,{timeout:60000})
        await p.waitForTimeout(750)
      }
      const result=await p.evaluate(()=>{
        const d=document.querySelector('canvas').dataset
        const requests=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'))
          .filter(e=>e.name.startsWith(location.origin+'/')).map(e=>({
            path:new URL(e.name).pathname.slice(1)||'index.html',start:Math.round(e.startTime),
            end:Math.round(e.responseEnd),transfer:e.transferSize,body:e.encodedBodySize,
            byMove:window.firstMove!=null&&e.responseEnd<=window.firstMove
          }))
        return {backend:d.backend,moveMs:Math.round(window.firstMove)||null,residents:d.residents,paving:d.paving,
          footer:document.querySelector('footer').textContent,requests}
      })
      const bytes=before=>result.requests.filter(r=>!before||r.byMove).reduce((sum,r)=>sum+r.transfer,0)
      const summary={quality,fault:fault??null,blocked,external,errors,byMove:result.moveMs?bytes(true):null,total:bytes(false),...result}
      measurements.samples.push(summary)
      console.log(quality,fault,result.moveMs,result.residents,result.paving,summary.byMove,summary.total)
      assert.equal(blocked.length,fault&&fault!=='delay'?1:0)
      assert.deepEqual(external,[])
      assert.deepEqual(errors,[])
      if(fault!=='hdr'){
        assert.equal(result.backend,fallback?'WebGL 2':'WebGPU')
        assert.equal(result.residents,fault==='residents'?'failed':'ready')
        assert.equal(result.paving,fault==='ktx2'?'fallback':quality)
        assert.ok(summary.total<30000000)
      }
      if(fault==='delay')assert.ok(result.requests.some(r=>r.path.includes('residents-')&&!r.byMove))
      assert.ok(!result.requests.some(r=>r.path.includes('pilot')))
    }finally{await p.close()}
  }
  writeFileSync(process.argv[2]??'qa-output/CORE_23/start.json',JSON.stringify(measurements,null,2)+'\n')
}finally{await browser.close();await server.close()}
