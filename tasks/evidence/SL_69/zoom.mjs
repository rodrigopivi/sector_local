// SL_69. Two quick taps and a pinch at the size of the owner's iPhone 14, in Chrome, whose gestures can be simulated.
// The first folder is the build before the change: there the pinch must enlarge the page, or the check proves nothing.
//   node tasks/evidence/SL_69/zoom.mjs qa-output/before dist
import assert from 'node:assert/strict';import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--mute-audio']});let code=0
await Promise.all(process.argv.slice(2,4).map(async(dir,after)=>{const s=await preview({logLevel:'error',build:{outDir:dir},preview:{host:'127.0.0.1',port:0}}),c=await b.newContext({viewport:{width:750,height:326},hasTouch:true,isMobile:true,deviceScaleFactor:2}),p=await c.newPage(),cdp=await c.newCDPSession(p),errors=[];p.on('pageerror',e=>errors.push(e.message))
 try{const url=`http://127.0.0.1:${s.httpServer.address().port}/?quality=low`,ready=async()=>{await p.goto(url);await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled',{timeout:70000});await p.waitForTimeout(500)}
  await ready();const at=async q=>{const r=await p.locator(q).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}},seen=()=>p.evaluate(()=>[+visualViewport.scale.toFixed(2),String(getSelection())]),out={}
  const pinch=async({x,y})=>{const t=(type,g)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:g?[{x:x-g,y,id:0},{x:x+g,y,id:1}]:[]});await t('touchStart',15);for(let g=20;g<=130;g+=5){await t('touchMove',g);await p.waitForTimeout(16)}await t('touchEnd')},twice=o=>cdp.send('Input.synthesizeTapGesture',{...o,duration:40,tapCount:2,gestureSourceType:'touch'})
  const words=await at('.clean-plaza .brief span')
  for(const [k,f,o] of [['taps on the picture',twice,{x:375,y:120}],['taps on the words',twice,words],['pinch on the words',pinch,words]]){await f(o);await p.waitForTimeout(500);out[k]=await seen()}
  console.log(dir,JSON.stringify(out))
  if(!after)assert.ok(out['pinch on the words'][0]>1.05,'the pinch must enlarge the old page')
  else{for(const v of Object.values(out))assert.deepEqual(v,[1,''])
   await p.evaluate(()=>{window.n=0;document.querySelector('.rules').addEventListener('click',()=>n++)});for(let i=0;i<4;i++)await p.locator('.rules').tap();assert.equal(await p.evaluate(()=>n),4)
   await p.locator('.walk-hud .pause').tap();await p.waitForTimeout(400);const top=()=>p.evaluate(()=>document.querySelector('.walk-pause').scrollTop);await cdp.send('Input.synthesizeScrollGesture',{x:190,y:230,yDistance:-90,gestureSourceType:'touch',speed:800});await p.waitForTimeout(400);console.log('pause scrolled',await top());assert.ok(await top()>20)
   assert.deepEqual(errors,[])}
 }catch(e){code=1;console.log(dir,'FAIL',e.message.slice(0,300))}finally{await s.close()}}));await b.close();process.exit(code)
