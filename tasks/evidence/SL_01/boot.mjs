// Review harness only. Each real game entry owns its own browsing context.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const out=process.argv[2]
mkdirSync(out)
const server=await createServer({logLevel:'error',cacheDir:'qa-output/SL_01/boot-cache',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  for(const gl of [false,true]){
    const backend=gl?'WebGL 2':'WebGPU'
    const page=await browser.newPage({hasTouch:gl,viewport:gl?{width:390,height:844}:{width:960,height:600}})
    const requests=[],errors=[]
    page.on('request',r=>requests.push(new URL(r.url()).pathname))
    page.on('pageerror',e=>errors.push(e.message))
    if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.route('**/review.html',route=>route.fulfill({contentType:'text/html',
      body:'<style>iframe{position:absolute;inset:0;width:100%;height:100%;border:none}</style><body></body>'}))
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/review.html')
    async function stage(id,fail=false){
      requests.length=0
      await page.evaluate(id=>{
        const frame=document.createElement('iframe')
        frame.id='candidate'
        frame.style.visibility='hidden'
        frame.inert=true
        frame.src='/?quality=low&walkAudit&play&city='+encodeURIComponent(id)
        document.body.append(frame)
      },id)
      const candidate=page.frameLocator('#candidate')
      await candidate.locator('body[data-city],body[data-city-error]').waitFor({state:'attached',timeout:90000})
      if(fail){
        assert.equal(await candidate.locator('body').getAttribute('data-city-error'),'true')
        await page.locator('#candidate').evaluate(node=>node.remove())
      }else{
        assert.equal(await candidate.locator('body').getAttribute('data-city'),id)
        await candidate.locator('canvas[data-backend]').first().waitFor({state:'attached'})
        assert.equal(await candidate.locator('canvas').first().getAttribute('data-backend'),backend)
        await page.locator('#candidate').evaluate(node=>{
          document.querySelector('#live')?.remove()
          node.id='live'
          node.inert=false
          node.style.visibility='visible'
        })
      }
      assert.equal(page.frames().length,2)
      console.log(backend,id,fail?'rejected':'live',requests.length)
    }
    const live=page.frameLocator('#live')
    const isolated=()=>assert.deepEqual(requests.filter(p=>/arequipa|mercaderes|sanFrancisco|santaCatalina|plaza|traversal|pilot|residents/i.test(p)),[])
    await stage('harbor')
    isolated()
    await page.screenshot({path:out+'/'+backend+'-harbor.jpg'})
    const first=page.frames()[1]
    await page.route('**/src/cities/arequipa/start.ts*',route=>route.abort(),{times:1})
    await stage('arequipa',true)
    assert.equal(page.frames()[1],first)
    await stage('arequipa')
    assert.ok(first.isDetached())
    const button=live.locator('.walk-toggle[data-feet]')
    await button.waitFor({state:'attached'})
    const state=()=>button.evaluate(b=>[JSON.parse(b.dataset.feet),JSON.stringify(localStorage)])
    const before=await state()
    console.log(backend,'spawn',before[0])
    assert.deepEqual(before[0],[0,.055,35])
    await stage('constructor',true)
    isolated()
    assert.deepEqual(await state(),before)
    const plaza=page.frames()[1]
    await page.route('**/content/fixtures/cities/harbor.json*',route=>route.abort(),{times:1})
    await stage('harbor',true)
    assert.equal(page.frames()[1],plaza)
    assert.deepEqual(await state(),before)
    // Exercise the surviving entry with real browser events, including touch.
    if(gl){
      const client=await page.context().newCDPSession(page)
      const pad=await live.locator('.pad').boundingBox()
      assert.ok(pad)
      const touch=(type,dy)=>client.send('Input.dispatchTouchEvent',{type,
        touchPoints:type==='touchEnd'?[]:[{x:pad.x+pad.width/2,y:pad.y+pad.height/2+dy}]})
      await touch('touchStart',0)
      await touch('touchMove',-25)
      await page.waitForTimeout(650)
      await touch('touchEnd',0)
    }else{
      await button.focus()
      await page.keyboard.down('w')
      await page.waitForTimeout(650)
      await page.keyboard.up('w')
    }
    const [x,,z]=(await state())[0]
    assert.ok(Math.hypot(x,z-35)>.1,'walking after rollback')
    console.log(backend,'after movement',x,z)
    await stage('harbor')
    isolated()
    assert.ok(plaza.isDetached())
    assert.equal(await live.locator('.walk-toggle').count(),0)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{
  await browser?.close()
  await server.close()
}
