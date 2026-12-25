// Three pictures of the example town: node tasks/evidence/MOD_15/view.mjs OUT
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const out=process.argv[2];mkdirSync(out,{recursive:true})
const server=await createServer({cacheDir:'qa-output/MOD_15/vite',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},optimizeDeps:{include:['three/webgpu']},logLevel:'error',plugins:[{name:'page',configureServer(s){s.middlewares.use('/town.html',async(q,r)=>{r.setHeader('content-type','text/html');r.end(await s.transformIndexHtml('/town.html','<!doctype html><body style="margin:0"><script type="module" src="/tasks/evidence/MOD_15/page.js"></script>'))})}}]});await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-webgpu','--use-angle=metal']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.log('error',e.message));await page.goto(server.resolvedUrls.local[0]+'town.html');await page.waitForFunction(()=>window.show,null,{timeout:30000})
  const first=await page.evaluate(()=>window.show(7));await page.screenshot({path:out+'/seed-7.jpg',type:'jpeg',quality:80})
  const id=first.find(h=>h[0].startsWith('mill/0/left')&&h[0].endsWith('/15009'))[0]
  const one=await page.evaluate(id=>window.show(7,[{kind:'house',id:'blue',of:id,wall:'blue',floors:2,basis:'guess'}]),id);await page.screenshot({path:out+'/one-decision.jpg',type:'jpeg',quality:80})
  const other=await page.evaluate(()=>window.show(8));await page.screenshot({path:out+'/seed-8.jpg',type:'jpeg',quality:80})
  const differ=(a,b)=>a.filter((h,i)=>String(h)!==String(b[i])).map(h=>h[0]);console.log(JSON.stringify({houses:first.length,oneDecision:differ(first,one),otherSeed:differ(first,other).length}))
}finally{await browser.close();await server.close()}
