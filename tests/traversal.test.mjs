import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTraversal,cathedral,radius,collisionLayout,groundSpeed,stairSpeed,RUN_DELAY}=await server.ssrLoadModule('/src/traversal.ts')
const {marketFloor}=await server.ssrLoadModule('/src/mercaderes/route.ts')
const {exits}=await server.ssrLoadModule('/src/barriers.ts')
const {linkFloor}=await server.ssrLoadModule('/src/crossStreets/layout.ts')
const {catalinaFloor}=await server.ssrLoadModule('/src/santaCatalina/layout.ts')
const {districtFloor}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {parkedBicycles}=await server.ssrLoadModule('/src/vehicles/parking.ts')
await server.close()
const player=start=>createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,start)
function near(a,b,tolerance=.001){assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)}
function go(p,x,z,fps=60){
  for(let i=0;i<30*fps;i++){
    const dx=x-p.feet.x,dz=z-p.feet.z,d=Math.hypot(dx,dz)
    if(d<.001)return
    // Approach waypoints slowly enough to brake before changing heading.
    const speed=Math.min(6.4,Math.sqrt(2*14*d),d*fps*.8)
    p.step(1/fps,dx/d*speed/6.4,dz/d*speed/6.4,true)
  }
  assert.fail('Blocked at '+JSON.stringify(p.feet)+' going to '+[x,z])
}
test('walk around the fountain, climb the central steps and return from the organ',()=>{
  for(const fps of [15,30,60,144]){
    const p=player()
    const path=[[0,13],[13.5,13],[13.5,-45],[6,-45],...[18,3,2,1.6,1,0,-12].map(z=>{
      const q=cathedral.world(0,z)
      return [q.x,q.z]
    })]
    const organ=cathedral.world(-37,-12)
    for(const [x,z] of path)go(p,x,z,fps)
    // Nave floor: .43 m above the Cathedral platform (ENV_42: 1.02 m).
    near(p.feet.y,1.45)
    go(p,organ.x,organ.z,fps)
    for(const [x,z] of path.reverse())go(p,x,z,fps)
    go(p,0,35,fps)
    near(p.feet.y,.055)
  }
})
test('all road barriers stop the capsule including during a sprint jump',()=>{
  for(const {axis,at,lo,hi,side} of exits){
    const along=axis==='x'?'z':'x',s=side?-side:axis==='x' && hi<-150?Math.sign(at-65):Math.sign(at)
    for(const distance of [lo+1,(lo+hi)/2,hi-1]){
      const p=player({[axis]:at-s*2,[along]:distance})
      for(let i=0;i<12;i++)p.step(.1,axis==='x'?s:0,axis==='z'?s:0,true,i===0)
      near(p.feet[axis],at-s*(.36+radius))
      for(let i=0;i<3;i++)p.step(.1,axis==='x'?-s:0,axis==='z'?-s:0,true)
      assert.ok(Math.abs(p.feet[axis]-at)>1)
    }
  }
})
test('normalized speed, gravity, no double jump and sliding against the chain',()=>{
  const p=player()
  p.step(.1,1,1)
  near(Math.hypot(p.feet.x,p.feet.z-35),.07)
  p.step(.1,0,0,false,true)
  p.step(.1,0,0,false,true)
  near(p.feet.y,.055+4.6*.2-6*.04)
  for(let i=0;i<10;i++)p.step(.1,0,0)
  near(p.feet.y,.055)
  go(p,0,11)
  // Include the initial sprint ramp before checking tangential travel.
  for(let i=0;i<13;i++)p.step(.1,1,-1,true)
  near(p.feet.z,9.83+radius)
  assert.ok(p.feet.x>4)
  go(p,0,15)
})
test('benches, pews and altar block movement and leave room to reverse',()=>{
  const p=player({x:9,z:36})
  for(let i=0;i<15;i++)p.step(.1,0,1)
  near(p.feet.z,39-.44-radius)
  go(p,9,36)
  for(const sign of [-1,1]){
    const q=player(cathedral.world(10,-12))
    for(let i=0;i<12;i++)q.step(.1,0,sign)
    near(cathedral.local(q.feet).z,-12+sign*(2.8-1.54-radius))
    const center=cathedral.world(10,-12)
    go(q,center.x,center.z)
  }
  const q=player(cathedral.world(27,-12))
  for(let i=0;i<20;i++)q.step(.1,1,0)
  near(cathedral.local(q.feet).x,30.3-radius)
})

test('parked bicycles block the player like other furniture, and can be walked round',()=>{
  // ART_20: the bicycle on the east row stands at X 40.7, Z 11, along the row.
  const bike=parkedBicycles.find(b=>b.id==='plaza-east')
  const p=player({x:39.3,z:bike.z})
  for(let i=0;i<15;i++)p.step(.1,1,0)
  near(p.feet.x,bike.x-.3-radius)
  go(p,39.3,bike.z+1.4)
  go(p,42.2,bike.z+1.4)
  go(p,42.2,bike.z)
})

test('each arcade allows a full covered walk and stops at its piers',async()=>{
  const {readFile}=await import('node:fs/promises')
  const {fronts}=JSON.parse(await readFile(new URL('../tasks/evidence/REF_01/plan.json',import.meta.url)))
  for(const name of ['Flores','Municipal','San Agustín']){
    const [[x,z],[u,v]]=fronts[name]
    const length=Math.hypot(u-x,v-z),sign=name==='Flores'?-1:1
    const nx=(z-v)*sign/length,nz=(u-x)*sign/length
    const point=(t,d)=>({x:x+t*(u-x)+nx*d,z:z+t*(v-z)+nz*d})
    const p=player(point(.03,-2))
    const end=point(.97,-2)
    go(p,end.x,end.z)
    near(p.feet.y,.101)
    const gate=point(.5,3)
    const start=point(.5,-2)
    go(p,start.x,start.z)
    go(p,gate.x,gate.z)
    const pier=point(7/15,3)
    go(p,pier.x,pier.z)
    for(let i=0;i<20;i++)p.step(.05,-nx,-nz,true)
    near((p.feet.x-x)*nx+(p.feet.z-z)*nz,.74+radius)
    go(p,pier.x,pier.z)
  }
})

test('both lateral Cathedral entrances allow returning through the gates',()=>{
  for(const x of [-38,38]){
    const p=player(cathedral.world(x,18))
    for(const z of [9,2,0,-4,0,2,9,18]){
      const dest=cathedral.world(x,z)
      go(p,dest.x,dest.z)
    }
  }
})

test('diagonal sprints into the four street corners leave a clear return',()=>{
  // The third is the rail of La Merced, now that Bolognesi is open (ENV_86). The fourth is the railing of La Compañía beside its rail (ENV_74).
  for(const [x,z] of [[-61.9,-74],[71.6,-72],[-56,64],[78,64]]){
    const sx=Math.sign(x),sz=Math.sign(z)
    const start={x:x-sx*4,z:z-sz*4}
    const p=player(start)
    for(let i=0;i<40;i++)p.step(.15,sx,sz,true)
    assert.ok(p.feet.x*sx<Math.abs(x) && p.feet.z*sz<Math.abs(z))
    go(p,start.x,start.z)
  }
})

test('Caminar accepts keyboard and touch, releases input and restores the guided tour',async t=>{
  const {chromium}=await import('../tools/chrome.mjs')
  const {preview}=await import('vite')
  const site=await preview({preview:{host:'127.0.0.1',port:0}})
  t.after(()=>site.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  for(const touch of [false,true]){
    const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    if(touch)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?tour&walkAudit')
    if(touch){
      await page.waitForSelector('.rotate-device[open]')
      assert.equal(await page.locator('canvas[data-backend]').count(),0)
      await page.keyboard.press('Escape')
      assert.ok(await page.locator('.rotate-device').isVisible())
      await page.setViewportSize({width:812,height:375})
    }
    await page.waitForSelector('canvas[data-backend]')
    const toggle=page.locator('.walk-toggle')
    const capture=async label=>{
      if(process.env.WALK_DIR)await page.screenshot({path:process.env.WALK_DIR+'/'+(touch?'touch':'desktop')+'-'+label+'.png'})
    }
    const feet=async()=>JSON.parse(await toggle.getAttribute('data-feet'))
    await capture('tour')
    await page.locator('select').selectOption({label:'Ingreso'})
    await page.locator('input').fill('35')
    await toggle.click()
    assert.equal(await page.locator('nav').isVisible(),false)
    assert.deepEqual(await feet(),[0,.055,35])
    // Wait for the canvas swap as well as the DOM overlay on WebGL 2.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
    await capture('walk')
    if(touch){
      await page.setViewportSize({width:390,height:844})
      await page.waitForSelector('.rotate-device[open]')
      const before=await feet()
      await page.keyboard.down('w')
      await page.waitForTimeout(300)
      await page.keyboard.up('w')
      assert.deepEqual(await feet(),before)
      await page.setViewportSize({width:812,height:375})
      await page.waitForSelector('.rotate-device',{state:'detached'})
      assert.deepEqual(await feet(),before)
    }
    await page.evaluate(()=>{
      window.actions=[]
      document.querySelector('canvas').addEventListener('plaza-action',e=>window.actions.push(e.detail))
    })
    const actions=()=>page.evaluate(()=>window.actions)
    const waitForMovement=()=>page.waitForFunction(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[2]<34.6)
    if(touch){
      const session=await page.context().newCDPSession(page)
      const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      const pad=await page.locator('.pad').boundingBox()
      const use=await page.locator('.explore').boundingBox()
      const thumb={x:pad.x+52,y:pad.y-18,id:1}
      const look={x:375,y:210,id:2}
      const tap={x:use.x+20,y:use.y+20,id:3}
      await send('touchStart',{...thumb,y:pad.y+20})
      await send('touchMove',thumb)
      await send('touchStart',thumb,look)
      await send('touchMove',thumb,{...look,x:180})
      await send('touchStart',thumb,{...look,x:180},tap)
      await waitForMovement()
      await page.waitForFunction(()=>Math.abs(JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[0])>.1)
      await send('touchEnd')
      assert.ok((await actions()).some(e=>e.action==='sprint' && e.pressed))
      await capture('explore')
      await page.locator('.pause').tap()
    }else{
      await page.keyboard.down('w')
      await waitForMovement()
      await page.keyboard.down('e')
      await page.keyboard.down('e')
      await page.keyboard.up('e')
      await page.keyboard.press('p')
    }
    assert.deepEqual((await actions()).filter(e=>e.action==='interact').map(e=>e.pressed),[true,false])
    assert.match(await page.locator('.walk-hud output').textContent(),/Plaza de Armas/)
    await page.locator('dialog[open]').waitFor()
    const paused=await feet()
    await capture('paused')
    await page.keyboard.press('e',{delay:100})
    assert.deepEqual(await feet(),paused)
    assert.equal((await actions()).filter(e=>e.action==='interact').length,2)
    await page.getByText('Continuar',{exact:true}).click()
    await page.keyboard.up('w')
    await page.waitForTimeout(130)
    assert.deepEqual(await feet(),paused)
    if(!touch){
      await page.mouse.click(630,325)
      await page.waitForFunction(()=>!!document.pointerLockElement)
      for(const button of ['left','right'])await page.mouse.click(610,310,{button})
      for(const key of ['r','h','f'])await page.keyboard.press(key)
      for(const action of ['reload','hint','flashlight','shoot','aim'])
        assert.deepEqual((await actions()).filter(e=>e.action===action).map(e=>e.pressed),[true,false])
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.pointerLockElement)
    }
    await page.keyboard.down('a')
    await page.setViewportSize({width:touch?844:1180,height:touch?390:700})
    await page.waitForFunction(()=>window.actions.some(e=>e.action==='left' && !e.pressed))
    await page.keyboard.up('a')
    if(touch)await capture('landscape')
    await toggle.click()
    await toggle.click()

    if(touch){
      const session=await page.context().newCDPSession(page)
      const r=await page.getByRole('button',{name:'Moverse'}).boundingBox()
      const thumb={x:r.x+r.width/2,y:r.y+10,id:1}
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[thumb]})
      await page.waitForFunction(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[2]<34.6)
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await page.getByRole('button',{name:'Saltar'}).tap()
    }else{
      await page.keyboard.down('w')
      await page.waitForFunction(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[2]<34.6)
      await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await page.keyboard.press('Space')
    }
    await page.waitForFunction(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[1]>.2)
    const z=(await feet())[2]
    await page.waitForFunction(()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)[1]===.055)
    near((await feet())[2],z)
    if(touch)await toggle.tap()
    else await page.keyboard.press('Escape')
    assert.equal(await page.locator('nav').isVisible(),true)
    assert.equal(await page.locator('input').inputValue(),'35')
    // Return to Caminar after inspecting the guided route. Reuse one
    // character and clear the prior heading, stride and camera orbit.
    await toggle.click()
    assert.deepEqual(await feet(),[0,.055,35])
    await toggle.click()
    assert.equal(await page.locator('input').inputValue(),'35')
    assert.deepEqual(errors,[])
    await page.close()
  }
})

test('no connected gap around the building and barrier perimeter',()=>{
  const {blocks,galleries}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
  // Flood the capsule configuration space at 10 cm, shrinking blockers to
  // allow for the worst-case distance between a point and its nearest sample.
  const n=10400,center=4700,row=6700,grid=new Uint8Array(n*(row+2100))
  for(const {x,z,c,s,w,d} of blocks){
   const sx=Math.abs(c)*w+Math.abs(s)*d+1,sz=Math.abs(c)*d+Math.abs(s)*w+1
   for(let i=Math.floor((x-sx)*10);i<=(x+sx)*10;i++)for(let j=Math.floor((z-sz)*10);j<=(z+sz)*10;j++){
    const a=i/10-x,b=j/10-z
    const u=Math.max(0,Math.abs(a*c-b*s)-w),v=Math.max(0,Math.abs(a*s+b*c)-d)
    if(u*u+v*v<(radius-.071)**2)grid[(j+row)*n+i+center]=1
   }
  }
  const root=(350+row)*n+center
  const q=[root]
  grid[root]=2

  for(let i=0;i<q.length;i++){
    const k=q[i]
    if(k%n<center-800||k%n>center+800||k<(row-1020)*n||k>(row+700)*n){
      // Outside the old perimeter admit only the flights and three new street strips.
      const point={x:(k%n-center)/10,z:(Math.floor(k/n)-row)/10}
      const {x,z}=point
      const street=z>=-127 && z<-102 && ((x>=-63.6 && x<=-50) || (x>=58 && x<=73.3))
      const passage=z>=-125 && z<=-116.5 && x>=-50 && x<=58
      assert.ok(marketFloor(x,z)!==undefined || linkFloor(x,z)!==undefined || catalinaFloor(x,z)!==undefined || (z<-127 && x>-2 && x<96 && z>-484 && districtFloor(x,z)!==undefined) || street || passage || galleries.some(edge=>{
        const {x,z}=edge.local(point),s=edge.stair
        return z>=s.end && z<=s.front && Math.abs(x-s.x+s.lane)<s.lane/2
      }),'reachable outside the plaza perimeter '+JSON.stringify(point))
    }
    // ENV_77 follows the way down to La Marina itself, floor by floor.
    if(k%n<center-3500||k<(row-5640)*n&&k%n<center-2300)continue
    for(const d of [1,-1,n,-n,n+1,n-1,-n+1,-n-1]){
      if(grid[k+d])continue
      grid[k+d]=2
      q.push(k+d)
    }
  }
  assert.ok(q.length>1500000,'unexpectedly small reachable area')
})

test('keyboard and analog travel agree through acceleration, sprint, reversal and braking',()=>{
  for(const input of [.25,.5,1]){
    const reference=[]
    for(const fps of [30,60,120,144]){
      const p=player()
      let index=0
      function move(dz,sprint,seconds){
        const start=p.feet.z
        const count=Math.round(seconds*fps)
        for(let i=0;i<count;i++){
          p.step(1/fps,0,dz,sprint)
          if((i+1)%(fps/6)===0){
            if(fps===30)reference.push(p.feet.z)
            else near(p.feet.z,reference[index++],1e-7)
          }
        }
        return p.feet.z-start
      }
      const walk=input*groundSpeed.walk,run=input*groundSpeed.sprint
      near(move(-input,false,1),-walk+walk**2/(2*14))
      near(move(-input,true,1),-run+(run-walk)**2/(2*18))
      near(move(input,true,1),run-1.5*run**2/32-run**2/(2*18))
      near(move(0,false,.5),run**2/(2*32))
      near(move(0,false,.5),0)
      move(input,true,1)
      near(move(input,false,1),walk+(run-walk)**2/(2*32))
    }
  }
})

test('braking finishes before reversing and focus reset cancels horizontal momentum only',()=>{
  for(const fps of [30,60]){
    const p=player()
    for(let i=0;i<fps;i++)p.step(1/fps,0,-1,true)
    const z=p.feet.z
    // Reverse for exactly the braking time, including a final partial frame.
    const brakeTime=groundSpeed.sprint/32
    for(let i=0;i<Math.floor(brakeTime*fps);i++)p.step(1/fps,0,1,true)
    if(brakeTime*fps%1)p.step(brakeTime-Math.floor(brakeTime*fps)/fps,0,1,true)
    const stopping=groundSpeed.sprint**2/(2*32)
    near(z-p.feet.z,stopping)
    p.step(1/fps,0,1,true,true)
    assert.ok(p.feet.z>z-stopping)
    p.stop()
    const at=p.feet.z
    for(let i=0;i<fps;i++)p.step(1/fps,0,0)
    near(at,p.feet.z,1e-8)
    near(p.feet.y,.055)
  }
})

test('a head-on sprint stores no momentum against the fountain chain',()=>{
  const p=player({x:0,z:11})
  for(let i=0;i<120;i++)p.step(1/60,0,-1,true)
  const z=p.feet.z
  near(z,9.83+radius)
  p.step(.1,0,1)
  near(p.feet.z-z,.07)
})

test('diagonal and straight sprints have the same cruise speed',()=>{
  for(const [x,z] of [[0,-1],[1,-1]]){
    const p=player()
    for(let i=0;i<30;i++)p.step(1/60,x,z,true)
    const start={...p.feet}
    for(let i=0;i<30;i++)p.step(1/60,x,z,true)
    near(Math.hypot(p.feet.x-start.x,p.feet.z-start.z),groundSpeed.sprint/2)
  }
})

test('full input walks for two seconds, then runs; Shift sprints faster',()=>{
  assert.deepEqual([groundSpeed.walk,groundSpeed.run,groundSpeed.sprint,RUN_DELAY],[2.2,6.4,8,2])
  const reference=[]
  for(const fps of [30,60,120,144]){
    const p=player(),track=[]
    for(let i=0;i<5*fps;i++){
      p.step(1/fps,0,-1)
      if((i+1)%(fps/6)===0)track.push([p.feet.z,p.pace])
    }
    // Walk for exactly RUN_DELAY seconds at every frame rate, then accelerate into the run.
    const t=RUN_DELAY,walk=groundSpeed.walk,run=groundSpeed.run
    const walked=walk*t-walk**2/(2*14)
    near(35-track[Math.round(t*6)-1][0],walked)
    assert.equal(track[Math.round(t*6)-1][1],'walk')
    assert.equal(track[Math.round(t*6)][1],'run')
    near(35-track.at(-1)[0],walked+run*3-(run-walk)**2/(2*18))
    if(fps===30)reference.push(...track.map(([z])=>z))
    else track.forEach(([z],i)=>near(z,reference[i],1e-7))
    // From rest, Shift sprints at 8 m/s. Releasing it after two seconds of
    // full input keeps the run instead of dropping back to a walk.
    const q=player()
    for(let i=0;i<fps*1.5;i++)q.step(1/fps,0,-1,true)
    assert.equal(q.pace,'sprint')
    const a=q.feet.z
    for(let i=0;i<fps/2;i++)q.step(1/fps,0,-1,true)
    near(a-q.feet.z,groundSpeed.sprint/2)
    const b=q.feet.z
    for(let i=0;i<fps;i++)q.step(1/fps,0,-1)
    assert.equal(q.pace,'run')
    near(b-q.feet.z,run+(groundSpeed.sprint-run)**2/(2*32))
  }
})

test('releasing, easing off, reversing, stopping or hitting a wall restarts the walk',()=>{
  const fps=60
  const hold=(p,seconds,x,z,sprint=false)=>{for(let i=0;i<Math.round(seconds*fps);i++)p.step(1/fps,x,z,sprint)}
  const resets={
    release:p=>{hold(p,.05,0,0)},
    partial:p=>{hold(p,.05,0,-.85)},
    reverse:p=>{hold(p,.05,0,1)},
    stop:p=>{p.stop()},
  }
  for(const [name,interrupt] of Object.entries(resets)){
    const p=player()
    hold(p,1.9,0,-1)
    assert.equal(p.pace,'walk',name)
    interrupt(p)
    assert.ok(p.held<=.05+1e-9,name+' '+p.held)
    hold(p,1.9,0,-1)
    assert.equal(p.pace,'walk',name+' timer restarted')
    hold(p,.2,0,-1)
    assert.equal(p.pace,'run',name)
  }
  // A partly pushed joystick never runs and moves at its share of the walk.
  const slow=player()
  hold(slow,6,0,-.85)
  assert.equal(slow.pace,'walk')
  const z=slow.feet.z
  hold(slow,1,0,-.85)
  near(z-slow.feet.z,.85*groundSpeed.walk)
  // Smooth steering and a 90° change keep the timer; a head-on wall resets it.
  const turn=player()
  for(let i=0;i<3*fps;i++){const a=i/fps*.8;turn.step(1/fps,-Math.sin(a),-Math.cos(a))}
  assert.equal(turn.pace,'run')
  // Perpendicular to the last heading: not a reversal.
  const last=(3*fps-1)/fps*.8
  hold(turn,.1,-Math.cos(last),Math.sin(last))
  assert.equal(turn.pace,'run','a 90° change keeps running')
  hold(turn,.05,Math.sin(last+Math.PI/2),Math.cos(last+Math.PI/2))
  assert.equal(turn.pace,'walk','pressing back restarts the walk')
  const wall=player({x:0,z:11})
  hold(wall,1.5,0,-1)
  assert.equal(wall.held,0,'no time accrues while pinned against the chain')
  hold(wall,1.5,0,-1)
  assert.equal(wall.pace,'walk')
  wall.step(1/60,1,0)
  near(wall.held,1/60,1e-9)
})
