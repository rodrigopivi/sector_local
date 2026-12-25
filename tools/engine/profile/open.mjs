// Shared by the scripts of this folder: a local server, a browser with the probe, the state of the machine and source maps.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {cpus} from 'node:os';import {execFileSync} from 'node:child_process';import {SourceMap} from 'node:module';import {extname,join,normalize,resolve,sep,basename,dirname} from 'node:path'
import {chromium} from '../../chrome.mjs';import {shorten} from './sum.mjs'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml'}
export async function serve(dist){
  const root=resolve(dist),server=createServer(async(q,s)=>{
    const path=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)),file=join(root,path==='/'?'index.html':path)
    try{if(!file.startsWith(root+sep))throw 0;const body=await readFile(file);s.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream','cache-control':path.startsWith('/assets/')?'max-age=3600':'no-store'});s.end(body)}
    catch{s.writeHead(404);s.end()}
  })
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>new Promise(r=>{server.close(r);server.closeAllConnections()})}
}
/** The development server of this folder, with its cache outside node_modules. */
export async function develop(){
  const {createServer:vite}=await import('vite'),{expose}=await import('./build.mjs')
  const server=await vite({plugins:[expose()],cacheDir:resolve('qa-output/ENG_01/vite'),server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'});await server.listen()
  return {url:server.resolvedUrls.local[0],close:()=>server.close()}
}
const run=(c,...a)=>{try{return execFileSync(c,a,{encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch{return ''}}
/** Charger, load and whether somebody plays on the owner's servers. */
export const machine=()=>({power:/AC Power/.test(run('pmset','-g','batt'))?'charger':'battery',battery:+(run('pmset','-g','batt').match(/(\d+)%/)?.[1]??NaN),load:+run('sysctl','-n','vm.loadavg').split(' ')[1],
  thermal:/No thermal warning/.test(run('pmset','-g','therm'))?'none':run('pmset','-g','therm').trim().split('\n').at(-1),playing:run('lsof','-nP','-iTCP:5191','-iTCP:5192','-sTCP:ESTABLISHED').trim()!==''})
/** Waits until nobody plays, at most half an hour. */
export async function quiet(){for(let i=0;i<180;i++){const m=machine();if(!m.playing)return m;if(!i)console.error('Somebody plays. Waiting.');await new Promise(r=>setTimeout(r,10000))}throw Error('Somebody plays')}

/** Share of all processor cores that work, over a second and a half. Measured while nothing of ours runs. */
export async function others(){const sum=()=>cpus().reduce(([a,b],c)=>{const t=Object.values(c.times).reduce((x,y)=>x+y,0);return [a+t-c.times.idle,b+t]},[0,0]);const [a,b]=sum();await new Promise(r=>setTimeout(r,1500));const [c,e]=sum();return (c-a)/(e-b)}
// A desktop with a video open uses about a seventh. Test runs of other agents use a third or more.
const limit=.22
/** Sessions that ran beside other work, twice over. Their results are kept, and the file says how many there were. */
let disturbed=0
/** Runs one browser session while the machine has nothing else to do. Waits twice and repeats twice at most, then keeps the sample and counts it as disturbed. */
export async function calmly(run,state={}){
  for(let i=0;;i++){
    await quiet()
    for(let k=0;k<2&&await others()>limit;k++){console.error('The machine is busy. Waiting.');await new Promise(r=>setTimeout(r,20000))}
    const kept=structuredClone(state),out=await run()
    // Let the browser finish closing.
    await new Promise(r=>setTimeout(r,2500))
    if(await others()<=limit&&!machine().playing)return out
    if(i===2){disturbed++;console.error('Disturbed, kept');return out}
    console.error('Disturbed, again');Object.assign(state,kept)
  }
}

export const desktop={viewport:{width:1440,height:900},deviceScaleFactor:2}
export async function launch({args=[],uncapped=false,software=false}={}){
  return chromium.launch({channel:'chrome',args:[...(software?['--enable-unsafe-swiftshader']:['--use-angle=metal','--enable-unsafe-webgpu']),
    // Whole time stamps. Without it Chrome rounds them to 0.1 ms.
    '--enable-webgpu-developer-features',...(uncapped?['--disable-frame-rate-limit','--disable-gpu-vsync']:[]),...args]})
}
const probe=readFileSync(new URL('./probe.js',import.meta.url),'utf8')
export async function open(browser,url,{webgl=false,context=desktop,ready=true}={}){
  const c=await browser.newContext(context),page=await c.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text().slice(0,200)))
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.addInitScript(probe)
  const cdp=await c.newCDPSession(page);await cdp.send('Performance.enable')
  await page.goto(url,{waitUntil:'commit'})
  if(ready){await page.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:120000});await page.waitForTimeout(3000);await page.evaluate(()=>__probe.wrap())}
  return {page,cdp,errors,context:c}
}
/**
 * The driver keeps translated shaders between browsers, so the second start of a build is easier than the first one of a player.
 * Opening another build pushes them out (seen in the lap: long frames after the other build, none after the same one).
 */
export async function forget(dist,{webgl,query='play&quality=high',context}){
  const site=await serve(dist),b=await launch()
  try{const {page}=await open(b,site.url+'?'+query,{webgl,...(context?{context}:{})});await page.keyboard.down('w');await page.waitForTimeout(3000)}finally{await b.close();await site.close()}
}
/** The page's clock on the clock of profiles and traces, in microseconds. */
export async function origin(cdp){const {metrics}=await cdp.send('Performance.getMetrics');return metrics.find(m=>m.name==='NavigationStart').value*1e6}
export async function cpu(cdp,interval=200){
  await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval});await cdp.send('Profiler.start')
  return async()=>(await cdp.send('Profiler.stop')).profile
}

/** Turns a place in the built files into the source file and the name of the function. */
export function sources(dist){
  const maps=new Map(),cache=new Map()
  const map=url=>{const name=basename(url.split('?')[0]);if(!maps.has(name)){const f=join(resolve(dist),'assets',name+'.map');maps.set(name,existsSync(f)?(p=>({p,m:new SourceMap(p),lines:new Map()}))(JSON.parse(readFileSync(f,'utf8'))):null)}return maps.get(name)}
  return f=>{
    if(!f.url)return {file:'browser',name:f.functionName||'(anonymous)'}
    const key=f.url+f.lineNumber+':'+f.columnNumber,old=cache.get(key);if(old)return old
    let out;const s=/\/assets\/[^/]+\.js/.test(f.url)?map(f.url):null
    const e=s?.m.findEntry(f.lineNumber,f.columnNumber)
    if(e?.originalSource!==undefined){
      const i=s.p.sources.findIndex(x=>e.originalSource===x||e.originalSource.endsWith(x.replace(/^(\.\.\/)+/,'')))
      let lines=s.lines.get(i);if(!lines)s.lines.set(i,lines=(s.p.sourcesContent?.[i]??'').split('\n'))
      out={file:shorten(e.originalSource),name:nameAt(lines,e.originalLine,e.originalColumn)+'@'+(e.originalLine+1)}
    }else out={file:shorten(f.url),name:(f.functionName||'(anonymous)')+'@'+(f.lineNumber+1)}
    cache.set(key,out);return out
  }
}
/** The word before the opening bracket, or the name an arrow function is given. */
export function nameAt(lines,line,column){
  const text=lines[line]??'',skip=/^(if|for|while|switch|return|function|async|await|new|const|let|var|static|get|set|export|default|constructor)$/
  while(column>0&&/[\w$]/.test(text[column-1]))column--
  const head=text.slice(0,column+1).match(/([\w$]+)\s*[=:]\s*(?:async\s*)?\(?[^()]*$/)?.[1]
  const tail=[...text.slice(column).matchAll(/([\w$]+)\s*(?=\()/g)].map(m=>m[1])
  if(/constructor\s*\(/.test(text))return 'constructor'
  const call=tail.find(w=>!skip.test(w)),named=text.match(/function\s*\*?\s*([\w$]+)/)?.[1]
  return named??(/=>/.test(text.slice(column))&&head?head:call??head??'(anonymous)')
}
export function save(name,data){const f=process.env.OUT??'qa-output/ENG_01/results',p=join(f,name+'.json');mkdirSync(dirname(p),{recursive:true});writeFileSync(p,JSON.stringify({...data,disturbed},null,1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g,(m,x)=>'['+x.replace(/\s*\n\s*/g,' ')+']')+'\n');return p}
export const list=v=>JSON.stringify(v)
/** Browser and machine for the head of each result. */
export const about=async(browser,extra={})=>({browser:'Chrome '+browser.version()+' headless',cpu:run('sysctl','-n','machdep.cpu.brand_string').trim(),...machine(),...extra})
