// SL_53. The replay of M03 begins with don Beto too, leaves the player in the café, and is over after one request.
import assert from 'node:assert/strict';import {open,key} from '../SL_33/open.mjs'
const {page,errors,close}=await open({done:3,query:'&replay=M03'});let code=0
try{
  const saved=await page.evaluate(k=>localStorage.getItem(k),key),feet=()=>page.evaluate(()=>{const {x,y,z}=window.__walk.feet;return {x,y,z}}),at=await feet()
  assert.match(await page.locator('.ring-ui .go').innerText(),/Repetir/);await page.keyboard.press('e')
  await page.waitForFunction(()=>document.querySelector('.ring-ui').dataset.phase==='fight');await page.keyboard.press('q')
  await page.waitForFunction(()=>document.querySelector('.express'));await page.waitForTimeout(800)
  const now=await feet();assert.ok(Math.hypot(now.x-at.x,now.z-at.z)<.1);assert.ok(!page.url().includes('replay'))
  assert.equal(await page.locator('.ring-ui .offer').isVisible(),false);assert.equal(await page.locator('.invitation .brief').isVisible(),false)
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),saved);assert.deepEqual(errors,[]);console.log('ok: replay, back in the café, M04 next',await page.locator('.mission-pin:not([hidden])').allInnerTexts())
}catch(e){console.log('FAIL',e.message.slice(0,400));code=1}finally{await close();process.exit(code)}
