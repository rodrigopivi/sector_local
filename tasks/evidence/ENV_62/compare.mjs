// ENV_62. The same places in two builds: pictures side by side, and how much shader code each build compiles.
// node tasks/evidence/ENV_62/compare.mjs DIST_A DIST_B OUT [night] [rain] [webgl] -- name,x,z,angle[,open] ...
// People outside move, so compare from places that do not see them. A second run of one build shows the noise.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const [a,b,out,...rest]=process.argv.slice(2),cut=rest.indexOf('--'),flags=rest.slice(0,cut),poses=rest.slice(cut+1).map(p=>p.split(','))
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
async function visit(dist,tag){
  const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
  await new Promise(r=>server.stdout.once('data',r))
  const p=await browser.newPage({viewport:{width:960,height:540}})
  p.on('pageerror',e=>console.log(tag,'PAGE',e.message))
  try{
    await p.addInitScript(webgl=>{
      window.__code=[]
      if(webgl){Object.defineProperty(navigator,'gpu',{value:undefined});const s=WebGL2RenderingContext.prototype,o=s.shaderSource;s.shaderSource=function(x,t){window.__code.push(t.length);return o.call(this,x,t)}}
      else{const s=GPUDevice.prototype,o=s.createShaderModule;s.createShaderModule=function(d){window.__code.push(d.code.length);return o.call(this,d)}}
    },flags.includes('webgl'))
    await p.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=high&interiors`)
    await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
    if(flags.includes('night')){await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(6500)}
    if(flags.includes('rain')){await p.getByText('Lluvia',{exact:true}).first().click();await p.waitForTimeout(6000)}
    await p.waitForTimeout(6000)
    for(const [name,x,z,angle=0,open] of poses){
      await p.evaluate(([x,z])=>{const f=window.__game.walk.feet;f.x=x;f.z=z},[+x,+z]);await p.keyboard.press('KeyC');await p.waitForTimeout(500)
      await p.evaluate(goal=>{const g=window.__game;g.walk.orbit((g.camera.rotation.y-goal)/.005,0)},+angle)
      if(open){await p.keyboard.press('KeyE');await p.waitForTimeout(1600)}
      await p.waitForTimeout(2500)
      await p.screenshot({path:`${out}/${name}-${tag}.png`})
    }
    const code=await p.evaluate(()=>window.__code)
    console.log(tag,code.length,'shader modules',code.reduce((s,n)=>s+n,0),'characters')
  }finally{await p.close();server.kill()}
}
try{
  await visit(a,'a');await visit(b,'b')
  const p=await browser.newPage({viewport:{width:960,height:540}})
  for(const [name] of poses){
    const [x,y]=['a','b'].map(t=>'data:image/png;base64,'+readFileSync(`${out}/${name}-${t}.png`).toString('base64'))
    const r=await p.evaluate(async ([x,y])=>{
      const get=async s=>{const i=new Image();i.src=s;await i.decode();const c=new OffscreenCanvas(i.width,i.height),g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height)}
      const A=await get(x),B=await get(y);let sum=0,far=0,most=0
      for(let i=0;i<A.data.length;i+=4){const d=Math.max(...[0,1,2].map(k=>Math.abs(A.data[i+k]-B.data[i+k])));sum+=d;if(d>3)far++;most=Math.max(most,d)}
      return {mean:sum/(A.data.length/4),far:100*far/(A.data.length/4),most}
    },[x,y])
    console.log(name.padEnd(10),'mean difference',r.mean.toFixed(3),'of 255 ·',r.far.toFixed(2)+'% of pixels over 3 · largest',r.most)
  }
}finally{await browser.close()}
