// The game before and after the roadmaps, from outside, both versions with this same code. One call is one round.
//   node tasks/evidence/QA_35/measure.mjs start|play|trip|first|size|still|free|large|long webgpu|webgl ROUND [before|after]
//   start  a first visit (empty browser, shaders the driver has never seen) and a return with the store of the first
//   play   standing, walking and riding in the Plaza de Armas
//   trip   out into Calle Mercaderes and back, with a store that knows the way: slow frames and memory. One version for each call
//   first  the same trip on a first visit
//   size   what a first visit downloads
//   still  standing for half a minute: when long frames come, and the chip while the processor gets 4 ms of extra work in between
//   calm   waits until the processor and the graphics chip are free. A round that others disturbed goes to disturbed.jsonl and ends with code 75
//   sum    reads all rounds and prints the tables
// Versions lie in qa-output/QA_35/before and after, built with "npx vite build". Even rounds begin with the old one, odd rounds with the new one.
// Rounds below zero only fill the stores and are not counted.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {readFileSync,appendFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {gzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';import {extname,join,normalize,resolve} from 'node:path'
import {chromium} from 'playwright-core';import {launch} from '../../../tools/chrome.mjs';import {machine,others,cpu,origin,sources} from '../../../tools/engine/profile/open.mjs';import {spread,sumProfile,largest} from '../../../tools/engine/profile/sum.mjs'
const [mode,backend='webgpu',roundText='0',only]=process.argv.slice(2),turn=+roundText,webgl=backend==='webgl',home=resolve('qa-output/QA_35'),file=join(home,'rounds.jsonl'),PORT={before:41735,after:41736}
const probe=readFileSync('tools/engine/profile/probe.js','utf8'),own=readFileSync(new URL('./page.js',import.meta.url),'utf8')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.txt':'text/plain'}
async function serve(name){
  const port=PORT[name]??41737,root=['free','large','long'].includes(mode)?join(home,'cap-'+name):join(home,name,'dist'),sent=new Map(),server=createServer(async(q,s)=>{
    const path=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)),f=join(root,path==='/'?'index.html':path)
    try{if(!f.startsWith(root))throw 0;const body=await readFile(f);sent.set(path,body);s.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream','cache-control':path.startsWith('/assets/')?'max-age=31536000, immutable':'no-cache'});s.end(body)}catch{s.writeHead(404);s.end()}})
  await new Promise((r,no)=>server.on('error',no).listen(port,'127.0.0.1',r))
  return {sent,url:`http://127.0.0.1:${port}/?play&walkAudit&quality=high`,close:()=>new Promise(r=>{server.close(r);server.closeAllConnections()})}
}
// CORE_49: an addition far too small to see gives every shader a new text, so that the driver of the system does not know it either.
const change=k=>{
  const D=self.GPUDevice?.prototype,G=self.WebGL2RenderingContext?.prototype
  if(D){const was=D.createShaderModule;D.createShaderModule=function(d){const m=d.code.match(/struct OutputStruct \{\s*(?:@\S+(?: @\S+)* )?(\w+)\s*:\s*vec4<f32>/)?.[1];let c=d.code.replace(/return varyings;/,`varyings.Vertex.x += varyings.Vertex.x * ${k};\nreturn varyings;`);if(m)c=c.replace(/return output;(?![\s\S]*return output;)/,`output.${m} += output.${m} * ${k};\nreturn output;`);return was.call(this,{...d,code:c})}}
  if(G){const was=G.shaderSource;G.shaderSource=function(o,s){return was.call(this,o,s.replace(/(gl_Position = [^;]+;)(?![\s\S]*gl_Position = )/,`$1\ngl_Position.x += gl_Position.x * ${k};`).replace(/(fragColor = [^;]+;)(?![\s\S]*fragColor = )/,`$1\nfragColor += fragColor * ${k};`))}}
}
/** Chrome with its own store in dir. */
async function browser(dir,more=[],viewport={width:1440,height:900}){return launch({channel:'chrome',viewport,deviceScaleFactor:2,args:['--use-angle=metal','--enable-unsafe-webgpu','--enable-webgpu-developer-features',...more]},{start:o=>chromium.launchPersistentContext(dir,o)})}
async function open(b,site,k){
  const page=await b.newPage(),errors=[];if(mode==='long')await page.addInitScript(spy);page.on('pageerror',e=>errors.push(e.message))
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.addInitScript(own);await page.addInitScript(probe);if(k)await page.addInitScript(change,k)
  await page.goto(site.url,{waitUntil:'commit'})
  await page.waitForFunction(()=>performance.getEntriesByName('city-ready').length&&document.querySelector('.walk-toggle')?.dataset.feet,null,{timeout:120000,polling:'raf'})
  return {page,errors}
}
const arrived=page=>page.waitForFunction(()=>__probe.marks['residents=ready'],null,{timeout:120000})
/** A visit: walks for 2 s as soon as the game says that the player can. */
async function visit(dir,site,k){
  const b=await browser(dir)
  try{
    const {page,errors}=await open(b,site,k);await page.keyboard.down('KeyW');await page.waitForTimeout(2000);await page.keyboard.up('KeyW')
    const walked=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(performance.now())))));await arrived(page)
    return {...await page.evaluate(walked=>{const F=__probe.frames,ready=performance.getEntriesByName('city-ready')[0].startTime,first=F.find(x=>x.at>ready&&x.work>1),gaps=F.slice(1).map((x,i)=>[F[i].at,x.at-F[i].at]).filter(([t,d])=>t+d>first.at&&t<walked),last=gaps.filter(g=>g[1]>200).at(-1)
      return {control:Math.round(first.at+first.work),steady:Math.round(last?last[0]+last[1]:first.at+first.work),longest:Math.round(Math.max(...gaps.map(g=>g[1]))),residents:Math.round(__probe.marks['residents=ready']),backend:document.querySelector('canvas').dataset.backend}},walked),errors}
  }finally{await b.close()}
}
/** Frames, work and chip between two moments. */
const part=(page,a,z)=>page.evaluate(([a,z])=>{const F=__probe.frames,i=F.map((f,i)=>i).filter(i=>i&&F[i].at>=a&&F[i].at<z),r=v=>+v.toFixed(2);return {work:i.map(i=>r(F[i].work)),gaps:i.map(i=>r(F[i].t-F[i-1].t)),chip:__qa.chip.filter(c=>c[0]>=a&&c[0]<z).map(c=>r(c[1])),drawn:__qa.drawn.filter(c=>c[0]>=a&&c[0]<z).map(c=>[c[1],r(c[2])])}},[a,z])
const short=p=>({work:spread(p.work,[16]),gaps:spread(p.gaps,[20,50,100]),chip:p.chip.length?spread(p.chip):null,draws:spread(p.drawn.map(d=>d[0])).median,triangles:spread(p.drawn.map(d=>d[1])).median})
const time=page=>page.evaluate(()=>performance.now())
async function play(name,site){
  const b=await browser(join(home,'profiles',name+'-'+backend))
  try{
    const {page,errors}=await open(b,site);await arrived(page);await page.waitForTimeout(2500);await page.evaluate(()=>{__qa.timing=true});await page.waitForTimeout(500);const out={}
    const run=async(label,f,arg)=>{const a=await time(page);const got=await page.evaluate(f,arg);out[label]={...short(await part(page,a,await time(page))),...got}}
    await run('standing',()=>__qa.wait(5000).then(()=>({at:__qa.feet()})))
    await run('walking',async()=>{const from=__qa.feet();__qa.keys(['KeyW']);await __qa.wait(1900);__qa.keys(['KeyA']);await __qa.wait(1900);__qa.keys(['KeyS']);await __qa.wait(1900);__qa.keys(['KeyD']);await __qa.wait(1900);__qa.keys([]);return {from,to:__qa.feet()}})
    // To the bicycle at the south kerb, and east along it.
    await page.evaluate(async()=>{await __qa.go([[11.2,37.6]],{near:.6});await __qa.wait(500)});await page.keyboard.press('KeyE');await page.waitForFunction(()=>document.body.classList.contains('riding'),null,{timeout:3000});await page.waitForTimeout(1000)
    await run('riding',async()=>{const from=__qa.feet();await __qa.ride([[17,42.6],[24,43],[42,43]],0);return {from,to:__qa.feet()}})
    return {...out,backend:await page.evaluate(()=>document.querySelector('canvas').dataset.backend),chipWay:await page.evaluate(()=>__qa.chipWay),errors}
  }finally{await b.close()}
}
/** Share of the graphics chip that other programs use, 0 to 1: the middle of eight looks in four seconds, while nothing of ours runs. */
async function chipLoad(){const seen=[];for(let i=0;i<8;i++){seen.push(+execFileSync('ioreg',['-r','-d','1','-c','IOAccelerator'],{encoding:'utf8',maxBuffer:1e8}).match(/"Device Utilization %"=(\d+)/)[1]/100);await new Promise(r=>setTimeout(r,500))}return seen.sort((a,b)=>a-b)[4]}
/** Memory of a process as the system counts it, MB. */
function footprint(dir){
  const all=execFileSync('ps',['-axo','pid=,ppid=,command='],{encoding:'utf8',maxBuffer:1e8}).split('\n').map(l=>l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean),main=all.find(p=>p[3].includes('--user-data-dir='+dir)&&!p[3].includes('--type='))?.[1],out={}
  for(const [,pid,parent,command] of all)if(parent===main){const type=command.match(/--type=(renderer|gpu-process)/)?.[1];if(type)try{const m=execFileSync('/usr/bin/footprint',['-p',pid],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).match(/[Ff]ootprint:\s*([\d.]+)\s*(KB|MB|GB)/);out[type]=Math.max(out[type]??0,Math.round(+m[1]*{KB:.001,MB:1,GB:1000}[m[2]]))}catch{}}
  return {page:out.renderer,chip:out['gpu-process']}
}
async function first(name,site){const dir=mkdtempSync(join(home,'new-'));try{return await trip(name,site,dir,((1+Math.random())*1e-20).toExponential(6))}finally{rmSync(dir,{recursive:true,force:true})}}
async function trip(name,site,dir=join(home,'profiles',name+'-'+backend),k){
  const b=await browser(dir)
  try{
    const {page,errors}=await open(b,site,k),cdp=await b.newCDPSession(page);await arrived(page);await page.waitForTimeout(3000)
    const memory=async()=>{await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.collectGarbage');await cdp.send('HeapProfiler.collectGarbage');const h=await cdp.send('Runtime.getHeapUsage');await cdp.send('HeapProfiler.disable')
      return {objects:Math.round(h.usedSize/1e6),arrays:Math.round((h.backingStorageSize??0)/1e6),...await page.evaluate(()=>({textures:Math.round(__probe.bytes.texture/1e6),buffers:Math.round(__probe.bytes.buffer/1e6)})),...footprint(dir)}}
    const start=await memory();await page.waitForTimeout(500);const a=await time(page)
    const way=[[20,35],[36,35],[36,-36],[56,-48],[72,-65],[110,-66]]
    await page.evaluate(w=>__qa.go(w).then(()=>0),way);const far=await memory();await page.waitForTimeout(300);const z=await time(page)
    await page.evaluate(w=>__qa.go(w).then(()=>0),[...way].reverse().slice(1).concat([[0,35]]));const p=await part(page,a,z),q=await part(page,z,await time(page));await page.waitForTimeout(2000)
    // The frame in which the memory was read is not the game's.
    return {out:short({...p,gaps:p.gaps.slice(0,-40),work:p.work.slice(0,-40)}),back:short({...q,gaps:q.gaps.slice(3),work:q.work.slice(3)}),start,far,end:await memory(),errors}
  }finally{await b.close()}
}
async function still(name,site){
  const b=await browser(join(home,'profiles',name+'-'+backend))
  try{
    const {page,errors}=await open(b,site);await arrived(page);await page.waitForTimeout(8000);const chip=[]
    for(const burn of [0,4,0,4,0]){await page.evaluate(ms=>{__qa.burn=ms;__qa.timing=true},burn);await page.waitForTimeout(1000);const a=await time(page);await page.waitForTimeout(4000);const list=await page.evaluate(a=>__qa.chip.filter(c=>c[0]>a),a);chip.push({burn,span:spread(list.map(c=>c[1])).median,busy:spread(list.map(c=>c[2])).median})}
    return {chip,errors,long:await page.evaluate(()=>{const F=__probe.frames,ready=performance.getEntriesByName('city-ready')[0].startTime,people=__probe.marks['residents=ready'];return F.slice(1).map((f,i)=>[f,f.at-F[i].at]).filter(([f,gap])=>gap>30&&f.at>ready).map(([f,gap])=>({afterReady:Math.round(f.at-ready),afterPeople:Math.round(f.at-people),gap:Math.round(gap),work:Math.round(f.work)}))})}
  }finally{await b.close()}
}
/** What runs in the long frames of the first ten seconds, and the long frames of three minutes. Uses the builds of cap-NAME for their source maps, at 60 frames in a second. */
async function long(name,site){
  const b=await browser(join(home,'profiles','cap-'+name+'-'+backend)),where=sources(join(home,'cap-'+name))
  try{
    const {page,errors}=await open(b,site),cdp=await b.newCDPSession(page);await cdp.send('Performance.enable');const stop=await cpu(cdp);await page.waitForTimeout(9000);const p=await stop(),zero=await origin(cdp)
    const find=()=>page.evaluate(()=>{const F=__probe.frames,ready=performance.getEntriesByName('city-ready')[0].startTime;return F.slice(1).map((f,i)=>[F[i].at,f.at]).filter(([a,z])=>z-a>30&&z>ready).map(([a,z])=>({a,z,after:Math.round(z-ready),gap:Math.round(z-a)}))})
    const early=(await find()).map(({a,z,...f})=>{const s=sumProfile(p,where,{from:zero+a*1000,to:zero+z*1000});return {...f,busy:Math.round(s.busy),idle:Math.round(s.idle),collecting:Math.round(s.collecting),functions:largest(s.functions,6,s.busy),calls:largest(s.calls,10,s.busy)}})
    await page.waitForTimeout(+(process.env.STAND??171)*1e3);return {early,made:await page.evaluate(()=>{const ready=performance.getEntriesByName('city-ready')[0].startTime;return __made.map(m=>[Math.round(m[0]-ready),...m.slice(1)]).filter(m=>m[0]>1500&&m[0]<5000)}),marks:await page.evaluate(()=>{const ready=performance.getEntriesByName('city-ready')[0].startTime;return Object.fromEntries(Object.entries(__probe.marks).map(([k,v])=>[k,Math.round(v-ready)]))}),all:(await find()).map(f=>[f.after,f.gap]),errors}
  }finally{await b.close()}
}
// What is handed to the chip, and when: new materials and pictures. Only for "long".
const spy=()=>{const L=window.__made=[],now=()=>performance.now(),note=(o,f,tell)=>{const was=o?.[f];if(was)o[f]=function(...a){const t=now(),r=was.apply(this,a),ms=now()-t;L.push([t,f,tell(a),+ms.toFixed(1)]);return r}}
  const D=self.GPUDevice?.prototype,G=self.WebGL2RenderingContext?.prototype,Q=self.GPUQueue?.prototype,size=d=>[d.size?.width??d.size?.[0],d.size?.height??d.size?.[1],d.size?.depthOrArrayLayers??1,d.format,d.label].join(' ')
  for(const f of ['createRenderPipeline','createRenderPipelineAsync'])note(D,f,a=>a[0].label+(a[0].fragment?.targets?.length?'':' shadow')+' '+(a[0].multisample?.count??1))
  note(D,'createTexture',a=>size(a[0]));note(Q,'writeTexture',a=>(a[1].byteLength/1e6).toFixed(2)+' MB');note(Q,'copyExternalImageToTexture',()=>'')
  note(G,'linkProgram',()=>'');for(const f of ['texStorage2D','texStorage3D'])note(G,f,a=>a.slice(1).join(' '));for(const f of ['compressedTexSubImage2D','compressedTexSubImage3D','texSubImage2D','texSubImage3D'])note(G,f,()=>'')
  note(G,'getProgramParameter',()=>'')}
/** Standing with a picture of four times as many points and no limit, without time stamps: the chip is the limit, and the frames in a second show its real work. */
async function large(name,site){
  const b=await browser(join(home,'profiles','cap-'+name+'-'+backend),['--disable-frame-rate-limit','--disable-gpu-vsync'],{width:2880,height:1800})
  try{
    const {page,errors}=await open(b,{url:site.url+'&cap=off'});await arrived(page);await page.waitForTimeout(8000);const a=await time(page);await page.waitForTimeout(8000);const z=await time(page),p=await part(page,a,z)
    return {fps:+(p.work.filter(w=>w>1).length/(z-a)*1e3).toFixed(1),...short(p),canvas:await page.evaluate(()=>{const c=document.querySelector('canvas');return c.width+'×'+c.height}),errors}
  }finally{await b.close()}
}
/** Standing, drawn as fast as the machine can, so that the chip runs at its full clock. Needs builds of tools/engine/profile/build.mjs in cap-NAME, which know ?cap=off. */
async function free(name,site){
  const b=await browser(join(home,'profiles','cap-'+name+'-'+backend),['--disable-frame-rate-limit','--disable-gpu-vsync'])
  try{
    const {page,errors}=await open(b,{url:site.url+'&cap=off'});await arrived(page);await page.waitForTimeout(8000);const c=await time(page);await page.waitForTimeout(5000);const plain=await part(page,c,await time(page)),fps=Math.round(plain.work.filter(w=>w>1).length/5)
    // The time stamps themselves slow a WebGPU without limit, so the frames are counted before they begin.
    await page.evaluate(()=>{__qa.timing=true});await page.waitForTimeout(500);const a=await time(page);await page.waitForTimeout(4000);const z=await time(page),p=await part(page,a,z)
    const chip=await page.evaluate(a=>__qa.chip.filter(c=>c[0]>a),a),kinds={},passes=await page.evaluate(()=>__qa.passes)
    // The passes of all frames that were read: how often each kind comes in a frame, its draws, its time.
    for(const f of passes)for(const [w,d,ms] of f){const k=kinds[w]??={times:0,draws:0,ms:0};k.times++;k.draws+=d;k.ms+=ms??0}
    return {fps,...short(p),busy:spread(chip.map(c=>c[2])).median,read:passes.length,passes:Object.fromEntries(Object.entries(kinds).map(([w,k])=>[w,{perFrame:+(k.times/passes.length).toFixed(2),draws:+(k.draws/passes.length).toFixed(1),ms:+(k.ms/passes.length).toFixed(3)}])),errors}
  }finally{await b.close()}
}
async function size(name,site){
  const dir=mkdtempSync(join(home,'new-')),b=await browser(dir)
  try{const {page}=await open(b,site),at=()=>{let raw=0,packed=0;const kinds={};for(const [p,body] of site.sent){const text=/\.(js|css|json|html|svg|txt|wasm)$/.test(p)||p==='/',n=text?gzipSync(body).length:body.length;raw+=body.length;packed+=n;const kind=p==='/'?'.html':extname(p);kinds[kind]=(kinds[kind]??0)+n}return {files:site.sent.size,rawMB:+(raw/1e6).toFixed(2),packedMB:+(packed/1e6).toFixed(2),kindsKB:Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,Math.round(v/1e3)]))}}
    const control=at();await arrived(page);await page.waitForTimeout(6000);return {control,settled:at()}}finally{await b.close();rmSync(dir,{recursive:true,force:true})}
}
if(mode==='sum'){
  const rounds=readFileSync(file,'utf8').trim().split('\n').map(l=>JSON.parse(l)).filter(r=>r.turn>=0),get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o)
  const show=(title,m,rows)=>{for(const r of ['webgpu','webgl']){const list=rounds.filter(x=>x.mode===m&&x.backend===r);if(!list.length)continue;console.log(`\n${title}, ${r}`)
    for(const [label,path] of rows){const v=n=>list.map(x=>get(x.results[n],path)).filter(Number.isFinite),b=v('before'),a=v('after');if(!b.length||!a.length)continue
      const s=[spread(b),spread(a)],lo=l=>Math.min(...l),hi=l=>Math.max(...l),apart=hi(a)<lo(b)?'less in every round':lo(a)>hi(b)?'MORE in every round':'ranges overlap',few=Math.min(b.length,a.length)<5?', but too few rounds to say so':''
      console.log(`  ${label.padEnd(34)}${String(s[0].median).padStart(8)} (${lo(b)}–${hi(b)})  →${String(s[1].median).padStart(8)} (${lo(a)}–${hi(a)})  n ${b.length}/${a.length}  ${apart}${few}`)}}}
  show('Start','start',['first','again'].flatMap(k=>[['control','control'],['steady','moves for good'],['longest','longest frame in 2 s'],['residents','residents ready']].map(([p,l])=>[(k==='first'?'first visit: ':'return: ')+l,k+'.'+p])))
  show('Plaza','play',['standing','walking','riding'].flatMap(k=>[['work.median','work median'],['work.p99','work p99'],['chip.median','chip median'],['chip.p95','chip p95'],['draws','draws in a frame'],['triangles','million triangles'],['gaps.worst','longest frame'],['gaps.over20','frames over 20 ms']].map(([p,l])=>[k+': '+l,k+'.'+p])))
  for(const [title,m] of [['Trip on a first visit','first'],['Trip again','trip']])show(title,m,[...['out','back'].flatMap(k=>[['work.median','work median'],['work.p99','work p99'],['gaps.worst','longest frame'],['gaps.over20','frames over 20 ms'],['gaps.over50','frames over 50 ms']].map(([p,l])=>[k+': '+l,k+'.'+p])),...['start','far','end'].flatMap(k=>['page','chip','objects','arrays','textures','buffers'].map(p=>[`${k}: ${p} MB`,k+'.'+p]))])
  show('Download','size',['control','settled'].flatMap(k=>[['rawMB','MB'],['packedMB','MB, text packed'],['files','files']].map(([p,l])=>[k+': '+l,k+'.'+p])))
  show('As fast as possible, standing','free',[['fps','frames in a second'],['work.median','work median'],['chip.median','chip median'],['busy','chip busy median'],['draws','draws in a frame'],['triangles','million triangles']].map(([p,l])=>[l,p]))
  show('The chip as the limit, four times the points, standing','large',[['fps','frames in a second'],['work.median','work median']].map(([p,l])=>[l,p]))
  const bad=rounds.flatMap(x=>Object.entries(x.results).flatMap(([n,r])=>[r,r.first,r.again].flatMap(q=>q?.errors??[]).map(e=>`${x.mode} ${x.backend} ${n}: ${e}`)));console.log('\nerrors',bad.length?bad:'none','\nrounds beside other work',rounds.filter(x=>x.busy.some(v=>v>.22)||x.chips?.some(v=>v>.15)).length,'of',rounds.length,'· power',[...new Set(rounds.map(x=>x.machine.power))].join())
}else if(mode==='calm'){
  // Waits until nobody else uses the processor or the chip. Not in the queue, so that nobody waits for it.
  while(await others()>.22||await chipLoad()>.15)await new Promise(r=>setTimeout(r,20000))
}else{
  mkdirSync(join(home,'profiles'),{recursive:true})
  const results={},busy=[await others()],chips=[await chipLoad()],loud=()=>busy.some(v=>v>.22)||chips.some(v=>v>.15);if(loud()){console.log(mode,backend,turn,'not begun, processor',busy.join(),'chip',chips.join());process.exit(75)}
  const names=only?[only]:turn%2?['after','before']:['before','after']
  for(const name of names){
    const site=await serve(name)
    try{
      if(mode==='start'){const dir=mkdtempSync(join(home,'new-')),k=((1+Math.random())*1e-20).toExponential(6);try{results[name]={first:await visit(dir,site,k),again:await visit(dir,site,k)}}finally{rmSync(dir,{recursive:true,force:true})}}
      else results[name]=await {play,trip,first,size,still,free,large,long}[mode](name,site)
    }finally{await site.close()}
    await new Promise(r=>setTimeout(r,1500))
  }
  busy.push(await others());chips.push(await chipLoad())
  appendFileSync(loud()?join(home,'disturbed.jsonl'):file,JSON.stringify({mode,backend,turn,names,when:new Date().toISOString(),busy:busy.map(v=>+v.toFixed(2)),chips,machine:machine(),results})+'\n')
  console.log(mode,backend,turn,names.join(' then '),'busy',busy.map(v=>v.toFixed(2)).join(' '),'chip',chips.join(' '),JSON.stringify(results).slice(0,600))
  if(loud())process.exit(75)
}
process.exit()
