// Pictures of the convent from the places of the photographs, side by side with them.
//   node tasks/evidence/CORE_25/phone.mjs build qa-output/DCC_19/dist
//   node tasks/evidence/DCC_19/pairs.mjs qa-output/DCC_19/dist OUT [night] [webgl] [old] [only=a,b]
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
const [dist,out,...flags]=process.argv.slice(2),has=f=>flags.includes(f),only=flags.find(f=>f.startsWith('only='))?.slice(5).split(',')
const views=JSON.parse(readFileSync(new URL('views.json',import.meta.url))),photo=n=>readFileSync(new URL(`../../../references/santa-catalina/${n}.jpg`,import.meta.url)).toString('base64')
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:960,height:720}})
  page.on('pageerror',e=>console.log('PAGE',e.message))
  if(has('webgl'))await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&quality=high${has('old')?'&convent=old':''}`)
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  if(has('night'))await page.getByText('Noche',{exact:true}).first().click()
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  await page.waitForTimeout(4000)
  const cells=[]
  for(const [name,{eye,to,size=[960,720],fov=53}] of Object.entries(views)){
    if(only&&!only.includes(name))continue
    await page.setViewportSize({width:size[0],height:size[1]})
    await page.evaluate(([e,t,f])=>{window.__frame=c=>{c.fov=f;c.updateProjectionMatrix();c.position.set(...e);c.lookAt(...t);c.updateMatrixWorld();return true}},[eye,to,fov])
    await page.waitForTimeout(900)
    const file=`${out}/${name}.jpg`
    await page.screenshot({path:file,quality:85,type:'jpeg'})
    cells.push([photo(name),readFileSync(file).toString('base64')])
  }
  const sheet=await browser.newPage({viewport:{width:1600,height:400}})
  await sheet.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(4,400px)">'+cells.flat().map(c=>`<img style="width:400px;height:300px;object-fit:contain;background:#222" src="data:image/jpeg;base64,${c}">`).join(''))
  await sheet.waitForTimeout(300);await sheet.screenshot({path:`${out}/pairs.jpg`,type:'jpeg',quality:84,fullPage:true})
}finally{await browser.close();server.kill()}
