// Drive the actual dev switcher through its public controls.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const out=process.argv[2]
mkdirSync(out)
// Instrument only the review server. Count completed releases in the host.
const audit={name:'renderer-lifetime',enforce:'pre',transform(code,id){
  if(id.endsWith('/content/fixtures/cities/harbor.ts')){
    return code+`
      const mount=entry.start
      entry.start=async context=>{
        await mount(context)
        if(parent.failAfterDraw)throw Error('Simulated failure after first draw')
      }
    `
  }
  if(!id.endsWith('/src/renderer.ts'))return
  const guard=`
    import { TSL as engine } from 'three/webgpu'
    import { cameraViewMatrix as view } from 'three/tsl'
    if (engine.cameraViewMatrix !== view) throw Error('Multiple Three.js shader graphs')
  `
  return guard+code.replace('function configure(renderer: WebGPURenderer) {',match=>match+`
    const counters=parent.__renderers??={started:0,disposed:0}
    counters.started++
    const dispose=renderer.dispose.bind(renderer)
    renderer.dispose=()=>{dispose();counters.disposed++}
  `)
}}
const server=await createServer({plugins:[audit],logLevel:'error',cacheDir:'qa-output/SL_01/boot-cache',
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
    const url='http://127.0.0.1:'+server.httpServer.address().port+'/?citySwitch&quality=low&city='
    const live=page.frameLocator('iframe:not([inert])')
    const pick=id=>page.getByRole('button',{name:new RegExp("^"+id+"$","i")}).click()
    async function settled(id){
      await page.locator('body[data-city="'+id+'"]').waitFor({timeout:90000})
      await page.locator('iframe[inert]').waitFor({state:'detached'})
      assert.equal(page.frames().length,2)
      assert.equal(await live.locator('canvas').first().getAttribute('data-backend'),backend)
    }
    async function stage(id,fail=false){
      requests.length=0
      await pick(id)
      if(fail){
        await page.getByText('No se pudo cargar').waitFor()
        await page.locator('iframe[inert]').waitFor({state:'detached'})
      }else await settled(id)
      console.log(backend,id,fail?'rejected':'live',requests.length)
    }
    await page.goto(url+'constructor')
    await page.getByText('Ciudad desconocida').waitFor()
    assert.equal(page.frames().length,1)
    await page.goto(url+'harbor')
    await settled('harbor')
    const isolated=()=>assert.deepEqual(requests.filter(p=>/arequipa|mercaderes|sanFrancisco|santaCatalina|plaza|traversal|pilot|residents/i.test(p)),[])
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
    await live.getByText('Tarde',{exact:true}).click()
    await live.locator('.weather').click()
    await live.locator('.weather[aria-pressed=true]').waitFor()
    await page.screenshot({path:out+'/'+backend+'-rain.jpg'})
    const plaza=page.frames()[1]
    const pose=()=>plaza.evaluate(()=>[...window.__camera.position,...window.__camera.quaternion])
    const sample=()=>plaza.evaluate(async()=>{
      const times=[]
      for(let i=0;i<=60;i++)times.push(await new Promise(requestAnimationFrame))
      const gaps=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b)
      return {median:gaps[29].toFixed(2),p95:gaps[56].toFixed(2)}
    })
    await page.waitForTimeout(1500)
    console.log(backend,'rainy frame ms',await sample())
    const camera=await pose()
    await page.evaluate(()=>{window.failAfterDraw=true})
    await stage('harbor',true)
    await page.evaluate(()=>{window.failAfterDraw=false})
    assert.equal(page.frames()[1],plaza)
    assert.deepEqual(await state(),before)
    await page.screenshot({path:out+'/'+backend+'-failed.jpg'})
    await page.route('**/content/fixtures/cities/harbor.json*',route=>route.abort(),{times:1})
    await stage('harbor',true)
    assert.equal(page.frames()[1],plaza)
    assert.deepEqual(await state(),before)
    assert.equal(await live.locator('.weather').getAttribute('aria-pressed'),'true')
    let unblock
    const blocked=new Promise(resolve=>{unblock=resolve})
    const pattern='**/content/fixtures/cities/harbor.json*'
    await page.route(pattern,async route=>{await blocked;await route.continue().catch(()=>{})},{times:1})
    const pending=page.waitForRequest(pattern)
    await pick('harbor')
    await pending
    await pick('Cancelar')
    await page.locator('iframe[inert]').waitFor({state:'detached'})
    unblock()
    await page.waitForTimeout(200)
    assert.equal(page.frames()[1],plaza)
    assert.deepEqual(await state(),before)
    assert.equal(await live.locator('.weather').getAttribute('aria-pressed'),'true')
    assert.ok((await pose()).every((v,i)=>Math.abs(v-camera[i])<.001),'camera after rollback')
    console.log(backend,'after rollback frame ms',await sample())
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
    await stage('arequipa')
    assert.deepEqual(await state(),before)
    assert.equal(await live.locator('.weather').getAttribute('aria-pressed'),'false')
    await stage('harbor')
    const counts=await page.evaluate(()=>window.__renderers)
    assert.deepEqual(counts,{started:6,disposed:5})
    console.log(backend,counts)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{
  await browser?.close()
  await server.close()
}
