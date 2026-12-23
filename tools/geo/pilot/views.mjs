// Matched views of the northern pilot. Needs a build with test hooks:
//   node tasks/evidence/CORE_25/phone.mjs build DIST
//   node tools/geo/pilot/views.mjs DIST OUT [webgl] [night|rain]
// Per place: the existing houses, the generated ones and the existing again in
// one session with residents hidden. The third must repeat the first.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const [dist,out,...flags]=process.argv.slice(2),gl=flags.includes('webgl')
export const views={moralE:[34,-187,8,-191],moralW:[-14,-186.5,16,-191],ugarteS:[-6,-306,-22,-302],ugarteN:[8,-309,-6,-314.5],
  ugarteE:[30,-306,14,-302.4],zela:[-10,-430,-32,-425],santaA:[-57,-374,-49,-388],santaB:[-57,-402,-49,-416],
  ugarteW:[-34,-309.5,-4,-313],zelaE:[-40,-430.5,-14,-426]}
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>console.log('PAGE',e.message))
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&quality=high&north=control`)
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  if(flags.includes('night'))await page.getByText('Noche',{exact:true}).first().click()
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  await page.waitForTimeout(flags.length?9000:3000)
  console.log(await page.evaluate(()=>__game.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'))
  const press=()=>page.keyboard.press('KeyN')
  const grab=async path=>{await page.waitForTimeout(700);return page.screenshot({path})}
  const differ=(a,b)=>page.evaluate(async([a,b])=>{
    const read=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height),g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data}
    const [p,q]=[await read(a),await read(b)];let n=0
    for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>8)n++
    return +(400*n/p.length).toFixed(2)
  },[a.toString('base64'),b.toString('base64')])
  for(const [name,v] of Object.entries(views)){
    await page.evaluate(v=>{
      const {walk,scene}=window.__game
      scene.traverse(o=>{if(o.isSkinnedMesh||/resident|protagon/i.test(o.name))o.visible=false})
      window.__frame=c=>{c.position.set(v[0],1.95,v[1]);c.lookAt(v[2],3.1,v[3]);c.updateMatrixWorld();return true}
    },v)
    await page.waitForTimeout(1200)
    const a=await grab(`${out}/${name}-control.png`)
    await press();const b=await grab(`${out}/${name}-study.png`)
    await press();const c=await grab(`${out}/${name}-again.png`)
    console.log(name.padEnd(8),'changed by the pilot',await differ(a,b),'%, left after switching back',await differ(a,c),'%')
  }
}finally{await browser.close();server.kill()}
