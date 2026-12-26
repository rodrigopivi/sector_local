// Both versions of Calle Zela in the same frames, and what they cost: node tasks/evidence/GEN_57/pictures.mjs [OUT]
import {mkdirSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
const out=process.argv[2]??'qa-output/pictures';mkdirSync(out,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']}),errors=[]
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play&quality=high`)
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
  const place=(x,z,yaw)=>page.evaluate(async p=>(await import('/src/debug/hooks.ts')).walkHook().place(...p),[x,z,yaw])
  const show=on=>page.evaluate(on=>window.__zela.set(on),on),press=name=>page.evaluate(name=>[...document.querySelectorAll('button')].find(b=>b.textContent===name).click(),name)
  const both=async(name,wait=700)=>{for(const on of [false,true]){await show(on);await page.waitForTimeout(wait);await page.screenshot({path:`${out}/${name}-${on?'new':'today'}.jpg`,type:'jpeg',quality:82})}}
  await place(-184,-430.9,Math.PI/2);await page.waitForTimeout(3000);await both('day-west')
  // Drawn at the size of the window. The versions take turns, so other work on the computer touches both.
  const legs={today:[],new:[]}
  for(let i=0;i<4;i++)for(const on of i%2?[true,false]:[false,true]){
    await show(on);await page.waitForTimeout(400);await page.evaluate(()=>{window.__aqpDebug.setPerf(false);window.__aqpDebug.setPerf(true)});await page.waitForTimeout(2000)
    legs[on?'new':'today'].push(await page.evaluate(()=>{const {meanMs,cpuMeanMs,drawCalls,triangles,backend}=window.__aqpDebug.perf();return {meanMs,cpuMeanMs,drawCalls,triangles,backend}}))
  }
  await page.evaluate(()=>window.__aqpDebug.setPerf(false))
  await place(-236,-431.4,-Math.PI/2);await page.waitForTimeout(1200);await both('day-east')
  await place(-175.6,-441,2.35);await page.waitForTimeout(1200);await both('corner-bolivar')
  await place(-243,-440,-Math.PI/2-.9);await page.waitForTimeout(1200);await both('corner-villalba')
  await place(-184,-430.9,Math.PI/2);await press('Noche');await page.waitForTimeout(2500);await both('night')
  await press('Lluvia');await page.waitForTimeout(6000);await both('rain')
  writeFileSync(out+'/cost.json',JSON.stringify({legs,...await page.evaluate(()=>({pieces:window.__zela.cost(),buildMs:window.__zela.ms})),errors},null,1))
  console.log(JSON.stringify(legs),errors)
}finally{await browser.close();await server.close()}
