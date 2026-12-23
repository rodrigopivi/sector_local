import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
// ENV_61. Pictures of the furnished cafe through the player's own camera, moved and opened with the real keys.
// node tasks/evidence/CORE_25/phone.mjs build DIST   then   node tasks/evidence/ENV_61/look.mjs DIST OUT [jerusalen] [sectors] [ease] [night] [rain] [webgl]   (rain needs night)
const [dist,out,...flags]=process.argv.slice(2),gl=flags.includes('webgl'),extra=['jerusalen','sectors'].filter(f=>flags.includes(f)).map(f=>'&'+f).join('')
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}}),seen={}
  p.on('pageerror',e=>console.log('PAGE',e.message))
  p.on('console',m=>{if(['error','warning'].includes(m.type())){const t=m.text().slice(0,200);if(!seen[t]){seen[t]=1;console.log('LOG',t)}}})
  if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=high&interiors${extra}`)
  await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click().then(()=>p.waitForTimeout(6500))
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
    const info=await p.evaluate(()=>{const g=window.__game,r=g.renderer.info.render,f=g.walk.feet;return {feet:[f.x,f.y,f.z].map(v=>+v.toFixed(2)),camera:g.camera.position.toArray().map(v=>+v.toFixed(2)),draws:r.drawCalls,triangles:r.triangles,textures:g.renderer.info.memory.textures,geometries:g.renderer.info.memory.geometries,says:document.querySelector('.walk-hud output').textContent}})
    console.log(name,JSON.stringify(info))
    await p.screenshot({path:`${out}/${name}.jpg`,quality:82,type:'jpeg'})
  }
  await stand(11.5,-120.2,.12);await shot('01-shut')
  await stand(10.5,-123.6,0);await p.keyboard.press('KeyE');await p.waitForTimeout(2500)
  await stand(11.6,-119.6,.15);await shot('02-open-street')
  await stand(12.4,-121.6,.62);await shot('03-open-side')
  await stand(10.5,-124.4,0);await shot('04-at-the-door')
  await stand(10.5,-125.7,0);await shot('05-doorway')
  await stand(10.5,-127.2,0);await shot('06-inside')
  await stand(10.6,-130.2,-.75);await shot('07-counter')
  await stand(10.7,-130.4,.75);await shot('08-tables')
  await stand(10.5,-131.6,Math.PI+.2);await shot('09-looking-out')
  await stand(10.6,-129.9,2.3);await shot('10-corner')
  await stand(10.3,-130.5,0,400,4000);await shot('11-steep')
  await p.mouse.wheel(0,-900)
  await stand(10.6,-131.7,-1.5);await shot('12-counter-near')
  await stand(10.5,-128,Math.PI);await p.keyboard.press('KeyE');await p.waitForTimeout(2200);await shot('13-shut-inside')
  if(flags.includes('ease')){
    // Mean brightness of the player's body while he stands at points through the open door, seen from the room.
    await p.keyboard.press('KeyE');await p.waitForTimeout(2500)
    const row=[]
    for(let z=-124.2;z>-128;z-=.4){
      await stand(10.5,z,Math.PI)
      const png=(await p.screenshot({clip:{x:462,y:235,width:36,height:70}})).toString('base64')
      row.push([z.toFixed(1),await p.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,i.width,i.height).data;let s=0;for(let k=0;k<d.length;k+=4)s+=d[k]*.2126+d[k+1]*.7152+d[k+2]*.0722;return Math.round(s/d.length*4)},png)])
    }
    console.log('body brightness by Z',JSON.stringify(row))
    // Nobody has a way in yet. Set the two diners of the passage down at a table in the room, for this picture only.
    await p.evaluate(()=>{for(const q of window.__game.residents.people)if(q.dining && q.x>4 && q.x<7){q.x+=9.34-5.4;q.z+=-129.1+123.15}})
    await stand(11,-128.2,.6);await shot('14-residents')
  }
}finally{await b.close();server.kill()}
