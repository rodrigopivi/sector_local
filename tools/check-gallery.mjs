import assert from 'node:assert/strict'
import {access} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({channel:'chrome'})
try{
  for(const [width,height] of [[1280,800],[390,844]]){
    const page=await browser.newPage({viewport:{width,height}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(new URL('../tasks/evidence/QA_08/index.html',import.meta.url).href)
    const select=page.locator('select')
    const n=await select.locator('option').count()
    assert.equal(n,12)
    for(let i=0;i<n;i++){
      assert.equal(await select.inputValue(),String(i))
      await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      const links=await page.locator('a').evaluateAll(nodes=>nodes.map(a=>a.href))
      for(const link of links)await access(new URL(link))
      if(i===0 && process.env.GALLERY_DIR)await page.screenshot({path:process.env.GALLERY_DIR+'/'+width+'.png',fullPage:true})
      await page.locator('#next').click()
    }
    assert.equal(await select.inputValue(),'0')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await select.inputValue(),String(n-1))
    await select.selectOption('3')
    await page.locator('#prev').click()
    assert.equal(await select.inputValue(),'2')
    assert.deepEqual(errors,[])
    console.log(width,n,'photo pairs loaded and linked')
    await page.close()
  }
}finally{await browser.close()}
