import {build} from 'vite'
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {hash,size} from '../export/glb.mjs'
import {backends,roles,schedule,starts} from './plan.mjs'

const scratch='qa-output/DCC_13'
mkdirSync(scratch,{recursive:true})
const dir=mkdtempSync(scratch+'/pair-')
console.log(dir)
const input=process.argv[2]
if(!input)throw Error('Pass the DCC_03 first export directory')
const assets={control:readFileSync(join(input,'door.glb')),candidate:readFileSync(join(input,'door.meshopt.glb'))}
if(hash(assets.control)!=='5c9b48b17a4b9c1c6ae2b0b93b9101e2fc2f01e5bf6fc42ca9a0ae0665b054d3'||
   hash(assets.candidate)!=='556129b2279ff41cd92798406ddf6b20c37bf29b3b4bfc69a6bb80d0c03b25c8')throw Error('Unexpected fixture')
const decoder=readFileSync(createRequire(import.meta.url).resolve('three/addons/libs/meshopt_decoder.module.js'))
const built=await build({configFile:false,publicDir:false,logLevel:'error',build:{write:false,target:'esnext',
  rollupOptions:{input:'tools/blender/review/probe.mjs',output:{inlineDynamicImports:true}}}})
const bundle=Buffer.from(built.output[0].code)
const describe=b=>({...size(b),hash:hash(b)})
const report={deviceClass:'headless',revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  renderer:hash(readFileSync('src/renderer.ts')),bundle:describe(bundle),decoder:describe(decoder),
  inputs:Object.fromEntries(roles.map(r=>[r,describe(assets[r])])),manualCritique:'',runs:[]}
const rows=schedule()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
  for(const backend of backends)for(let start=0;start<starts;start++)
    for(const role of start%2?[...roles].reverse():roles){
      const page=await browser.newPage()
      const errors=[]
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      if(backend==='gl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
      const files={
        '/':['text/html','<!doctype html><body style="margin:0"><script type="module" src="/probe.js"></script>'],
        '/probe.js':['text/javascript',bundle],'/asset.glb':['model/gltf-binary',assets[role]],
        '/decoder.js':['text/javascript',decoder]}
      await page.route('**/*',route=>{
        const file=files[new URL(route.request().url()).pathname]
        return file?route.fulfill({contentType:file[0],body:file[1]}):route.abort()
      })
      const url='http://localhost/'
      await page.goto(url)
      await page.waitForFunction(()=>!!window.cleanup,null,{timeout:10000})
      const activation=await page.evaluate(args=>window.activate(...args),[rows[0],role==='candidate'])
      if(activation.backend!==backend)throw Error('Renderer fallback')
      const run={role,start,backend,activation,views:[]}
      const folder=role+'/'+backend
      if(!start)mkdirSync(join(dir,folder),{recursive:true})
      for(const row of rows){
        const [width,height]=row.viewport
        await page.setViewportSize({width,height})
        const result=await page.evaluate(row=>window.measure(row),row)
        if(!start){
          const file=folder+'/'+row.id+'.png'
          const png=await page.screenshot()
          writeFileSync(join(dir,file),png,{flag:'wx'})
          result.image=hash(png)
        }
        run.views.push({row,...result})
      }
      run.teardown=await page.evaluate(()=>window.cleanup())
      if(errors.length)throw Error(errors.join('; '))
      await page.close()
      report.runs.push(run)
      console.log(backend,start,role,activation,run.views[0].drawCalls,run.teardown.at(-1))
    }
  writeFileSync(join(dir,'report.json'),JSON.stringify(report),{flag:'wx'})
}finally{await browser.close()}
