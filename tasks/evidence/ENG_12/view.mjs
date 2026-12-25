// Pictures of the editor in the running game, and the work per frame with it off and on in turns.
//   node tasks/evidence/ENG_12/view.mjs OUT [webgl]
import {mkdirSync,writeFileSync} from 'node:fs'
import {develop,launch,machine,open,quiet} from '../../../tools/engine/profile/open.mjs'
const [out,way]=process.argv.slice(2),webgl=way==='webgl',name=webgl?'webgl':'webgpu'
mkdirSync(out,{recursive:true})
await quiet()
const site=await develop(),browser=await launch()
try{
  const {page,errors}=await open(browser,site.url+'?play&quality=high',{webgl,context:{viewport:{width:1280,height:720}}}),power=machine().power
  const shot=async file=>{await page.waitForTimeout(700);await page.screenshot({path:`${out}/${name}-${file}.jpg`,type:'jpeg',quality:82})}
  const spot=at=>page.evaluate(([x,y,z])=>{const v=__camera.position.clone().set(x,y,z).project(__camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},at)
  const edit=(what,...args)=>page.evaluate(([what,args])=>__aqpDebug.edit[what](...args),[what,args])
  await page.evaluate(()=>__aqpDebug.go('bici'));await page.waitForTimeout(1500)

  const cost=on=>page.evaluate(async on=>{
    await __aqpDebug.edit.set(on);await new Promise(r=>setTimeout(r,1000));const from=performance.now();await new Promise(r=>setTimeout(r,6000))
    const w=__probe.frames.filter(f=>f.at>from).map(f=>f.work).sort((a,b)=>a-b);return {on,frames:w.length,median:w[w.length>>1],p95:w[Math.floor(w.length*.95)]}
  },on)
  await cost(false)
  const turns=[]
  for(let i=0;i<4;i++)for(const on of i%2?[true,false]:[false,true])turns.push(await cost(on))
  await edit('set',false)

  await page.keyboard.press('Backquote');await page.click('[data-tool=edit]');await page.waitForSelector('.aqp-debug-stage')
  await page.mouse.click(...await spot([-25.4,.5,-38.95]));await shot('select')
  await page.locator('[data-tool=colliders]').click();await shot('boxes');await page.locator('[data-tool=colliders]').click()
  await edit('change',{x:-24.4,paint:0xd01010,basket:'wicker'});await page.click('[data-mode=rotate]');await edit('change',{yaw:1.2});await shot('turn')
  // Into the neighbour: the box turns red while the hand is down.
  await page.click('[data-mode=translate]');await page.waitForTimeout(300)
  const [x,y]=await spot([-24.4,.055,-38.95]),[u,v]=await spot([-23.4,.055,-38.95]),k=.55,start=[x+(u-x)*k,y+(v-y)*k]
  await page.mouse.move(...start);await page.waitForTimeout(100);await page.mouse.down()
  for(let i=1;i<=8;i++)await page.mouse.move(start[0]-(u-x)*2.2*i/8,start[1]-(v-y)*2.2*i/8)
  await shot('refused');await page.mouse.up()
  const said=await page.locator('.aqp-debug output').innerText()
  await page.keyboard.press('Backquote');await shot('edited')
  writeFileSync(`${out}/${name}.json`,JSON.stringify({power:[power,machine().power],turns,said,patch:JSON.parse(await page.evaluate(()=>__aqpDebug.edit.patch)),errors},null,1)+'\n')
  console.log(name,JSON.stringify(turns),said,errors)
}finally{await browser.close();await site.close()}
