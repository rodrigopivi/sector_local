// ENV_62. Which parts of the city are drawn from one place, in the picture and in the sun's shadow maps, standing still and in a frame where the camera moves.
// node tasks/evidence/ENV_62/who.mjs DIST [url flags] -- x,z,angle,pitch,zoom ...    Pitch and zoom in mouse pixels.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
const [dist,...rest]=process.argv.slice(2),cut=rest.indexOf('--'),flags=rest.slice(0,cut).map(f=>'&'+f).join(''),places=rest.slice(cut+1).map(p=>p.split(',').map(Number))
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ENV_62',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const p=await b.newPage({viewport:{width:960,height:540}})
  await p.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=high&interiors${flags}`)
  await p.waitForFunction(()=>window.__game?.walk.feet && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:90000})
  await p.waitForTimeout(6000)
  await p.evaluate(()=>{
    const {scene}=window.__game,seen=window.__seen={}
    const count=(pass,o)=>{let top=o;while(top.parent && top.parent!==scene)top=top.parent;const i=scene.children.indexOf(top),g=o.geometry,n=(g.index??g.attributes.position)?.count/3*(o.count??1);const k=pass+' '+(top.name||top.type+' '+i);(seen[k]??=[0,0])[0]++;seen[k][1]+=n}
    window.__watch=()=>scene.traverse(o=>{if(!o.geometry || o.__w)return;o.__w=1;const a=o.onBeforeRender,b=o.onBeforeShadow;o.onBeforeRender=function(...x){count('picture',o);return a.apply(this,x)};o.onBeforeShadow=function(...x){count('shadow',o);return b.apply(this,x)}})
  })
  for(const [x,z,angle=0,dy=0,zoom=0] of places){
    await p.evaluate(([x,z])=>{const f=window.__game.walk.feet;f.x=x;f.z=z},[x,z]);await p.keyboard.press('KeyC');await p.waitForTimeout(500)
    await p.evaluate(([goal,dy])=>{const g=window.__game;g.walk.orbit((g.camera.rotation.y-goal)/.005,dy)},[angle,dy])
    if(zoom){await p.mouse.move(480,260);await p.mouse.wheel(0,zoom)}
    await p.waitForTimeout(2500)
    for(const moving of [false,true]){
      const r=await p.evaluate(async moving=>{
        const g=window.__game,wait=()=>new Promise(requestAnimationFrame);window.__watch()
        const next=async()=>{const n=window.__drew;while(window.__drew===n)await wait()}
        if(moving)g.walk.orbit(1,0)
        await next();for(const k in window.__seen)delete window.__seen[k]
        if(moving)g.walk.orbit(1,0)
        const n=window.__drew;await next()
        const i=g.renderer.info.render
        return {frames:window.__drew-n,camera:g.camera.position.toArray().map(v=>+v.toFixed(1)),draws:i.drawCalls,triangles:i.triangles,seen:Object.entries(window.__seen).map(([k,v])=>[k,v[0],Math.round(v[1]/1000)]).sort((a,b)=>b[2]-a[2]).slice(0,14)}
      },moving)
      console.log(moving?'moving':'still',JSON.stringify([x,z]),'camera',r.camera.join(),r.draws,'draws',r.triangles,'triangles')
      console.log('   '+r.seen.map(([k,d,t])=>`${k} ${d}/${t}k`).join(' · '))
    }
    if(zoom)await p.mouse.wheel(0,-900)
  }
}finally{await b.close();server.kill()}
