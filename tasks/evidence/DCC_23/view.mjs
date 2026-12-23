// Pictures of the study view of DCC_22 from the places of the public domain photographs.
//   PORT=9822 node tasks/evidence/DCC_23/view.mjs OUT [gl] [night] [game] [only=a,b]
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdirSync,readFileSync} from 'node:fs'
const [out,...flags]=process.argv.slice(2),has=f=>flags.includes(f),only=flags.find(f=>f.startsWith('only='))?.slice(5).split(','),port=+(process.env.PORT||9822)
mkdirSync(out,{recursive:true})
const views=JSON.parse(readFileSync(new URL('views.json',import.meta.url)))
const vite=await createServer({server:{port,strictPort:true,host:'127.0.0.1',hmr:false,watch:null},cacheDir:'qa-output/DCC_23/vite'+port,logLevel:'error'});await vite.listen()
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  for(const [name,{v,size}] of Object.entries(views)){
    if(only&&!only.includes(name))continue
    const page=await browser.newPage({viewport:{width:size[0],height:size[1]}})
    page.on('pageerror',e=>console.log(name,e.message));page.on('console',m=>['error','warning'].includes(m.type())&&!/404/.test(m.text())&&console.log(name,m.text().slice(0,200)))
    await page.goto(`http://127.0.0.1:${port}/tasks/evidence/DCC_22/view.html?v=${v}${['gl','night','game','solids'].filter(has).map(f=>'&'+f).join('')}`)
    await page.waitForFunction(()=>window.done,null,{timeout:60000})
    console.log(name,JSON.stringify(await page.evaluate(()=>window.info)))
    await page.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:88});await page.close()
  }
}finally{await browser.close();await vite.close()}
