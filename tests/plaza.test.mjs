import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from '../tools/chrome.mjs'
import { preview } from 'vite'

test('plaza viewpoints and approaches', async t => {
  const server=await preview({preview:{host:'127.0.0.1',port:0}})
  t.after(()=>server.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1100,height:660}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/Invalid ShaderModule|Error while parsing|Invalid RenderPipeline/.test(m.text())) errors.push(m.text())})
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tour')
  // A driver that does not know the shaders yet takes about 11 s alone (CORE_49), and other tests run beside this one.
  await page.waitForSelector('canvas[data-backend]',{timeout:60000})
  // Nothing is drawn before all is prepared (CORE_49). Two views chosen earlier than that gave the same picture.
  await page.waitForSelector('canvas[data-residents="ready"]',{timeout:60000})
  const selector=page.locator('select')
  const slider=page.locator('input')
  const seen=new Set()
  for(let i=0;i<await selector.locator('option').count();i++){
    await selector.selectOption(String(i))
    const steps=await slider.isDisabled()?[0]:[0,25,50,75,100]
    for(const step of steps){
      if(step) await slider.fill(String(step))
      const path=process.env.PLAZA_DIR && process.env.PLAZA_DIR+'/'+i+'-'+step+'.png'
      const frame=await page.screenshot({path})
      if(!step) seen.add(frame.toString('base64'))
    }
  }
  assert.equal(seen.size,35)
  await selector.selectOption({label:'Ingreso'})
  assert.equal(await slider.getAttribute('aria-label'),'Plaza a órgano')
  const inbound=new Map()
  for(const step of [13,16,25,35,45,75,100,75,45,35,25,16,13,0]){
    await slider.fill(String(step))
    assert.equal(await slider.inputValue(),String(step))
    if(step>=25){
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const image=await page.locator('canvas').screenshot({path:process.env.PLAZA_DIR && process.env.PLAZA_DIR+'/route-'+step+'-'+inbound.has(step)+'.png'})
      if(inbound.has(step))assert.ok(inbound.get(step).equals(image),'return frame '+step)
      else inbound.set(step,image)
    }
  }
  await selector.selectOption({label:'Pileta'})
  const first=await page.screenshot()
  await page.waitForTimeout(250)
  assert.ok(!first.equals(await page.screenshot()),'water should move between frames')
  // Sample the live animation independently of the reduced-motion capture harness.
  const phases=await page.evaluate(async()=>{
    const panel=document.querySelector('.lighting')
    const frames=[]
    const observer=new MutationObserver(()=>frames.push(Number(panel.dataset.phase)))
    observer.observe(panel,{attributes:true,attributeFilter:['data-phase']})
    panel.querySelectorAll('button')[3].click()
    const deadline=performance.now()+20000
    while(Number(panel.dataset.phase)!==3 && performance.now()<deadline)
      await new Promise(resolve=>requestAnimationFrame(resolve))
    observer.disconnect()
    return frames
  })
  assert.equal(phases.at(-1),3)
  assert.ok(phases.length>=45)
  for(let i=1;i<phases.length;i++){
    const delta=phases[i]-phases[i-1]
    assert.ok(delta>=0 && delta<=.101,'bounded lighting step')
  }
  assert.equal(await page.locator('canvas').count(),1)
  // Confirm the loaded stone maps and near-detail material work on the fallback too.
  await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.setViewportSize({width:390,height:844})
  await page.reload()
  await page.waitForSelector('canvas[data-backend="WebGL 2"]')
  await selector.selectOption({label:'Pórtico'})
  await page.screenshot()
  await selector.selectOption({label:'Ingreso'})
  await slider.fill('100')
  await page.screenshot()
  await page.emulateMedia({reducedMotion:'reduce'})
  // SL_51. The buttons are hidden until the key is pressed.
  assert.equal(await page.locator('.lighting').isVisible(),false)
  await page.keyboard.press('Backquote')
  await page.getByRole('button',{name:'Ocaso'}).click()
  await page.waitForSelector('.lighting[data-phase="2.0000"]')
  await page.screenshot()
  await page.getByRole('button',{name:'Noche'}).click()
  await page.waitForSelector('.lighting[data-phase="4.0000"]')
  assert.equal(await page.locator('canvas').getAttribute('data-reflections'),'environment')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
})
