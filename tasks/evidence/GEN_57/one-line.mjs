// The same street after one more line in houses.json, which is not saved: node tasks/evidence/GEN_57/one-line.mjs [OUT]
import {mkdirSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
const out=process.argv[2]??'qa-output/pictures';mkdirSync(out,{recursive:true})
const line='{"kind":"house","id":"example","of":"zela/0/right/33715","style":"hostel","wall":"#6f93ad","basis":"guess"}'
const change={name:'one-line',enforce:'pre',transform:(code,id)=>id.endsWith('trials/zela/houses.json')?code.replace(/\s*\]\}\s*$/,',\n'+line+']}'):undefined}
for(const [name,plugins] of [['before',[]],['after',[change]]]){
  const server=await createServer({plugins,cacheDir:'node_modules/.vite',logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    page.on('pageerror',e=>console.log('error',e.message))
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play&quality=high`)
    await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:90000})
    await page.evaluate(async()=>{window.__zela.set(true);(await import('/src/debug/hooks.ts')).walkHook().place(-186.5,-428.6,Math.PI/2-.35)})
    await page.waitForTimeout(3500);await page.screenshot({path:`${out}/line-${name==='before'?'today':'new'}.jpg`,type:'jpeg',quality:82})
    if(name==='before'){
      await page.evaluate(async()=>{(await import('/src/debug/hooks.ts')).walkHook().place(-175.6,-441,2.35)})
      for(const on of [false,true]){await page.evaluate(on=>window.__zela.set(on),on);await page.waitForTimeout(1500);await page.screenshot({path:`${out}/corner-bolivar-${on?'new':'today'}.jpg`,type:'jpeg',quality:82})}
    }
  }finally{await browser.close();await server.close()}
}
