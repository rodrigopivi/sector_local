import {serve,launch,instrument,frameStats} from '../../../tools/cathedralLoop.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {Quaternion,Euler} from 'three'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
const out='qa-output/SZ_22/'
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
  async function north(){
    const view=JSON.parse(await page.locator('.walk-toggle').getAttribute('data-view'))
    const {y:yaw}=new Euler().setFromQuaternion(new Quaternion(...view.slice(3,7)),'YXZ')
    if(Math.abs(yaw)<.025)return
    await drag(yaw/.005,0)
    await wait(250)
  }
  async function move(axis,target){
    const start=await feet()
    const sign=Math.sign(target-start[axis])
    const k=axis===2?(sign===1?'s':'w'):(sign===1?'d':'a')
    if(touch){
      const r=await page.locator('.pad').boundingBox()
      await finger('touchStart',r.x+r.width/2+(axis===0?sign*38:0),r.y+r.height/2+(axis===2?sign*38:0))
    }else await page.keyboard.down(k)
    try{
      await page.waitForFunction(([axis,target,sign])=>sign*(JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[axis]-target)>-.35,[axis,target,sign],{timeout:12000})
    }finally{if(touch)await finger('touchEnd');else await page.keyboard.up(k)}
    await wait(400)
    console.log('moved',await feet())
  }
  try{
    await page.goto(url+'?campaign=opening&walkAudit&quality=low')
    await page.waitForSelector('.walking .walk-toggle[data-feet]',{timeout:60000})
    await page.waitForSelector('.accept:enabled')
    await shot('offer')
    if(process.env.BASE||process.env.QUICK){
      if(!process.env.BASE)await page.waitForSelector('.mission-pin.arrived')
      await move(2,28)
      await shot('away')
      assert.equal(await page.locator('.accept').isDisabled(),true)
      await move(2,35)
      if(!process.env.BASE)await page.waitForSelector('.mission-pin.arrived')
    }
    await page.locator('.decline').click()
    await wait(250)
    assert.equal(await save(),null)
    await press('e','.accept')
    await press('e','.accept')
    await page.waitForSelector('.view-cycle')
    assert.equal(await page.locator('.mission-pin').isVisible(),false)
    await press('p','.pause')
    await page.waitForSelector('.walk-pause[open]')
    await page.locator('.walk-pause button').first().click()
    await wait(300)
    await press('q','.decline')
    assert.equal(await save(),null)
    await press('e','.accept')
    await wait(1100)
    await shot('mission')
    await stats('mission')
    await press('v','.view-cycle')
    await wait(700)
    if(touch)await press('b','.silencer')
    const shoot=async(x,z,id)=>{
      await look(x,z)
      if(!touch)await page.waitForFunction(()=>document.querySelector('.brief').innerText.includes('✓'),null,{timeout:30000})
      console.log('aim',id,await feet(),await hud())
      await shot('aim'+id)
      if(!touch)await page.waitForFunction(()=>document.querySelector('.brief').innerText.includes('✓'),null,{timeout:30000})
      if(id===1&&(process.env.BASE||process.env.QUICK)){
        await stats('aim')
        await press('x','.view-side')
        await wait(550)
        await shot('left')
        await press('x','.view-side')
        await wait(550)
        return
      }
      if(id===1){
        if(touch)await page.locator('.scatter').tap()
        else await page.keyboard.press('z')
        await page.waitForSelector('.clean-plaza.fired',{state:'attached'})
        await shot('shot')
        await wait(350)
      }else await press('z','.scatter')
      console.log('post',await hud())
      if(id!==4)assert.match(await hud(),new RegExp(id+' / 4'))
    }
    await shoot(0,18,1)
    if(process.env.BASE||process.env.QUICK){
      if(!process.env.BASE){
        await press('q','.decline')
        await page.waitForSelector('.mission-pin.arrived')
        await move(2,41)
        await shot('approach')
      }
      continue
    }
    await press('v','.view-cycle')
    await north()
    await move(2,14)
    await move(0,-14)
    await press('v','.view-cycle')
    await wait(700)
    await shoot(-15,0,2)
    await press('v','.view-cycle')
    await north()
    await move(2,-14)
    await move(0,0)
    await press('v','.view-cycle')
    await wait(700)
    await shoot(0,-24,3)
    await press('v','.view-cycle')
    await north()
    await move(0,3)
    await press('v','.view-cycle')
    await wait(700)
    await shoot(18,-15,4)
    await page.waitForSelector('.clean-plaza[data-state=done] .accept')
    await shot('result')
    console.log(await save())
    assert.equal(JSON.parse(await save()).completed[0].clean,!touch)
    const checkpoint=await save()
    assert.equal(JSON.parse(checkpoint).completed[0].pressure>0,touch)
    await press('e','.accept')
    await page.waitForSelector('.opening button',{timeout:60000})
    assert.match(await page.locator('.opening').innerText(),/M02/)
    await page.waitForSelector('.mission-pin.arrived')
    await shot('m02')

    assert.equal(await save(),checkpoint)
    assert.deepEqual(errors,[])
  }catch(e){await shot('failure');console.log(await feet());throw e}
  finally{await page.close()}
}
}finally{await browser.close();await server.close()}
