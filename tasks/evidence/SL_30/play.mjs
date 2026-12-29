import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import assert from 'node:assert/strict'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const {cityId,version,seed}=data,key='sectorlocal.campaign.v1.arequipa'
// Observe draw submissions without modifying the simulation or renderer.
const observe={name:'observe-ring',enforce:'pre',transform(source,id){
  if(!id.endsWith('/ring/arena.ts'))return
  return source.replace('renderer.render(scene,camera)',`
    const start=performance.now()
    renderer.render(scene,camera)
    ;(window as any).samples?.push([start,performance.now()-start])
  `)
}}
const server=await createServer({plugins:[observe],logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen()
let browser
try{
  browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']})
  for(const touch of [false,true]){
    const name=touch?'touch':'desktop'
    const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
    page.on('console',m=>{if(/M03|error/i.test(m.text()))console.log(m.text().slice(0,240))})
    await page.addInitScript(([touch,key,save])=>{
      if(touch)Object.defineProperty(navigator,'gpu',{value:undefined})
      localStorage.setItem('apu.walk.v1',JSON.stringify({language:touch?'en':'es'}))
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save))
    },[touch,key,{cityId,version,seed,completed:data.missions.slice(0,2).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))}])
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?campaign=opening&quality=low')
    const shot=k=>page.screenshot({path:'tasks/evidence/SL_30/'+name+'-'+k+'.jpg',quality:88})
    const press=(k,s)=>touch?page.locator('.ring-ui '+s).tap():page.keyboard.press(k)
    const phase=s=>page.waitForSelector('.ring-ui[data-phase='+s+']',{state:'attached',timeout:45000})
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
    await page.waitForSelector('.ring-ui .go:enabled')
    assert.equal(await page.locator('canvas').first().getAttribute('data-backend'),touch?'WebGL 2':'WebGPU')
    await press('e','.go')
    await phase('tell')
    await shot('fight')
    await press('p','.pause')
    await phase('paused')
    await page.waitForTimeout(350)
    await press('e','.go')
    if(!touch){
      await phase('lost')
      assert.equal((await read()).completed.length,2)
      await press('e','.go')
    }
    const start=Date.now()
    await page.evaluate(()=>{window.samples=[]})
    while(Date.now()-start<100000){
      const {phase,cue,percent}=await page.locator('.ring-ui').evaluate(e=>({...e.dataset,percent:parseFloat(e.querySelector('i').style.left)}))
      if(phase==='won')break
      assert.notEqual(phase,'lost')
      if(cue==='jab')await press('j','.moves button:first-child')
      else if(cue&&percent>60)await press(cue==='guard'?'k':'l',cue==='guard'?'.moves button:nth-child(2)':'.moves button:last-child')
      await page.waitForTimeout(65)
    }
    await phase('won')
    console.log(name,await page.evaluate(()=>{
      const a=window.samples
      return {frames:a.length,interval:(a.at(-1)[0]-a[0][0])/(a.length-1),submission:a.reduce((sum,f)=>sum+f[1],0)/a.length}
    }))
    await shot('won')
    const result=await read()
    assert.deepEqual(result.completed[2].evidence,['round1','round2','round3'])
    await press('e','.go')
    await phase('offer')
    await page.waitForTimeout(500)
    assert.match(await page.locator('.ring-ui .go').innerText(),/Repetir|Replay/)
    await shot('return')
    await page.reload()
    await page.waitForSelector('.ring-ui .go:enabled')
    await press('e','.go')
    await phase('tell')
    await press('p','.pause')
    await page.locator('.ring-ui .out').click()
    await phase('offer')
    assert.deepEqual(await read(),result)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser?.close();await server.close()}
