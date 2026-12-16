// Reproduce the QA_04 evidence from the repository root:
//   node tasks/evidence/QA_04/capture.mjs [base-sha]
// Writes screenshots, perf.json and production.json into this directory.
// Scratch builds go to qa-output/QA_04/evidence. Every browser run is headless Chrome.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer as listen } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const root=new URL('../../../',import.meta.url).pathname
const here=new URL('./',import.meta.url).pathname
const scratch=root+'qa-output/QA_04/evidence/'
const base=process.argv[2]??'e97f485a0f1a28b7f5e63d7618986471ef593588'
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim()
const dirty=execFileSync('git',['status','--porcelain','--','src','index.html','vite.config.js','package.json'],{cwd:root}).toString().trim()
mkdirSync(here+'screens',{recursive:true})
mkdirSync(scratch,{recursive:true})
const freePort=()=>new Promise(r=>{const s=listen().listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>r(port))})})

// ---------- Production exclusion: base and branch builds compared file by file ----------
function viteBuild(dir,out){
  const env={...process.env};delete env.NODE_ENV
  execFileSync(process.execPath,[root+'node_modules/vite/bin/vite.js','build','--outDir',out,'--emptyOutDir','--logLevel','error'],{cwd:dir,env,stdio:'pipe'})
}
function digest(dir){
  const out={}
  const walk=d=>{for(const f of readdirSync(d)){const p=d+'/'+f;if(statSync(p).isDirectory())walk(p);else out[p.slice(dir.length+1)]=createHash('sha256').update(readFileSync(p)).digest('hex')}}
  walk(dir)
  return Object.fromEntries(Object.entries(out).sort())
}
rmSync(scratch+'base-src',{recursive:true,force:true})
mkdirSync(scratch+'base-src')
execFileSync('sh',['-c',`git archive ${base} | tar -x -C "${scratch}base-src"`],{cwd:root})
symlinkSync(root+'node_modules',scratch+'base-src/node_modules')
viteBuild(scratch+'base-src',scratch+'dist-base')
viteBuild(root,scratch+'dist-branch')
const a=digest(scratch+'dist-base'),b=digest(scratch+'dist-branch')
const SENTINELS=['__aqpDebug','aqp-debug','Depuración','installDebug','debug-colliders','registerWalk','progression/debug','Backquote','Modo dios']
const hits=Object.keys(b).filter(f=>/\.(js|css|html)$/.test(f)).flatMap(f=>{
  const text=readFileSync(scratch+'dist-branch/'+f,'utf8');return SENTINELS.filter(s=>text.includes(s)).map(s=>f+': '+s)})
const production={base,branch:head,workingTreeChanges:dirty||null,files:Object.keys(b).length,
  identical:JSON.stringify(a)===JSON.stringify(b),
  differing:Object.keys({...a,...b}).filter(k=>a[k]!==b[k]),sentinels:SENTINELS,sentinelHits:hits,
  mainChunk:Object.entries(b).find(([k])=>/^assets\/index-.*\.js$/.test(k))}
writeFileSync(here+'production.json',JSON.stringify(production,null,2)+'\n')
console.log('production identical',production.identical,'hits',hits.length)

// ---------- Development runtime: screenshots and headless timing ----------
const port=await freePort()
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const perf={headless:true,chrome:browser.version(),note:'Headless Chrome with SwiftShader allowed on the development machine. Not a physical hardware measurement.',runs:[]}
async function session(name,{webgl=false,touch=false}={}){
  const context=await browser.newContext(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:720}})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play`)
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking && document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
  const api=(fn,arg)=>page.evaluate(([fn,arg])=>window.__aqpDebug[fn](arg),[fn,arg])
  const shot=async label=>{await page.waitForTimeout(600);await page.screenshot({path:here+'screens/'+name+'-'+label+'.png'})}
  async function measure(label,seconds=6){
    await api('setPerf',false);await api('setPerf',true)
    await page.waitForTimeout(seconds*1000)
    const p=await api('perf')
    perf.runs.push({session:name,label,...p})
  }
  return {page,api,shot,measure,errors,close:()=>context.close()}
}
for(const [name,options] of [['webgpu',{}],['webgl2',{webgl:true}]]){
  const s=await session(name,options)
  const backend=(await s.api('state')).renderer.backend
  console.log(name,'backend',backend)
  await s.measure('walking idle, tools off')
  await s.api('setColliders',true)
  await s.measure('walking idle, colliders on')
  await s.api('jump',1)
  await s.shot('colliders-part1')
  await s.api('setColliders',false)
  await s.api('jump',3)
  await s.api('open')
  await s.shot('menu-part3-nave')
  await s.api('jump',5)
  await s.shot('menu-part5-unavailable')
  await s.api('setGod',true)
  await s.shot('menu-god-flag')
  await s.api('defaults')
  await s.measure('after defaults',3)
  await s.shot('perf-hud')
  await s.api('setPerf',false)
  perf.runs.push({session:name,label:'errors',backend,errors:s.errors})
  await s.close()
}
const touch=await session('touch',{touch:true})
await touch.api('open')
await touch.shot('menu-reduced-motion')
await touch.api('close')
await touch.measure('touch idle, 30 fps pacing',4)
perf.runs.push({session:'touch',label:'errors',errors:touch.errors})
await touch.close()
await browser.close()
await server.close()
writeFileSync(here+'perf.json',JSON.stringify(perf,null,2)+'\n')
console.log('wrote',readdirSync(here+'screens').length,'screenshots')
