import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {load} from './load.mjs'
import {authority} from './authority.mjs'

const out='qa-output/DCC_05'
const {metrics}=await load()
const verify=await authority()
const server=await createServer({configFile:false,publicDir:false,cacheDir:out+'/vite',
  server:{host:'127.0.0.1',watch:null,hmr:false,fs:{allow:[process.cwd(),resolve('node_modules'),resolve('../../../node_modules')]}}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
  const page=await browser.newPage({viewport:{width:960,height:600}})
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'tools/blender/detail/view.html')
  await page.waitForFunction(()=>!!window.walk,null,{timeout:10000})
  const result=await page.evaluate(()=>window.walk())
  const dir=out+'/review-'+Date.now()
  mkdirSync(dir)
  const swaps=await page.evaluate(()=>window.swaps)
  for(const [i,pair] of swaps.entries())for(const [j,image] of pair.entries())
    writeFileSync(dir+'/swap-'+i+'-'+(j?'after':'before')+'.png',Buffer.from(image.split(',')[1],'base64'))
  const poses={forecourt:[0,2,10],oblique:[5,1.6,8],zela:[0,1.6,22],street:[0,1.6,56],moral:[0,1.6,268]}
  for(const [pose,position] of Object.entries(poses))for(const name in metrics){
    await page.evaluate(args=>window.pose(...args),[name,...position])
    await page.screenshot({path:dir+'/'+pose+'-'+name+'.png'})
  }
  const report={chrome:browser.version(),metrics,poses,authority:verify(),...result}
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2)+'\n')
  console.log(dir,result)
}finally{await browser?.close();await server.close()}
