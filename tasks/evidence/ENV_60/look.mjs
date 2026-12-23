import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
// Pictures of the cafe door through the player's own camera, moved and opened with the real keys.
// node tasks/evidence/CORE_25/phone.mjs build DIST   then   node tasks/evidence/ENV_60/look.mjs DIST OUT [closed] [night] [rain] [webgl]   (rain needs night)
const [dist,out,...flags]=process.argv.slice(2),gl=flags.includes('webgl'),closed=flags.includes('closed')
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}}),seen={}
  p.on('pageerror',e=>console.log('PAGE',e.message))
  p.on('console',m=>{if(['error','warning'].includes(m.type())){const t=m.text().slice(0,200);if(!seen[t]){seen[t]=1;console.log('LOG',t)}}})
  if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=high${closed?'':'&interiors'}`)
  await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click()
  if(flags.includes('rain')){await p.getByText('Lluvia',{exact:true}).first().click({timeout:90000});await p.waitForTimeout(8000)}
  await p.waitForTimeout(3000)
  // Stand at x, z and look along a compass angle (0 looks into the cafe). Pitch in mouse pixels, up is negative.
  const stand=async(x,z,angle=0,dy=0,zoom=0)=>{
    await p.evaluate(([x,z])=>{const f=window.__game.walk.feet;f.x=x;f.z=z},[x,z])
    await p.keyboard.press('KeyC')
    await p.waitForTimeout(500)
    await p.evaluate(goal=>{const g=window.__game;g.walk.orbit((g.camera.rotation.y-goal)/.005,0)},angle)
    if(dy)await p.evaluate(d=>window.__game.walk.orbit(0,d),dy)
    if(zoom){await p.mouse.move(480,260);await p.mouse.wheel(0,zoom)}
    await p.waitForTimeout(1500)
  }
  const shot=async name=>{
    const info=await p.evaluate(()=>{const g=window.__game,r=g.renderer.info.render,f=g.walk.feet;return {feet:[f.x,f.y,f.z].map(v=>+v.toFixed(2)),camera:g.camera.position.toArray().map(v=>+v.toFixed(2)),draws:r.drawCalls,triangles:r.triangles,says:document.querySelector('.walk-hud output').textContent}})
    console.log(name,JSON.stringify(info))
    await p.screenshot({path:`${out}/${name}.jpg`,quality:82,type:'jpeg'})
  }
  await stand(11.5,-120.2,.12);await shot('1-shut-far')
  await stand(10.5,-123.6,0);await shot('2-shut')
  if(!closed){
    await p.keyboard.press('KeyE');await p.waitForTimeout(550);await shot('3-half');await p.waitForTimeout(1500)
    await shot('4-open')
    await stand(11.6,-119.6,.15);await shot('5-open-far')
    await stand(10.5,-125.7,0);await shot('6-doorway')
    await stand(10.3,-129,0);await shot('7-inside')
    await stand(10.3,-132.6,Math.PI);await shot('8-looking-out')
    await stand(10.3,-130.5,2.4);await shot('9-corner')
    await stand(10.3,-130.5,0,400,4000);await shot('10-steep')
    await p.mouse.wheel(0,-900)
    await stand(10.5,-128.2,Math.PI);await p.keyboard.press('KeyE');await p.waitForTimeout(2200);await shot('11-shut-inside')
  }
}finally{await b.close();server.kill()}
