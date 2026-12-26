// node tasks/evidence/CORE_59/shadow.mjs PORT OUT [quality=high] [webgl]
// Rides to an open place, stops everything and shifts only the grid of the shadow maps, 2.5 cm at a time, as one step of the
// player does. A good shadow stays the same. Then measures the work of a frame while the picture moves.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [port,out,quality='high',webgl]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:1440,height:810}});page.on('pageerror',e=>console.log('ERR',e.message));page.on('console',m=>m.type()==='error'&&console.log('LOG',m.text().slice(0,300)))
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.route(/src\/cities\/arequipa\/start\.ts/,async r=>{const a=await r.fetch();await r.fulfill({response:a,body:(await a.text()).replace(/installDebug\(\{\s*renderer,\s*scene,\s*walk\s*\}\)/,'(window.__g={renderer,scene,walk,camera,lighting},installDebug({renderer,scene,walk}))')})})
  await page.goto(`http://127.0.0.1:${port}/?play&quality=${quality}`)
  await page.waitForFunction(()=>window.__g?.walk.feet&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:90000})
  await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  const measure=async name=>{
    const o=await page.evaluate(async()=>{
      const g=window.__g,c=g.lighting.cascades,render=window.__render??=g.lighting.render,frame=g.renderer._nodes.nodeFrame
      const Vec=g.camera.position.constructor,dir=new Vec(86,55,56).normalize(),ax=new Vec(0,1,0).cross(dir).normalize(),ay=dir.clone().cross(ax)
      let off=[0,0];const ub=c.updateBefore;c.updateBefore=function(...a){ub.apply(this,a);for(const l of this.lights){const d=ax.clone().multiplyScalar(off[0]).addScaledVector(ay,off[1]);l.position.add(d);l.target.position.add(d)}}
      const cv=g.renderer.domElement,W=cv.width,H=cv.height,can=new OffscreenCanvas(W,H),x=can.getContext('2d',{willReadFrequently:true}),list=[]
      for(let k=0;k<9;k++){off=[.023*k,.011*k];for(let n=0;n<2;n++){frame.update();render(true)}x.drawImage(cv,0,0);list.push(x.getImageData(0,0,W,H))}
      c.updateBefore=ub
      let many=0,sum=0,px=0
      for(let k=1;k<9;k++){const p=list[k-1].data,q=list[k].data;for(let v=H*.25|0;v<(H*.95|0);v++)for(let u=W*.2|0;u<(W*.7|0);u++){const i=4*(v*W+u),d=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));if(d>12)many++;sum+=d;px++}}
      x.putImageData(list[0],0,0);const f=new FileReader(),picture=await new Promise(async d=>{f.onload=()=>d(f.result);f.readAsDataURL(await can.convertToBlob({type:'image/png'}))})
      // One draw per frame of the browser, waiting for the card on WebGPU.
      const work=[],card=[],tri=[],queue=g.renderer.backend.device?.queue;g.lighting.render=()=>{}
      for(let i=0;i<150;i++){await new Promise(requestAnimationFrame);g.camera.position.x+=i%2?.02:-.02;const t=performance.now();render('moving');const cpu=performance.now()-t;if(queue)await queue.onSubmittedWorkDone();if(i>19){work.push(cpu);card.push(performance.now()-t);tri.push(g.renderer.info.render.triangles/1e6)}}
      g.lighting.render=render
      const mid=l=>+l.sort((a,b)=>a-b)[l.length>>1].toFixed(2)
      return {picture,text:{'cm per point':c.lights.map(l=>+(200*l.shadow.camera.right/l.shadow.mapSize.width).toFixed(1)),'changed points per step':Math.round(many/8),'mean change':+(sum/px).toFixed(3),'work ms':mid(work),...(queue?{'with the card ms':mid(card)}:{}),'million triangles':mid(tri)}}})
    console.log(quality,webgl?'WebGL 2':'WebGPU',name,JSON.stringify(o.text));writeFileSync(`${out}/${name}.png`,Buffer.from(o.picture.split(',')[1],'base64'))}
  await page.evaluate(async()=>{const h=(await import('/src/debug/hooks.ts')).walkHook(),b=(await import('/src/vehicles/parking.ts')).parkedBicycles.find(b=>b.id==='sf-zela-b')
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.8,.8],[-.8,-.8]]){try{h.place(b.x+dx,b.z+dz,b.yaw)}catch{continue}if(h.ride.near&&h.ride.mount())return}throw Error('No bicycle')})
  await page.waitForTimeout(2200);await page.keyboard.down('w');await page.waitForTimeout(2500);await page.keyboard.up('w');await measure('bicycle')
  for(const [name,x,z,yaw] of [['plaza',30,20,.6],['ugarte',-200,-311,1.57]]){
    await page.evaluate(async([x,z,yaw])=>(await import('/src/debug/hooks.ts')).walkHook().place(x,z,yaw),[x,z,yaw]);await page.waitForTimeout(700)
    await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w');await page.waitForTimeout(400);await measure(name)}
}finally{await browser.close()}
