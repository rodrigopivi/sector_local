// The short check of the game in Chrome: it starts, the player walks, gets on a bicycle, rides and gets off, on both renderers.
// `npm run test:smoke` before a card is closed. The full suite does not repeat it: its browser tests go much further.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from '../tools/chrome.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen()
const home=`http://127.0.0.1:${server.httpServer.address().port}/`,url=home+'?play'
test.after(()=>server.close())

for(const webgl of [false,true])test(`start, walk and ride on ${webgl?'WebGL 2':'the default renderer'}`,{timeout:180000},async t=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  // A failed step says what the page reported, which is usually the cause.
  const until=(what,check,arg,timeout=15000)=>page.waitForFunction(check,arg,{timeout}).catch(cause=>{
    throw Error(`${what}: ${errors.join(' | ')||'no error on the page'}`,{cause})
  })
  const player=()=>page.evaluate(()=>window.__aqpDebug.state().player)
  const moved=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
  await page.goto(url)
  await until('the game did not start',()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,120000)
  const {backend}=(await page.evaluate(()=>window.__aqpDebug.state())).renderer
  t.diagnostic(backend)
  if(webgl)assert.equal(backend,'WebGL 2')

  const from=await player()
  await page.keyboard.down('KeyW')
  await until('the player did not walk',a=>{const p=window.__aqpDebug.state().player;return Math.hypot(p.x-a.x,p.z-a.z)>1},from)
  await page.keyboard.up('KeyW')
  const colours=await page.evaluate(async bytes=>{
    const image=new Image()
    image.src='data:image/png;base64,'+bytes
    await image.decode()
    const context=document.createElement('canvas').getContext('2d')
    context.canvas.width=48;context.canvas.height=27
    context.drawImage(image,0,0,48,27)
    const {data}=context.getImageData(0,0,48,27)
    return new Set(Array.from({length:48*27},(_,i)=>[0,1,2].map(c=>data[i*4+c]>>4).join())).size
  },(await page.screenshot()).toString('base64'))
  assert.ok(colours>40,`the picture is almost empty, ${colours} colours`)

  assert.equal(await page.evaluate(()=>window.__aqpDebug.go('bici').placed),true)
  await until('no bicycle to get on',()=>document.querySelector('.walk-hud output').textContent.includes('Subir a la bicicleta'))
  await page.keyboard.press('KeyE')
  await until('the player did not get on',()=>window.__aqpDebug.bikeState()?.phase==='riding')
  const start=await page.evaluate(()=>window.__aqpDebug.bikeState())
  // Another bicycle stands ahead, so turn left first.
  await page.keyboard.down('KeyW');await page.keyboard.down('KeyA')
  await until('the bicycle did not turn',()=>window.__aqpDebug.bikeState().yaw>2.6)
  await page.keyboard.up('KeyA')
  await until('the bicycle did not move',a=>{const b=window.__aqpDebug.bikeState();return Math.hypot(b.x-a.x,b.z-a.z)>1.5},start)
  await page.keyboard.up('KeyW')
  await page.keyboard.down('KeyS')
  await until('the player did not get off',()=>window.__aqpDebug.dismount()==='ok')
  await page.keyboard.up('KeyS')
  await until('the ride did not end',()=>window.__aqpDebug.bikeState()===null)
  assert.ok(moved(start,await player())>1)
  assert.deepEqual(errors,[])
})

// SL_31. Whoever opens the plain address must be in the first mission, not in the guided tour.
test('the plain address starts the first mission',{timeout:120000},async t=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:960,height:540}})
  await page.goto(home)
  await page.waitForSelector('body.walking .clean-plaza[data-state=offer] .accept:enabled',{timeout:100000})
  assert.match(await page.locator('.clean-plaza .brief small').textContent(),/Misi\u00f3n 1/i)
})
