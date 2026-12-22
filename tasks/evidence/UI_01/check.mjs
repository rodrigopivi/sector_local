import {launch,instrument,serve,frameStats} from '../../../tools/cathedralLoop.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const {server,url}=await serve(resolve(process.env.BASE||'dist'))
const browser=await launch()
try{
  for(const mobile of [true,false]){
    const viewport=mobile?{width:844,height:390}:{width:1280,height:720}
    const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    await page.addInitScript(instrument,mobile)
    const kind=mobile?'phone':'desktop'
    const pause=()=>mobile?page.locator('.pause').tap():page.keyboard.press('p')
    const shot=async label=>{
      const gaps=await page.locator('dialog[open]').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
      console.log(kind,label,gaps)
      assert.equal(gaps[0],0)
      await page.screenshot({path:'qa-output/UI_01/'+kind+'-'+label+'.jpg',quality:86})
    }
    const ready=()=>page.waitForSelector('canvas[data-residents=ready]',{timeout:60000})
    await page.goto(url+'?play&walkAudit&quality=low')
    await ready()
    await page.waitForTimeout(400)
    await page.evaluate(()=>window.qaFrames=[])
    await page.waitForTimeout(1500)
    console.log(kind,await page.locator('canvas').getAttribute('data-backend'),frameStats(await page.evaluate(()=>window.qaFrames)))
    await pause()
    await shot(process.env.BASE?'before':'es')
    if(!process.env.BASE){
      const feet=await page.evaluate(()=>window.qaFeet())
      const lang=page.locator('#game-language'),difficulty=page.locator('#game-difficulty')
      await lang.selectOption('en')
      await difficulty.selectOption('easy')
      assert.match(await page.locator('#difficulty-help').textContent(),/7 s/)
      await shot('en')
      assert.equal(await page.locator('.walk-pause h2').textContent(),'Paused')
      assert.equal(await page.locator('.lighting button').first().textContent(),'Dawn')
      assert.equal(await page.locator('nav option').first().textContent(),'Opening')
      await page.locator('#sound-level').press('Home')
      await page.locator('#look-speed').press('End')
      await page.getByLabel('Low',{exact:true}).check()
      assert.equal(await page.locator('canvas').evaluate(c=>c.width),mobile?506:768)
      assert.deepEqual(await page.evaluate(()=>window.qaFeet()),feet)
      if(mobile){
        await page.setViewportSize({width:390,height:844})
        await page.waitForSelector('.rotate-device[open]')
        assert.equal(await page.locator('.rotate-device h2').textContent(),'Rotate your device')
        await page.screenshot({path:'qa-output/UI_01/rotate.jpg',quality:86})
        await page.keyboard.press('p')
        await page.setViewportSize(viewport)
        await page.waitForSelector('.rotate-device',{state:'detached'})
        assert.equal(await page.locator('.walk-pause[open]').count(),1)
        assert.equal(await lang.inputValue(),'en')
        assert.deepEqual(await page.evaluate(()=>window.qaFeet()),feet)
      }
      await page.getByText('Resume',{exact:true}).click()
      await page.keyboard.press('h')
      await page.waitForFunction(()=>document.querySelector('.walk-hud output').textContent.includes('Approach'))
      await page.reload()
      await ready()
      await pause()
      assert.equal(await lang.inputValue(),'en')
      assert.equal(await difficulty.inputValue(),'easy')
      assert.equal(await page.locator('#sound-level').inputValue(),'0')
      assert.equal(await page.locator('#look-speed').inputValue(),'200')
      assert.equal(await page.locator('[name=resolution]:checked').inputValue(),'60')
      await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('blocked')}})
      await lang.selectOption('es')
      await difficulty.selectOption('hard')
      assert.match(await page.locator('#difficulty-help').textContent(),/3 s/)
      await page.getByText('Continuar',{exact:true}).click()
      await pause()
      assert.equal(await lang.inputValue(),'es')
      assert.equal(await difficulty.inputValue(),'hard')
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();await server.close()}
