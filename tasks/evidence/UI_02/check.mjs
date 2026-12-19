import {launch,instrument,frameStats,serve} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {server,url}=await serve(resolve(process.env.BUILD_DIR??'dist'))
const browser=await launch()
const before=!!process.env.BUILD_DIR
try{
 for(const mobile of [true,false]){
  const kind=mobile?'phone':'desktop'
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(90000)
  await p.addInitScript(instrument,mobile)
  await p.goto(url+'?play&walkAudit&quality=low')
  await p.waitForSelector('canvas[data-residents=ready]')
  const pause=()=>mobile?p.locator('.pause').tap():p.keyboard.press('p')
  const shot=async name=>{
    const box=await p.locator('dialog[open]').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    console.log(kind,name,box)
    await p.screenshot({path:'qa-output/UI_02/'+name+'-'+kind+'.jpg',quality:85})
    assert.equal(box[0],0)
  }
  const stats=async label=>{
    await p.evaluate(()=>{window.qaFrames=[]})
    await p.waitForTimeout(1250)
    console.log(kind,label,await p.evaluate(()=>[document.querySelector('canvas').width,document.querySelector('canvas').dataset.backend]),frameStats(await p.evaluate(()=>window.qaFrames)))
  }
  await stats('default')
  await pause()
  await shot(before?'before':'after')
  if(!before){
    const feet=await p.evaluate(()=>window.qaFeet())
    const slider=p.locator('#look-speed')
    await slider.press('End')
    assert.equal(await slider.inputValue(),'200')
    const low=p.getByLabel('Baja',{exact:true})
    if(mobile)await low.tap()
    else await low.check()
    assert.equal(await p.locator('canvas').evaluate(c=>c.width),mobile?234:768)
    assert.deepEqual(await p.evaluate(()=>window.qaFeet()),feet)
    if(mobile){
      await p.setViewportSize({width:844,height:390})
      await p.waitForTimeout(400)
      await shot('landscape')
      await p.setViewportSize({width:390,height:844})
    }
    await p.getByText('Continuar',{exact:true}).click()
    await stats('low')
    await p.reload()
    await p.waitForSelector('canvas[data-residents=ready]')
    await pause()
    await slider.waitFor()
    assert.equal(await slider.inputValue(),'200')
    assert.ok(await low.isChecked())
    await p.getByLabel('Media',{exact:true}).check()
    assert.equal(await p.locator('canvas').evaluate(c=>c.width),mobile?312:1024)
    await p.keyboard.press('p')
    await p.waitForSelector('dialog',{state:'hidden'})
    // At 200% a 50 px orbit should rotate forward movement by 0.5 rad.
    if(mobile){
      const session=await p.context().newCDPSession(p)
      for(const [type,x] of [['touchStart',150],['touchMove',200],['touchEnd',null]])
        await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:330,id:1}]:[]})
    }else{
      await p.mouse.move(400,350)
      await p.mouse.down()
      await p.mouse.move(450,350)
      await p.mouse.up()
    }
    await p.keyboard.down('w')
    await p.waitForFunction(()=>window.qaFeet()[2]<34.6)
    await p.keyboard.up('w')
    const [x,,z]=await p.evaluate(()=>window.qaFeet())
    const angle=Math.atan2(x,35-z)
    console.log(kind,'angle',angle)
    assert.ok(Math.abs(angle-.5)<.02)
    await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')}})
    await pause()
    await slider.press('Home')
    assert.equal(await slider.inputValue(),'25')
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
}finally{await browser.close();await server.close()}
