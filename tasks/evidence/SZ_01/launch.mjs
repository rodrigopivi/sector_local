// Run after npm run build, from the root. Keep GPU checks serial.
import assert from 'node:assert/strict'
import {preview} from 'vite'
import {chromium} from 'playwright-core'

const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}})
let browser
try{
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  console.log(browser.version())
  for(const gl of [false,true]){
    for(const [query,id] of [['play',null],['pilot=mercaderes','mercaderes'],
      ['pilot=mercaderes&night','night'],['pilot=portales','portales']]){
      const page=await browser.newPage({viewport:{width:960,height:600}})
      const errors=[],requests=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{
        const path=new URL(r.url()).pathname
        if(path.includes('pilot'))requests.push(path)
      })
      if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
      await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?quality=low&walkAudit&'+query)
      await page.waitForSelector('.walking .walk-toggle',{timeout:90000})
      const backend=await page.locator('canvas[data-backend]').first().getAttribute('data-backend')
      assert.equal(backend,gl?'WebGL 2':'WebGPU')
      assert.deepEqual(errors,[])
      assert.deepEqual(requests.filter(p=>!id||p.startsWith('/pilot/')),id?['/pilot/'+id+'/pack.json']:[])
      console.log(gl?'WebGL2':'WebGPU',query,requests)
      await page.close()
    }
  }
}finally{
  await browser?.close()
  await server.close()
}
