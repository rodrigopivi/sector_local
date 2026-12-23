// ENV_62. Does leaving out the distant streets show? The camera stands in one place and draws the same moment twice:
// once with everything, once as the game does it. Then it walks out through the door and counts what each frame draws.
// node tasks/evidence/ENV_62/leave.mjs DIST OUT cafe|shop [night] [webgl] [touch]
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const [dist,out,where,...flags]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const door=where==='shop'?{x:122.8,z:-71.652,c:.99843,s:-.05598,near:-1.1}:{x:10.5,z:-125,c:1,s:0,near:-1.4}
const port=9200+Math.floor(Math.random()*400),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)])
await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const p=await (await b.newContext({viewport:{width:960,height:540},hasTouch:flags.includes('touch'),isMobile:flags.includes('touch')})).newPage()
  p.on('pageerror',e=>console.log('PAGE',e.message))
  await p.addInitScript(webgl=>{
    window.__made=0
    if(webgl)Object.defineProperty(navigator,'gpu',{value:undefined})
    else for(const n of ['createRenderPipeline','createRenderPipelineAsync','createShaderModule']){const o=GPUDevice.prototype[n];GPUDevice.prototype[n]=function(...a){window.__made++;return o.apply(this,a)}}
  },flags.includes('webgl'))
  await p.goto(`http://127.0.0.1:${port}/?play&walkAudit&quality=high&interiors&shop`)
  await p.waitForFunction(()=>window.__game?.walk.feet && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:90000})
  if(flags.includes('night')){await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(6500)}
  await p.waitForTimeout(4000)
  // Open the door from the street.
  const put=v=>p.evaluate(([d,v])=>{const f=window.__game.walk.feet;f.x=d.x+d.s*v;f.z=d.z+d.c*v},[door,v])
  await put(1.9);await p.waitForTimeout(600);await p.keyboard.press('KeyE');await p.waitForTimeout(1800)
  const {rows:views,walk}=await p.evaluate(async d=>{
    const g=window.__game,{scene,camera,renderer,lighting}=g,own=scene.onBeforeRender,wait=()=>new Promise(requestAnimationFrame)
    const names=['Jardines','Flores','Municipal','San Agustín','Basílica Catedral de Arequipa','Calle San Francisco','Calle Santa Catalina','Moral · Ugarte · Zela','Calle Mercaderes','Calle Jerusalén','Piloto norte']
    // Whatever moves by itself would differ between the two pictures.
    const still=scene.children.filter(o=>/Residentes|pigeons|Caminante/.test(o.name))
    const canvas=renderer.domElement,copy=new OffscreenCanvas(960,540),ink=copy.getContext('2d',{willReadFrequently:true}),rows=[]
    const shot=async everything=>{
      scene.onBeforeRender=function(...a){own.apply(this,a);for(const o of still)o.visible=false;if(everything)for(const o of scene.children)if(names.includes(o.name))o.visible=true}
      // The scene is drawn once per frame number, so give each picture its own.
      for(let i=0;i<2;i++){renderer._nodes.nodeFrame.update();renderer.info.reset();lighting.render(true)}
      ink.drawImage(canvas,0,0,960,540)
      return {data:ink.getImageData(0,0,960,540).data,draws:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles}
    }
    const keep=[camera.position.clone(),camera.quaternion.clone()]
    for(const [name,v,u,U,y] of [['deep',d.near-3,0,0,1.8],['just hidden',d.near-1.4,0,0,1.8],['just hidden, left',d.near-1.4,-.8,3,1.8],['just hidden, right',d.near-1.4,.8,-3,1.8],['window, west',d.near-1.4,-2.6,-16,1.8],['window, far west',d.near-1.4,-1.9,-24,1.8],['window, east',d.near-1.4,-5.3,12,1.8],['window, up',d.near-1.4,-4,-9,.5],['low',d.near-2,0,0,.5],['doorway',d.near+.6,0,0,1.8],['doorway, left',d.near+.6,0,-9,1.8],['first step',.8,0,-6,1.8],['outside',2.5,0,9,1.8]]){
      await wait()
      const at=(u,v)=>[d.x+d.c*u+d.s*v,d.z-d.s*u+d.c*v],[x,z]=at(u,v),[X,Z]=at(U,v+7)
      camera.position.set(x,y,z);camera.lookAt(X,1.7,Z);camera.updateMatrixWorld(true)
      await shot(true);const a=await shot(true),b=await shot(false),c=await shot(true)
      const diff=(p,q)=>{let far=0,most=0;for(let i=0;i<p.data.length;i+=4){const e=Math.max(Math.abs(p.data[i]-q.data[i]),Math.abs(p.data[i+1]-q.data[i+1]),Math.abs(p.data[i+2]-q.data[i+2]));if(e>3)far++;most=Math.max(most,e)}return [far,most]}
      let lit=0;for(let i=0;i<b.data.length;i+=4)lit+=b.data[i]
      rows.push([name,...diff(a,b),...diff(a,c),a.draws,a.triangles,b.draws,b.triangles,Math.round(lit/518400)])
    }
    // Walking out frame by frame, as the game draws it: phones keep older shadow maps for a while.
    const walk=everything=>{
      const frames=[]
      scene.onBeforeRender=function(...a){own.apply(this,a);for(const o of still)o.visible=false;if(everything)for(const o of scene.children)if(names.includes(o.name))o.visible=true}
      for(let i=-6;i<60;i++){
        const v=d.near-2.6+Math.max(0,i)*.1
        camera.position.set(d.x+d.s*v,1.8,d.z+d.c*v);camera.lookAt(d.x+d.s*(v+7),1.7,d.z+d.c*(v+7));camera.updateMatrixWorld(true)
        renderer._nodes.nodeFrame.update();renderer.info.reset();lighting.render(i===-6?true:'moving')
        ink.drawImage(canvas,0,0,960,540);if(i>=0)frames.push([ink.getImageData(0,0,960,540).data,renderer.info.render.drawCalls])
      }
      return frames
    }
    // The city's own movement can differ between two walks, so the same walk with everything, three times over, is the control.
    const against=(p,q)=>p.flatMap(([a],k)=>{const b=q[k][0];let far=0,x0=999,x1=0,y0=999,y1=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>3){far++;const x=i/4%960,y=Math.floor(i/3840);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return far?[`frame ${k}: ${far} px in ${x0}-${x1}, ${y0}-${y1}`]:[]})
    walk(true)
    const control=[],changed=[];let fewer=0
    for(let k=0;k<3;k++){const a=walk(true),b=walk(false);control.push(...against(a,walk(true)));changed.push(...against(a,b));fewer+=a.filter(([,n],i)=>b[i][1]<n).length}
    rows.walk=`walking out, 3 x 60 frames: ${changed.length} differ from everything drawn [${changed.join('; ')}]; control ${control.length} [${control.join('; ')}]; ${fewer} frames drew less`
    scene.onBeforeRender=own;for(const o of still)o.visible=true
    camera.position.copy(keep[0]);camera.quaternion.copy(keep[1])
    return {rows,walk:rows.walk}
  },door)
  if(new Set(views.map(v=>v[9])).size<5 || views[0][5]===views[0][7])throw Error('the pictures were not drawn anew')
  console.log('view | pixels that differ, largest | same picture twice | draws and triangles with everything | as the game does it | mean red')
  for(const [n,a,b,c,d,e,f,g,h,l] of views)console.log(n.padEnd(20),`${a} px, ${b} | ${c} px, ${d} | ${e}, ${f} | ${g}, ${h} | ${l}`)
  console.log(walk)
  // The walk out: what every frame draws, and whether the switch makes the graphics card build anything.
  await put(door.near-3.2);await p.keyboard.press('KeyC');await p.waitForTimeout(2500)
  await p.evaluate(d=>{
    const g=window.__game,{scene,camera,renderer}=g,own=scene.onBeforeRender,log=window.__log=[]
    g.walk.orbit((camera.rotation.y-Math.atan2(d.s,d.c)-Math.PI)/.005,0)
    const far=scene.getObjectByName('Calle San Francisco')
    const tick=()=>{const i=renderer.info.render,c=camera.position;log.push([+(d.s*(c.x-d.x)+d.c*(c.z-d.z)).toFixed(2),far.visible,i.drawCalls,i.triangles,window.__made]);window.__tick=requestAnimationFrame(tick)};tick()
  },door)
  await p.waitForTimeout(1500);await p.keyboard.down('KeyW');await p.waitForTimeout(4200);await p.keyboard.up('KeyW')
  const log=await p.evaluate(()=>{cancelAnimationFrame(window.__tick);return window.__log})
  const changes=log.flatMap((r,i)=>i&&r[1]!==log[i-1][1]?[i]:[])
  console.log(log.length,'frames,',changes.length,'switches; built on the card during the walk:',log.at(-1)[4]-log[0][4])
  for(const i of changes)for(let k=i-3;k<i+6;k++)if(log[k]){const [v,shown,d,t,m]=log[k];console.log(k===i?'>':' ',`frame ${k}: camera ${v} m, streets ${shown?'on':'off'}, ${d} draws, ${t} triangles, ${m-log[0][4]} built`)}
}finally{await b.close();server.kill()}
