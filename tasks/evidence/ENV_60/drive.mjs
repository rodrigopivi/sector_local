import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
// The door used as a player would: keys, touch, a bicycle and a reload. node tasks/evidence/ENV_60/drive.mjs [webgl]
const gl=process.argv.includes('webgl'),port=9600+Math.floor(Math.random()*300)
// One parked bicycle is set down in the passage, for this run only.
// The development hook that places the player is made reachable, also only here.
const near={name:'near',enforce:'pre',transform:(c,id)=>id.endsWith('/vehicles/parking.ts')?c.replace('-27.5,-39.05,half','12.4,-120.4,half')
  :id.endsWith('/src/walk.ts')?c.replace('registerWalk({','registerWalk((window as any).__place={'):undefined}
const server=await createServer({plugins:[near],logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),errors=[]
async function open(options){
  const page=await(await browser.newContext(options)).newPage()
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=low&interiors`);await ready(page)
  return page
}
const ready=page=>page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
const feet=page=>page.evaluate(()=>window.__aqpDebug.state().player)
const says=page=>page.locator('.walk-hud output').innerText()
const put=(page,x,z,yaw)=>page.evaluate(([x,z,yaw])=>{window.__place.place(x,z,yaw)},[x,z,yaw])
const said=(page,pattern)=>page.waitForFunction(p=>new RegExp(p).test(document.querySelector('.walk-hud output').textContent),pattern,{timeout:8000})
const ok=(name,extra='')=>console.log('ok',name,extra)
try{
  let p=await open({viewport:{width:960,height:540}})
  console.log('backend',(await p.evaluate(()=>window.__aqpDebug.state())).renderer.backend)
  const key=async(code,ms)=>{await p.keyboard.down(code);await p.waitForTimeout(ms);await p.keyboard.up(code)}
  await put(p,10.5,-123.6,0);await said(p,'Abrir puerta')
  await key('KeyW',1200);assert.ok((await feet(p)).z>-125);ok('shut door stops the player')
  await put(p,10.5,-123.6,0);await said(p,'Abrir puerta')
  await p.keyboard.press('KeyE');await said(p,'Cerrar puerta');await p.waitForTimeout(400)
  await p.keyboard.press('KeyE');await said(p,'Abrir puerta');await p.waitForTimeout(250)
  await p.keyboard.press('KeyE');await said(p,'Cerrar puerta');await p.waitForTimeout(1500);ok('open, reverse and open again')
  for(let i=0;i<3;i++){
    await key('KeyW',2300);const a=await feet(p);assert.ok(a.z<-126.8&&Math.abs(a.y-.035)<.001,JSON.stringify(a))
    await key('KeyS',2900);const b=await feet(p);assert.ok(b.z>-124.4,JSON.stringify(b));await put(p,10.5,-123.6,0)
  }
  ok('three crossings each way')
  await put(p,10.5,-125.8,0);await said(p,'Cerrar puerta');await p.keyboard.press('KeyE');await said(p,'cerrará cuando te apartes')
  await p.waitForTimeout(1500);assert.match(await says(p),/apartes/);ok('door waits for the player',await says(p))
  await key('KeyW',900);await p.waitForTimeout(1700);await said(p,'Abrir puerta')
  await key('KeyS',2500);assert.ok((await feet(p)).z< -125.5);ok('it closed behind him, and he is inside')
  await p.keyboard.press('KeyE');await p.waitForTimeout(300)
  const hint=await says(p);await key('KeyW',700);await p.waitForTimeout(1500);await key('KeyS',2700)
  assert.ok((await feet(p)).z>-124.4,JSON.stringify(await feet(p)));ok('way out again',hint)
  await put(p,10.5,-128.5,0);await p.reload();await ready(p)
  const start=await feet(p);assert.ok(start.z>-100);await put(p,10.5,-123.6,0);await said(p,'Abrir puerta')
  ok('reload inside starts in the square with the door shut',JSON.stringify(start))
  await put(p,10.5,-128,0);await said(p,'Abrir puerta');await p.keyboard.press('KeyE');await p.waitForTimeout(1500);await key('KeyS',3000)
  assert.ok((await feet(p)).z>-124.4);ok('set down inside behind a shut door, he can leave')
  // The bicycle stands across the way at Z -120.4 and is ridden at the open door.
  await put(p,12.4,-119.6,0);await said(p,'Subir');await p.keyboard.press('KeyE')
  await p.waitForFunction(()=>window.__aqpDebug.bikeState()?.phase==='riding',null,{timeout:8000})
  await p.keyboard.down('KeyD')
  await p.waitForFunction(()=>{const y=window.__aqpDebug.bikeState().yaw;return Math.abs(Math.atan2(Math.sin(y),Math.cos(y)))<.75},null,{timeout:9000,polling:'raf'})
  await p.keyboard.up('KeyD');let told='',least=0
  await p.keyboard.down('KeyW')
  for(let i=0;i<40;i++){
    const s=await p.evaluate(()=>window.__aqpDebug.bikeState()),at=Math.atan2(s.x-10.5,s.z+124.3),yaw=Math.atan2(Math.sin(s.yaw-at),Math.cos(s.yaw-at))
    least=Math.min(least,s.z);if(/a pie/.test(await says(p)))told=await says(p)
    await p.keyboard[yaw>.05?'down':'up']('KeyD');await p.keyboard[yaw<-.05?'down':'up']('KeyA');await p.waitForTimeout(80)
  }
  for(const k of ['KeyW','KeyA','KeyD'])await p.keyboard.up(k)
  const bike=await p.evaluate(()=>window.__aqpDebug.bikeState())
  assert.ok(told,'no prompt '+JSON.stringify(bike));assert.ok(least>-123.77,String(least))
  await key('KeyS',300);await p.waitForTimeout(500);await p.keyboard.press('KeyE')
  await p.waitForFunction(()=>window.__aqpDebug.bikeState()===null,null,{timeout:8000})
  ok('bicycle stops at the line',`${told} [${bike.x.toFixed(2)}, ${bike.z.toFixed(2)}]`)
  await p.context().close()

  p=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  await put(p,10.5,-123.6,0);const button=p.locator('.walk-hud .explore')
  await p.waitForFunction(()=>document.querySelector('.explore').textContent==='Abrir puerta')
  const size=await button.boundingBox();await button.tap()
  await p.waitForFunction(()=>document.querySelector('.explore').textContent==='Cerrar puerta');await p.waitForTimeout(1500)
  await p.screenshot({path:`qa-output/ENV_60/touch${gl?'-gl':''}.jpg`,type:'jpeg',quality:85})
  const cdp=await p.context().newCDPSession(p),pad=await p.locator('.pad').boundingBox(),c={x:pad.x+pad.width/2,y:pad.y+pad.height/2,id:1}
  const push=async(dy,ms)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[c]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...c,y:c.y+dy}]});await p.waitForTimeout(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await push(-40,2300);assert.ok((await feet(p)).z<-126.8)
  await button.tap();await p.waitForTimeout(1500);await button.tap();await p.waitForTimeout(1500)
  await push(40,3200);assert.ok((await feet(p)).z>-124.4,JSON.stringify(await feet(p)));ok('touch: open, in, close, open, out',`button ${size.width.toFixed(0)} x ${size.height.toFixed(0)}`)
}finally{console.log('errors',JSON.stringify([...new Set(errors)]));await browser.close();await server.close()}
