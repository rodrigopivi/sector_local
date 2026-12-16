import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'vite'
import {PerspectiveCamera,MeshStandardMaterial,Texture,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTraversal,collisionLayout,stairSpeed,groundSpeed,RUN_DELAY}=await server.ssrLoadModule('/src/traversal.ts')
const {followCamera}=await server.ssrLoadModule('/src/follow.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {portales}=await server.ssrLoadModule('/src/portales.ts')
await server.close()
const floor=6.8
const counts={Flores:15,Municipal:15,'San Agustín':15}
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
for(const [i,name] of Object.keys(counts).entries()){
  test(name+' tread surfaces and headroom agree with both runs',()=>{
    const edge=collisionLayout(counts,floor).galleries[i],s=edge.stair
    const root=portales(name,edge.length,15,floor,stone)
    root.updateMatrixWorld()
    const down=new Vector3(0,-1,0)
    for(const upper of [false,true])for(let k=0;k<s.steps;k++){
      const sign=upper?1:-1
      const z=(upper?s.back:s.front)+sign*(k+.5)*s.going
      const y=.08+(upper?floor:0)+s.rise*s.tread(z,upper)
      const hits=new Raycaster(new Vector3(s.x+sign*s.lane,y+2.9,z),down,0,3).intersectObject(root,true)
      assert.ok(hits.length && Math.abs(hits[0].point.y-y)<.002,'tread '+k+' at '+y+' hit '+hits[0]?.point.y)
    }
  })
  for(const [count,hz] of [[15,60],[14,30],[17,30]])test(name+' round trip, '+count+' bays at '+hz+' Hz',()=>{
    const bays={...counts,[name]:count}
    const edge=collisionLayout(bays,floor).galleries[i],s=edge.stair
    const a=s.x-s.lane,b=s.x+s.lane,landing=(s.back+s.end)/2
    const p=createTraversal(bays,floor,edge.world(a,-2.6))
    assert.deepEqual(structuredClone(p.blocks),p.blocks)
    const camera=new PerspectiveCamera(),rig=followCamera(camera,p.blocks)
    const near=(v,w)=>assert.ok(Math.abs(v-w)<.033,JSON.stringify({v,w,local:edge.local(p.feet)}))
    function go(x,z,target,checkSprint=false){
      let samples=0
      const dest=edge.world(x,z)
      rig.center(Math.atan2(p.feet.x-dest.x,p.feet.z-dest.z))
      for(let frame=0;frame<70*hz;frame++){
        const dx=dest.x-p.feet.x,dz=dest.z-p.feet.z,d=Math.hypot(dx,dz)
        if(d<.015)break
        const top=groundSpeed.sprint
        const speed=Math.min(!checkSprint && hz===60?1.9:top,Math.sqrt(24*d),d*hz*.8)
        const oldX=p.feet.x,oldZ=p.feet.z
        p.step(1/hz,dx/d*speed/top,dz/d*speed/top,true)
        if(checkSprint && speed===top){
          const depth=edge.local(p.feet).z
          if(depth>s.back+1 && depth<s.front-1){
            near(Math.hypot(p.feet.x-oldX,p.feet.z-oldZ)*hz,stairSpeed.sprint)
            samples++
          }
        }
        rig.follow(p.feet,1/hz,false)
        assert.ok(!p.airborne,'unexpected drop')
        const eye=edge.local(camera.position)
        for(const upper of [false,true]){
          const axis=upper?b:a
          if(Math.abs(eye.x-axis)<s.lane/2 && eye.z>=s.back && eye.z<=s.front){
            const surface=.08+(upper?floor:0)+s.rise*s.tread(eye.z,upper)
            assert.ok(camera.position.y>surface+.08,'buried camera '+[camera.position.y,surface,eye.z])
          }
        }
      }
      if(checkSprint)assert.ok(samples>hz, "missing rooftop sprint samples")
      p.stop()
      near(edge.local(p.feet).x,x)
      near(edge.local(p.feet).z,z)
      near(p.feet.y,target)
    }
    const upper=floor+.08,roof=floor*2+.01
    go(a,landing,upper)
    go(s.x,landing,upper)
    go(s.x,-2.6,upper)
    // A bench on each side of a normal bay, no seat in the gallery door.
    go(count%2?0:-edge.length/(2*count),-2.6,upper)
    for(const dir of [-1,1]){
      for(let k=0;k<hz;k++)p.step(1/hz,dir*Math.sin(edge.yaw),dir*Math.cos(edge.yaw),true)
      near(edge.local(p.feet).z,dir>0?-1.66:-3.31)
      go(count%2?0:-edge.length/(2*count),-2.6,upper)
    }
    go(s.x,-2.6,upper)
    // Try to jump through the balcony railing before walking the gallery.
    for(let k=0;k<hz*2;k++)p.step(1/hz,Math.sin(edge.yaw),Math.cos(edge.yaw),true,k===6)
    assert.ok(edge.local(p.feet).z<-.6)
    near(p.feet.y,upper)
    go(s.x,-2.6,upper)
    for(const sign of [-1,1])go(sign*(edge.length/2-1),-2.6,upper)
    go(s.x,-2.6,upper)
    go(s.x,landing,upper)
    go(b,landing,upper)
    go(b,-2.6,roof,true)
    // Reach the rear parapet alongside the opening and try to cut through
    // the side guard. Stay on the roof until approaching from the top.
    go(s.x,-2.6,roof)
    go(s.x,s.middle,2*floor+.08)
    for(let k=0;k<hz;k++)p.step(1/hz,Math.cos(edge.yaw),-Math.sin(edge.yaw),true)
    assert.ok(edge.local(p.feet).x<b-s.lane/2)
    near(p.feet.y,2*floor+.08)
    go(s.x,-19.45,2*floor+.08)
    go(s.x,-2.6,roof)
    for(const sign of [-1,1])go(sign*(edge.length/2-1),-2.6,roof)
    go(b,-2.6,roof)
    for(let k=0;k<hz*2;k++)p.step(1/hz,Math.sin(edge.yaw),Math.cos(edge.yaw),true,k===6)
    assert.ok(edge.local(p.feet).z<-.6)
    near(p.feet.y,roof)
    go(b,landing,upper,true)
    go(a,landing,upper)
    go(a,-2.6,.101)
  })
}

// Three paces: a partly pushed stick keeps walking, full input runs after
// RUN_DELAY seconds and Shift sprints. Each window starts once the pace is
// steady and ends before the flight does. Descents start 6.8 m up the flight,
// where the trailing camera is already above the incline.
const PACES={
  walk:{input:.85,sprint:false,from:1,until:[4,4]},
  run:{input:1,sprint:false,from:RUN_DELAY+.5,until:[5,3.6]},
  sprint:{input:1,sprint:true,from:1,until:[2.6,2]},
}
for(const [mode,pace] of Object.entries(PACES))for(const hz of [30,60])for(const dir of [1,-1])test('continuous stair '+mode+' and alternating sole contacts '+hz+' Hz, direction '+dir,()=>{
  const edge=collisionLayout(counts,floor).galleries[1],s=edge.stair
  const run=mode!=='walk',speed=stairSpeed[mode]*pace.input
  const S=pace.from,T=pace.until[dir===1?0:1],rate=speed*s.rise/s.going
  const player=createTraversal(counts,floor,edge.world(s.x-s.lane,s.front-(dir===1?1:6.8)))
  const actor=protagonist(),shoes=[]
  actor.root.traverse(mesh=>{
    if(mesh.isSkinnedMesh)shoes.push(mesh.skeleton.bones[2].children.find(b=>b.isBone))
  })
  const hips=actor.root.children.find(part=>part.isBone)
  const camera=new PerspectiveCamera(),rig=followCamera(camera,player.blocks)
  const yaw=edge.yaw+(dir===1?0:Math.PI)
  rig.center(yaw)
  const contacts=[0,0],dt=1/hz
  let previous,last=-1,switches=0
  for(let i=0;i<hz*(T+1.5);i++){
    const old={...player.feet}
    const input=i<hz*T?pace.input:0
    player.step(dt,-Math.sin(yaw)*input,-Math.cos(yaw)*input,pace.sprint)
    const {x,y,z}=player.feet
    const speed=Math.hypot(x-old.x,z-old.z)*hz
    actor.root.position.set(x,y,z)
    actor.pose(dt,speed,player.airborne,false,yaw)
    actor.root.updateMatrixWorld(true)
    rig.follow(player.feet,dt,false)
    const current=[y,hips.getWorldPosition(new Vector3()).y,camera.position.y]
    if(i>hz*S && i<hz*T){
      assert.equal(player.pace,mode)
      for(const [j,v] of current.entries())assert.ok(Math.abs((v-previous[j])*hz-rate*dir)<.003,[j,i,(v-previous[j])*hz].join(","))
      let planted=false
      for(const [j,shoe] of shoes.entries()){
        const sole=shoe.localToWorld(new Vector3(0,-.099,-.043))
        const local=edge.local(sole)
        const ground=.08+s.rise*s.tread(local.z,false)
        assert.ok(sole.y>=ground-.01,'sole below tread '+(sole.y-ground))
        if(Math.abs(sole.y-ground)<.001){
          contacts[j]++
          planted=planted===false?j:-2
        }
      }
      assert.ok(planted!==false)
      // Count support handoffs between single-support frames.
      if(planted>=0 && planted!==last){if(last>=0)switches++;last=planted}
    }
    if(i>hz*(T+1.1))assert.deepEqual(current,previous)
    previous=current
  }
  // Both feet carry weight for a good share of the window.
  for(const n of contacts)assert.ok(n>hz*(T-S)*.25,contacts.join())
  // One tread per step walking, two per stride running and sprinting.
  const expected=(run?speed/2:speed)/s.going*(T-S)
  assert.ok(Math.abs(switches-expected)<=1.5,switches+' steps vs '+expected)
})

for(const hz of [30,60,120,144])test('all three paces on every lower portal flight at '+hz+' Hz',()=>{
  const dt=1/hz
  assert.deepEqual(stairSpeed,{walk:.9,run:2.2,sprint:2.75})
  for(const [i,name] of Object.keys(counts).entries())for(const [mode,pace] of Object.entries(PACES)){
    const edge=collisionLayout(counts,floor).galleries[i],s=edge.stair
    const fastest=stairSpeed[mode==='walk'?'walk':mode]*pace.input,rate=fastest*s.rise/s.going
    const origin=edge.world(0,0),inward=edge.world(0,-1)
    const into={x:inward.x-origin.x,z:inward.z-origin.z}
    const p=createTraversal(counts,floor,edge.world(s.x-s.lane,-2.6))
    const steady=[],flat=[],seen=new Set()
    // Climb the lower flight, then turn and come back down it.
    for(const dir of [1,-1]){
      let since=0,last
      for(let k=0;k<hz*20;k++){
        const old={...p.feet}
        p.step(dt,into.x*dir*pace.input,into.z*dir*pace.input,pace.sprint)
        assert.ok(!p.airborne,name+' left the ground')
        const q=edge.local(p.feet),v=Math.hypot(p.feet.x-old.x,p.feet.z-old.z)*hz
        assert.ok(Math.abs(p.feet.y-old.y)<=rate*dt+.002,name+' height step '+(p.feet.y-old.y))
        since=p.pace===last?since+dt:0
        last=p.pace
        seen.add(p.pace)
        if(q.z<s.front-1 && q.z>s.back+1 && since>.5)steady.push([p.pace,v])
        if(q.z>s.front+1.2)flat.push(v)
        if(dir>0 && q.z<s.back-.6 || dir<0 && q.z>-3)break
      }
      p.stop()
      if(dir>0)assert.ok(Math.abs(p.feet.y-(floor+.08))<.01,name+' reached the gallery floor '+p.feet.y)
    }
    assert.ok(Math.abs(p.feet.y-.101)<.01,name+' back on the arcade '+p.feet.y)
    assert.ok(steady.length>hz,name+' '+mode)
    for(const [current,v] of steady)assert.ok(Math.abs(v-stairSpeed[current]*pace.input)<.01,name+' '+mode+' '+current+' flight speed '+v)
    // A full-input climb walks first and runs once the timer expires.
    assert.deepEqual([...seen].sort(),{walk:['walk'],run:['run','walk'],sprint:['sprint']}[mode],name+' '+mode)
    assert.ok(Math.max(...flat)<=groundSpeed[mode]*pace.input+.05,name+' flat '+Math.max(...flat))
  }
})
