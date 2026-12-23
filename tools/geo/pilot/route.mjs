// The real player crosses the northern pilot with the game's own keys.
//   node tools/geo/pilot/route.mjs DIST foot|bike out|back [study|control] [gl] [phone]
// phone: a pretend iPhone 14 with the processor slowed four times.
// Reports time, floor contact, collisions, camera and long frames.
import {chromium,devices} from 'playwright-core'
import {spawn} from 'node:child_process'
const [dist,how,way,mode='study',...flags]=process.argv.slice(2),gl=flags.includes('gl'),phone=flags.includes('phone')
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/GEO_08/reports',String(port)])
await new Promise(r=>server.stdout.once('data',r))
// Middle of each street, except San Francisco, where planters stand on it, and
// Moral eastwards, where the car drives towards the walker and stops for them.
const loop=[[50,-185.5],[-52,-186],[-57,-192],[-57,-303],[-52,-308.5],[52,-305.5],[67.5,-311],[67.5,-424],[52,-433]]
const routes={foot:{out:[...loop,[20,-432.5]],back:[[-52,-184],[-44,-182.8],[48,-182.8],[67.5,-192],[67.5,-298],[52,-305.5],[-52,-308.5],[-57,-315],[-57,-425],[-50,-431.5],[20,-432.5]]},
  bike:{out:[[-50,-431.5],[-57,-425],[-57,-315],[-52,-308.5],[52,-305.5],[67.5,-298],[67.5,-193],[50,-185.5],[-45,-186]],
    back:[[52,-433],[69.5,-427],[69,-412],[67.5,-312],[52,-305.5],[-52,-308.5],[-57,-303],[-57,-193],[-50,-186],[45,-185.5]]}}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage(phone?devices['iPhone 14 landscape']:{viewport:{width:960,height:540}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // The game picks WebGL 2 only where the browser offers no WebGPU.
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(`http://127.0.0.1:${port}/?play&quality=${phone?'low':'high'}&north=${mode}`)
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  await page.waitForTimeout(3000)
  if(phone)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:4})
  if(how==='bike'){
    // Start beside the bicycles on Zela instead of repeating the walk there.
    await page.evaluate(()=>{const f=__game.walk.feet;f.x=31.6;f.z=-435.9})
    await page.waitForTimeout(500)
    await page.keyboard.press('KeyE');await page.waitForTimeout(2500)
    if(await page.evaluate(()=>__game.walk.onFoot))throw Error('Could not get on the bicycle')
  }
  const result=await page.evaluate(async({route,bike})=>{
    const g=window.__game,w=g.walk,held=new Set(),frames=[],V=g.camera.position.clone()
    const key=(code,on)=>{if(held.has(code)===on)return;on?held.add(code):held.delete(code);window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code,bubbles:true}))}
    const inside=(x,y,z,pad)=>w.blocks.some(b=>{const dx=x-b.x,dz=z-b.z;return y<b.top&&Math.abs(dx*b.c-dz*b.s)<b.w-pad&&Math.abs(dx*b.s+dz*b.c)<b.d-pad})
    let at=0,last=performance.now(),best=Infinity,since=last,stuck=null,wall=0,lens=0,jump=0,y=w.feet.y,metres=0,p={...w.feet}
    const start=last
    await new Promise(done=>{window.__after=()=>{
      const now=performance.now(),f=w.feet;frames.push(now-last);last=now
      const step=Math.hypot(f.x-p.x,f.z-p.z);metres+=step
      jump=Math.max(jump,Math.abs(f.y-y)-step*.6);y=f.y;p={...f}
      if(inside(f.x,f.y+.2,f.z,.05)&&!bike)wall++
      const c=g.camera.position;if(inside(c.x,c.y,c.z,.02))lens++
      const t=route[at],dx=t[0]-f.x,dz=t[1]-f.z,d=Math.hypot(dx,dz)
      if(d<best-.3){best=d;since=now}
      if(d<(bike?4.5:2)){at++;best=Infinity;since=now}
      if(at===route.length||now-since>6000||now-start>110000){
        if(at<route.length)stuck={at:[+f.x.toFixed(1),+f.z.toFixed(1)],to:t,yaw:+w.character.rotation.y.toFixed(2),held:[...held],near:w.blocks.filter(b=>Math.hypot(b.x-f.x,b.z-f.z)<5).map(b=>[+b.x.toFixed(1),+b.z.toFixed(1),+b.w.toFixed(1),+b.d.toFixed(1)])};for(const k of [...held])key(k,false);window.__after=undefined;return done()}
      let e
      if(bike)e=Math.atan2(-dx,-dz)-w.character.rotation.y
      else{g.camera.getWorldDirection(V);e=Math.atan2(V.x,-V.z)-Math.atan2(dx,-dz)}
      e-=2*Math.PI*Math.round(e/2/Math.PI)
      if(bike){key('KeyW',Math.abs(e)<.5||now%600<250);key('KeyA',e>.06);key('KeyD',e<-.06)}
      else{key('KeyW',true);key('ShiftLeft',true);w.orbit(Math.max(-25,Math.min(25,-e*70)),0)}
    }})
    frames.sort((a,b)=>a-b)
    const q=v=>+frames[Math.floor((frames.length-1)*v)].toFixed(1)
    return {renderer:g.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',stage:`${at}/${route.length}`,stuck,seconds:Math.round((last-start)/1000),metres:Math.round(metres),insideWall:wall,cameraInWall:lens,
      largestStepBeyondSlope:+jump.toFixed(3),frames:frames.length,median:q(.5),p95:q(.95),worst:q(1),over50:frames.filter(f=>f>50).length,over100:frames.filter(f=>f>100).length}
  },{route:routes[how][way],bike:how==='bike'})
  if(result.stuck)await page.screenshot({path:`qa-output/stuck-${how}-${way}-${mode}.png`})
  console.log(how,way,mode,JSON.stringify(result),errors.length?errors:'')
}finally{await browser.close();server.kill()}
