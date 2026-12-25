// The way the player faces, frame by frame, when getting on a bicycle in the running game.
// node tasks/evidence/ENG_09/live.mjs OUT
import {writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
const out=process.argv[2]??'qa-output/ENG_09',server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false},cacheDir:'qa-output/ENG_09/live-cache'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play`)
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
  await page.evaluate(()=>window.__aqpDebug.go('bici'))
  await page.waitForFunction(()=>document.querySelector('.walk-hud output').textContent.includes('Subir a la bicicleta'))
  const result=await page.evaluate(()=>new Promise(done=>{
    const log=[];let n=0
    const tick=()=>{const s=window.__aqpDebug.state().player,b=window.__aqpDebug.bikeState();log.push({ms:Math.round(performance.now()),yaw:s.yaw,bike:b?+b.yaw.toFixed(3):null});if(++n===20)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));n<60?requestAnimationFrame(tick):done(log)}
    requestAnimationFrame(tick)
  }))
  const step=result.slice(1).map((f,i)=>Math.abs(Math.atan2(Math.sin(f.yaw-result[i].yaw),Math.cos(f.yaw-result[i].yaw)))*180/Math.PI),worst=Math.max(...step),at=step.indexOf(worst)+1
  const report={renderer:await page.evaluate(()=>window.__aqpDebug.state().renderer.backend),mounted:result.some(f=>f.bike!==null),worstTurnInOneFrame:+worst.toFixed(1),around:result.slice(Math.max(0,at-3),at+4),errors}
  writeFileSync(out+'/live.json',JSON.stringify(report,null,1)+'\n');console.log(JSON.stringify(report,null,1))
}finally{await browser.close();await server.close()}
