// Draws study pictures. node tasks/evidence/DCC_06/view.mjs NAME QUERY WxH [NAME QUERY WxH …]
import {mkdirSync} from 'node:fs';import {chromium} from 'playwright-core';import {createServer} from 'vite'
const out='qa-output/DCC_06/pictures',port=+(process.env.PORT||9806);mkdirSync(out,{recursive:true})
const v=await createServer({root:process.cwd(),server:{port,strictPort:true,host:'localhost',hmr:false,watch:null},logLevel:'error'});await v.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
let bad=false
try{for(let i=2;i<process.argv.length;i+=3){const [name,query,size]=process.argv.slice(i,i+3),[width,height]=size.split('x').map(Number),g=await b.newPage({viewport:{width,height}})
  g.on('pageerror',e=>{bad=true;console.log(name,e.message)});g.on('console',m=>{if(m.type()!=='error'||/404/.test(m.text()))return;bad=true;console.log(name,m.text().slice(0,300))})
  await g.goto(`http://localhost:${port}/tasks/evidence/DCC_06/view.html?${query}`);await g.waitForFunction(()=>window.done,null,{timeout:60000})
  console.log(name,JSON.stringify(await g.evaluate(()=>window.info)));await g.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:90});await g.close()}}finally{await b.close();await v.close()}
if(bad)process.exit(1)
