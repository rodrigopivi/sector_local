import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {Quaternion,Euler} from 'three'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
const out='qa-output/SZ_23/'
const key='sector-zone.campaign.v1.arequipa'
try{
for(const touch of [false,true]){
  if(process.env.ONLY && process.env.ONLY!==(touch?'phone':'desktop'))continue
  const name=touch?'phone':'desktop'
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:600},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
  page.setDefaultTimeout(14000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)})
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('M01'))console.log(m.text().slice(0,180))})
  await page.addInitScript(instrument,touch)
  const wait=ms=>page.waitForTimeout(ms)
  const shot=label=>page.screenshot({path:out+name+'-'+label+'.jpg',quality:85})
  const feet=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
  const hud=()=>page.locator('.brief').innerText()
  const save=()=>page.evaluate(k=>localStorage.getItem(k),key)
  async function stats(id){
    await page.evaluate(()=>window.qaFrames=[])
    await wait(1100)
    console.log(JSON.stringify({id,name,...frameStats(await page.evaluate(()=>window.qaFrames))}))
  }
  const press=async(key,selector)=>{
    if(touch)await page.locator(selector).tap()
    else await page.keyboard.press(key)
    await wait(300)
  }
  const cdp=touch?await page.context().newCDPSession(page):null
  const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  async function drag(dx,dy){
    if(touch){
      await finger('touchStart',405,178)
      await finger('touchMove',405+dx,178+dy)
      await finger('touchEnd')
    }else{
      await page.mouse.move(405,178)
      await page.mouse.down()
      await page.mouse.move(405+dx,178+dy,{steps:4})
      await page.mouse.up()
    }
  }
  async function look(x,z){
    const [px,,pz]=await feet()
    const view=JSON.parse(await page.locator('.walk-toggle').getAttribute('data-view'))
    const {x:pitch,y:yaw}=new Euler().setFromQuaternion(new Quaternion(...view.slice(3,7)),'YXZ')
    const distance=Math.hypot(x-px,z-pz)
    const turn=Math.atan2(px-x,pz-z)+Math.asin(.53/distance)-yaw
    const dx=-Math.atan2(Math.sin(turn),Math.cos(turn))/.0036
    const dy=(pitch+Math.atan2(1.55,distance))/.0036
    const n=Math.ceil(Math.max(Math.abs(dx)/340,Math.abs(dy)/90,1))
    for(let i=0;i<n;i++)await drag(dx/n,dy/n)
    await wait(500)
  }
  try{
    await page.goto(url+'?campaign=opening&walkAudit&quality=low')
    await page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
    await page.waitForSelector('.accept:enabled')
    await press('e','.accept')
    await wait(1100)
    assert.equal(await page.locator('.view-aim').isVisible(),false)
    await press('v','.view-cycle')
    await wait(700)
    await look(0,18)
    await shot('shoulder')
    await stats('shoulder')
    if(process.env.BASE)continue
    const check=async active=>assert.equal(await page.locator('.view-aim').getAttribute('aria-pressed'),String(active))
    await check(false)
    await press('g','.view-aim')
    await wait(350)
    await check(true)
    await shot('sight')
    await stats('sight')
    console.log(await hud())
    if(touch)await page.locator('.scatter').tap()
    else await page.keyboard.press('z')
    await page.waitForSelector('.clean-plaza.fired',{state:'attached'})
    await shot('shot')
    await wait(400)
    assert.match(await hud(),/1 \/ 4/)
    await press('g','.view-aim')
    await wait(300)
    await check(false)
    await shot('return')
    await press('x','.view-side')
    await wait(550)
    await look(0,18)
    if(touch)await press('g','.view-aim')
    else await page.mouse.down({button:'right'})
    await wait(650)
    await check(true)
    await shot('left')
    if(!touch){
      await page.mouse.up({button:'right'})
      await wait(600)
      await check(false)
      await press('g','.view-aim')
    }
    await press('v','.view-cycle')
    await wait(600)
    assert.equal(await page.locator('.view-aim').isVisible(),false)
    await press('v','.view-cycle')
    await check(false)
    await press('g','.view-aim')
    await press('q','.decline')
    await page.waitForSelector('.mission-pin.arrived')
    assert.equal(await save(),null)
    await shot('exit')
    assert.deepEqual(errors,[])
  }catch(e){await shot('failure');console.log(await feet());throw e}
  finally{await page.close()}
}
}finally{await browser.close();await server.close()}
