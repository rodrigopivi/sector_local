// CORE_50. Starts the old and the new production build in turns, and blocks the new file once.
//   node tasks/evidence/CORE_50/start.mjs OLD_DIST NEW_DIST [PAIRS]
// The server sends text with gzip and other files as they are, as many servers do.
import {createServer} from 'node:http';import {readFileSync,existsSync,writeFileSync} from 'node:fs';import {extname,join} from 'node:path';import {gzipSync} from 'node:zlib';import {chromium} from '../../../tools/chrome.mjs'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'}
async function serve(root){
  const kept=new Map(),server=createServer((q,r)=>{
    const path=decodeURIComponent(q.url.split('?')[0]),f=join(root,path==='/'?'index.html':path);if(!existsSync(f)){r.writeHead(404).end();return}
    if(!kept.has(f)){const type=types[extname(f)]??'application/octet-stream',zip=/^text|json/.test(type),b=readFileSync(f);kept.set(f,[{'content-type':type,'cache-control':'no-store',...zip&&{'content-encoding':'gzip'}},zip?gzipSync(b):b])}
    const [head,b]=kept.get(f);r.writeHead(200,{...head,'content-length':b.length}).end(b)
  });await new Promise(d=>server.listen(0,'127.0.0.1',d));return {server,url:`http://127.0.0.1:${server.address().port}/`}
}
const [,,oldDist,newDist,pairs=5]=process.argv,sites={before:await serve(oldDist),now:await serve(newDist)},browser=await chromium.launch({channel:'chrome'})
const nets={open:null,'20 Mbit/s, 60 ms':{offline:false,latency:60,downloadThroughput:2.5e6,uploadThroughput:1e6}}
async function start(site,net,webgl){
  const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage(),cdp=await context.newCDPSession(page)
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await cdp.send('Network.enable');if(net)await cdp.send('Network.emulateNetworkConditions',net)
  let bytes=0;cdp.on('Network.loadingFinished',e=>{bytes+=e.encodedDataLength})
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(2000))
  await page.goto(sites[site].url);await page.waitForFunction(()=>performance.getEntriesByName('city-ready').length,null,{timeout:120000,polling:20});const received=bytes
  const seen=await page.evaluate(()=>({backend:document.querySelector('canvas').dataset.backend,control:performance.getEntriesByName('city-ready')[0].startTime,files:performance.getEntriesByType('resource').filter(e=>/cathedral-|sillar|start-/.test(e.name)).map(e=>[e.name.split('/').at(-1),Math.round(e.startTime),Math.round(e.responseEnd),e.encodedBodySize])}))
  await context.close();return {site,received,...seen}
}
const out={chrome:browser.version(),runs:[]},median=a=>a.sort((x,y)=>x-y)[a.length>>1]
await start('before');await start('now')
for(const [gl,name] of [[false,'WebGPU'],[true,'WebGL 2']])for(const [net,how] of Object.entries(nets)){
  for(let i=0;i<pairs;i++)for(const site of i%2?['now','before']:['before','now'])out.runs.push({renderer:name,net,pair:i+1,...await start(site,how,gl)})
  for(const site of ['before','now']){const r=out.runs.filter(r=>r.renderer===name&&r.net===net&&r.site===site),c=r.map(r=>r.control);console.log(name,net,site,'control',median(c).toFixed(0),`(${Math.min(...c).toFixed(0)} to ${Math.max(...c).toFixed(0)}) ms, received`,median(r.map(r=>r.received)))}
}
console.log(JSON.stringify(out.runs.at(-1).files),JSON.stringify(out.runs.at(-2).files))
// The failed download: block it, look, then let it through and press Retry. A cut file as well.
for(const [kind,answer] of [['blocked',r=>r.abort()],['cut',r=>r.fulfill({status:200,contentType:'application/octet-stream',body:readFileSync('src/cathedralModel/cathedral.bin').subarray(0,20000)})]]){
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('console',m=>/^(error|warning)$/.test(m.type())&&errors.push(m.text().split('\n')[0]))
  const file=/\/cathedral-[^/]*\.bin$/;await page.route(file,answer);await page.goto(sites.now.url);const card=page.locator('.city-load button');await card.waitFor({timeout:60000})
  const seen={footer:await page.locator('footer').textContent(),card:await page.locator('.city-load').textContent(),errors:errors.map(e=>e.replace(/http:\/\/[\d.:]+/g,''))}
  await page.unroute(file);await card.click();await page.waitForFunction(()=>performance.getEntriesByName('city-ready').length,null,{timeout:120000})
  out[kind]={...seen,'after Retry':await page.locator('canvas').getAttribute('data-backend')};console.log(kind,JSON.stringify(out[kind]));await page.close()
}
await browser.close();for(const s of Object.values(sites))s.server.close()
writeFileSync('tasks/evidence/CORE_50/start.json',JSON.stringify(out).replaceAll('{"renderer"','\n{"renderer"')+'\n')
