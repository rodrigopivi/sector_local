// Pictures and numbers of page.js on both graphics interfaces: node tasks/evidence/MOD_14/view.mjs OUT
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const out=process.argv[2];mkdirSync(out,{recursive:true})
const server=await createServer({cacheDir:'qa-output/MOD_14/vite',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},optimizeDeps:{include:['three/webgpu']},logLevel:'error',plugins:[{name:'page',configureServer(s){s.middlewares.use('/town.html',async(q,r)=>{r.setHeader('content-type','text/html');r.end(await s.transformIndexHtml('/town.html','<!doctype html><body style="margin:0"><script type="module" src="/tasks/evidence/MOD_14/page.js"></script>'))})}}]});await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-webgpu','--use-angle=metal']}),result={}
try{for(const gl of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'town.html');await page.waitForFunction(()=>window.run,null,{timeout:30000});const facts=await page.evaluate(gl=>window.run(gl),gl),name=gl?'webgl':'webgpu'
  for(const way of ['adapter','plain']){for(const [v,data] of Object.entries(facts[way].pictures))writeFileSync(`${out}/${name}-${way}-${v}.png`,Buffer.from(data.split(',')[1],'base64'));delete facts[way].pictures}
  result[name]={...facts,errors};await page.close()
}}finally{await browser.close();await server.close()}
writeFileSync(out+'/result.json',JSON.stringify(result,null,1)+'\n');console.log(JSON.stringify(result))
