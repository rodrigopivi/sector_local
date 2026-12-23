// Draws the views. GL=1 for WebGL 2. Names of views as argument, separated by commas.
import {mkdirSync} from 'node:fs';import {chromium} from 'playwright-core';import {createServer} from 'vite'
const out='qa-output/DCC_24',port=+(process.env.PORT||9824);mkdirSync(out,{recursive:true})
const v=await createServer({root:process.cwd(),server:{port,strictPort:true,host:'127.0.0.1',hmr:false,watch:null},logLevel:'error'});await v.listen()
const V={photo:['-40.49,4.14,42.58,-27.36,-4.28,16.95,46.8,-0.0066','1200x800'],old:['-30,5,72,-8,-5,0,52','1280x900'],south:['-10,-2,62,-10,-5,0,62','1400x560'],north:['-10,-2,-62,-10,-5,0,62','1400x560','-50,60,-50'],deck:['27,1.9,1,-20,1.6,0,60','1200x700'],railing:['-20.6,2.15,5.35,-23.7,1.5,4.9,70','1200x800','60,55,-20'],road:['14.8,-6.2,45,14,-4,0,60','1000x700'],foot:['-30,-7,-22,-22,-8,-4,60','1000x700','-50,60,-50']}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
let bad=false
try{for(const [k,[p,s,sun]] of Object.entries(V)){if(process.argv[2]&&!process.argv[2].split(',').includes(k))continue
  const [width,height]=s.split('x').map(Number),g=await b.newPage({viewport:{width,height}})
  g.on('pageerror',e=>{bad=true;console.log(k,e.message)});g.on('console',m=>{if(m.type()!=='error'||/404/.test(m.text()))return;bad=true;console.log(k,m.text().slice(0,300))})
  await g.goto(`http://127.0.0.1:${port}/tasks/evidence/DCC_24/view.html?${process.env.GL?'gl&':''}v=${p}${sun?'&s='+sun:''}`);await g.waitForFunction(()=>window.done,null,{timeout:60000})
  console.log(k,JSON.stringify(await g.evaluate(()=>window.info)));await g.screenshot({path:`${out}/${k}${process.env.GL?'-gl':''}.jpg`,type:'jpeg',quality:88});await g.close()}}finally{await b.close();await v.close()}
if(bad)process.exit(1)
