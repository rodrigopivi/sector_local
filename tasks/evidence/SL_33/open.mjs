// Opens M03 in the development server with a handle on the fight. Used by poses.mjs and play.mjs.
import {listen} from '../SL_63/tunes.mjs'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
export const key='sectorlocal.campaign.v1.arequipa'
const {cityId,version,seed}=data
const swap=(c,a,b)=>{if(c.split(a).length!==2)throw Error('hook '+a);return c.replace(a,()=>b)}
const hook={name:'ring',enforce:'pre',transform(c,id){
  if(id.endsWith('/ring/index.ts'))return swap(c,'stage.draw(renderer,run.read(),',';(window as any).ring={run,f:run.read()};stage.draw(renderer,(window as any).fake??run.read(),')
  if(id.endsWith('/arequipa/start.ts'))return swap(c,"lighting.render(moved?'moving':false)",";(window as any).__walk??=walk;lighting.render(moved?'moving':false)")
  if(id.endsWith('/ring/arena.ts'))return swap(c,'    renderer.render(scene,camera)\n',"    const w=window as any;w.view?.(camera);const t0=performance.now();renderer.render(scene,camera);w.samples?.push([t0,performance.now()-t0])\n")}}
/** SL_53. To the bar of the café, and through the words of don Beto. The way there is walked in SL_53/way.mjs. */
export async function bar(page,talk=true){
  await page.waitForFunction(()=>window.__walk?.feet&&document.querySelector('.ring-ui'))
  await page.evaluate(()=>Object.assign(window.__walk.feet,{x:11.05,y:.035,z:-131.45}))
  await page.waitForSelector('.ring-ui .go:enabled')
  for(let k=0;talk&&k<3;k++){await page.waitForTimeout(150);await page.locator('.ring-ui .go').click()}
}
export async function open({touch=false,level='normal',lang='es',calm=false,done=2,query=''}={}){
  const server=await createServer({plugins:[hook],logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio','--autoplay-policy=no-user-gesture-required']})
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:calm?'reduce':'no-preference'})
  await listen(page.context())
  const errors=[];page.setDefaultTimeout(60000)
  page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.message)});page.on('console',m=>{if(m.type()==='error'||/M03/.test(m.text()))console.log(m.text().slice(0,300))})
  await page.addInitScript(([touch,key,save,settings])=>{
    if(touch)Object.defineProperty(navigator,'gpu',{value:undefined})
    localStorage.setItem('apu.walk.v1',JSON.stringify(settings));if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save))
  },[touch,key,{cityId,version,seed,completed:data.missions.slice(0,done).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))},{language:lang,difficulty:level}])
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?quality=low${query}`)
  await bar(page)
  return {page,errors,close:async()=>{await browser.close();await server.close()}}
}
