// Browser review.  node tasks/evidence/QA_31/live.mjs DIST OUT COMMAND [gpu|gl] [low|high] [starts] [--headed] [--own]
//   measure  fresh browser per start: control, first run, repeat run, control
//            --own gives the resident its own copies of the crowd's materials
//   cycles   ten mounts and teardowns, beside an idle control and a variant with its own materials
//   checks   missing content, player input beside the resident, and the untouched route
// Run one at a time, with no other GPU work.
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {chromium} from 'playwright-core'
import {serve} from './serve.mjs'
const args=process.argv.slice(2),headed=args.includes('--headed'),own=args.includes('--own'),[dist,out,command,mode='gpu',tier='low',starts='3']=args.filter(a=>!a.startsWith('--'))
if(!command)throw Error('usage: live.mjs DIST OUT COMMAND …')
mkdirSync(out,{recursive:true});const site=await serve(join(dist,'review'),join(out,'posted')),base=`http://127.0.0.1:${site.port}/`
const launch=()=>chromium.launch({channel:'chrome',headless:!headed,args:['--enable-unsafe-swiftshader','--use-angle=metal','--enable-precise-memory-info',...command==='cycles'?['--js-flags=--expose-gc']:[],...headed?['--window-size=1440,900']:[]]})
const gz=url=>{const p=new URL(url).pathname,b=readFileSync(join(dist,'review',p==='/'?'index.html':decodeURIComponent(p)));return {file:p,bytes:b.length,gzip:gzipSync(b).length}}
async function open(browser,query,{gl=mode==='gl',block}={}){
  const page=await browser.newPage({viewport:headed?null:{width:960,height:600}}),errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
  if(block)await page.route(block,r=>r.abort())
  await page.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)},gl)
  await page.goto(base+query);await page.waitForFunction(()=>window.__camera&&window.__aqpDebug&&window.__residents?.ready&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:120000})
  return {page,errors,requests,load:()=>page.evaluate(()=>import(new URL(window.__qa31Entry,location.href).href).then(()=>{}))}
}
const report={command,mode,tier,headed,node:process.version,date:new Date().toISOString(),starts:[]}
try{
  if(command==='measure')for(let i=0;i<+starts;i++){
    const b=await launch();try{
      const s=await open(b,'?quality='+tier);report.browser=b.version();const before=new Set(s.requests);await s.load();const r=await s.page.evaluate(own=>window.__qa31.measure({quiet:4000,control:4000,own}),own)
      const added=[...new Set(s.requests)].filter(u=>!before.has(u)).map(gz),first=[...before].map(gz),sum=(l,k)=>l.reduce((a,f)=>a+f[k],0)
      r.transfer={beforeGzip:sum(first,'gzip'),addedGzip:sum(added,'gzip'),addedBytes:sum(added,'bytes'),added:added.map(f=>f.file+' '+f.gzip),reviewFilesBefore:first.filter(f=>/qa31|clips-|library-/.test(f.file)).length};r.errors=s.errors;report.starts.push(r)
      const [x,y]=r.runs;console.log(mode,r.backend,r.tier,'p95',r.before.p95Ms,x.p95Ms,y.p95Ms,r.after.p95Ms,'worst',r.before.worstMs,x.worstMs,y.worstMs,'cpu',JSON.stringify(x.cpuMs),JSON.stringify(x.worstByLabel),'draws',r.before.drawCalls,x.live?.drawCalls,r.errors.length)
    }finally{await b.close()}
  }
  if(command==='cycles')await Promise.all(['idle','shared','own'].map(async kind=>{const b=await launch();try{
    const s=await open(b,'?quality='+tier);await s.load();const rows=await s.page.evaluate(k=>window.__qa31.cycles(10,k),kind),last=rows.at(-1),first=rows[1];(report.cycles??={})[kind]={rows,errors:s.errors,mbPerCycle:+((last.heapMB-first.heapMB)/(rows.length-2)).toFixed(2),listenersPerCycle:(last.listeners-first.listeners)/(rows.length-2)}
    console.log(mode,kind,'MB/cycle',report.cycles[kind].mbPerCycle,'listeners/cycle',report.cycles[kind].listenersPerCycle,rows.map(c=>[c.geometries,c.textures,c.heapMB].join('/')).join(' '),s.errors.length)
  }finally{await b.close()}}))
  if(command==='checks'){
    const b=await launch();try{
      // Missing library: the resident stays, waves by itself and never travels.
      for(const [name,block] of [['noManifest','**/library-*.json'],['noPack','**/clips-*.bin']]){
        const s=await open(b,'?quality='+tier,{block});await s.load()
        report[name]=await s.page.evaluate(async()=>{const d=await window.__qa31.mount();window.__qa31.look();const from=d.h.actor.root.position.clone();for(let t=performance.now();!d.done&&performance.now()-t<30000;)await new Promise(requestAnimationFrame);const r={done:d.done,skipped:d.skipped,fallbacks:d.fallbacks,movedMm:+(d.h.actor.root.position.distanceTo(from)*1e3).toFixed(2),visible:d.h.actor.mesh.visible,reserved:d.ledger.released,crowd:window.__residents.people.length};await d.dispose();return r})
        report[name].pageErrors=s.errors;console.log(mode,name,JSON.stringify(report[name]));await s.page.close()
      }
      // The player walks the same with and without the resident.
      for(const on of [false,true]){
        const s=await open(b,'?quality='+tier+'&walkAudit&play');await s.page.waitForFunction(()=>window.__aqpDebug.state().walking,null,{timeout:90000});await s.load();await s.page.waitForTimeout(3000)
        if(on)await s.page.evaluate(async()=>{window.__d=await window.__qa31.mount()})
        const feet=async()=>JSON.parse(await s.page.locator('.walk-toggle').getAttribute('data-feet')),a=await feet();await s.page.keyboard.down('w');await s.page.waitForTimeout(2000);await s.page.keyboard.up('w');await s.page.waitForTimeout(500);const c=await feet()
        const label=on?await s.page.evaluate(async()=>{const l=window.__d.label;await window.__d.dispose();return l}):null
        report[on?'playerBeside':'playerAlone']={metres:+Math.hypot(c[0]-a[0],c[2]-a[2]).toFixed(2),residentWas:label,errors:s.errors};console.log(mode,on,JSON.stringify(report[on?'playerBeside':'playerAlone']));await s.page.close()
      }
      // An ordinary visit to the shipped page asks for none of this.
      const s=await open(b,'?quality='+tier+'&play');await s.page.waitForTimeout(4000);report.ordinary={requests:s.requests.length,review:s.requests.filter(u=>/qa31|clips-|library-/.test(u)).length,errors:s.errors};console.log(mode,JSON.stringify(report.ordinary))
    }finally{await b.close()}
  }
}finally{await site.close()}
writeFileSync(join(out,`${command}-${mode}-${tier}${own?'-own':''}${headed?'-headed':''}.json`),JSON.stringify(report,null,1)+'\n')
