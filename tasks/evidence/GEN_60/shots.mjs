import {mkdirSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
const [out='qa-output/pics',gl]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']}),errors=[]
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/Piezas/.test(m.text()))errors.push(m.text())})
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play&quality=high`)
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
  const go=async(name,x,z,yaw,wait=1300)=>{await page.evaluate(async p=>(await import('/src/debug/hooks.ts')).walkHook().place(...p),[x,z,yaw]);await page.waitForTimeout(wait);await page.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:82})}
  const press=n=>page.evaluate(n=>[...document.querySelectorAll('button')].find(b=>b.textContent===n).click(),n),S=Math.PI,E=-Math.PI/2,W=Math.PI/2
  await go('top',-296,173.8,W,3500);await go('middle',-350,173.2,W);await go('doors',-372,174.2,W+.75);await go('low',-425,178.6,W);await go('rail',-449,179.3,W);await go('up',-440,179.1,E)
  await go('valley',-452,53.5,S-.5);await go('back',-330,53.4,S)
  await press('Noche');await page.waitForTimeout(1200);await go('night',-340,172.8,W,2500);await press('Lluvia');await go('rain',-390,175.8,E,6000)
  console.log(errors,await page.evaluate(()=>window.__aqpDebug.perf?.()?.backend))
}finally{await browser.close();await server.close()}
