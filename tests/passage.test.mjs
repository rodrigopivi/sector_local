import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {PerspectiveCamera,Raycaster,Vector3,MeshStandardMaterial,Texture} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTraversal,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
const {exits}=await server.ssrLoadModule('/src/barriers.ts')
const {lane,approaches,insideNave,passageName}=await server.ssrLoadModule('/src/passageLayout.ts')
const {followCamera}=await server.ssrLoadModule('/src/follow.ts')
const {streets}=await server.ssrLoadModule('/src/streets.ts')
const {portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
await server.close()
const player=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const route=[[-54,-66],[-55.6,-120.6],[63.6,-120.7],[61.4,-65.2]]
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const scene=streets(stone)
scene.updateMatrixWorld()
function clear(x,z,dx,dz,length){
  const ray=new Raycaster(new Vector3(x,1.65,z),new Vector3(dx,0,dz).normalize(),0,length)
  return !ray.intersectObject(scene,true).length
}

test('the two rear rails meet the returns and the paving rises smoothly at sprint speed',()=>{
  for(const {outer,inner} of approaches){
    const rail=exits.find(r=>r.axis==='z' && r.lo===Math.min(outer,inner) && r.hi===Math.max(outer,inner))
    assert.ok(rail && rail.at<lane.shops)
    const p=player((outer+inner)/2,-113)
    let highest=p.feet.y
    for(let frame=0;frame<80;frame++){
      const y=p.feet.y
      p.step(1/30,0,-1,true,false)
      highest=Math.max(highest,p.feet.y)
      assert.ok(Math.abs(y-p.feet.y)<.021)
    }
    assert.equal(highest,lane.level)
    assert.equal(p.feet.y,-.01)
    assert.ok(Math.abs(p.feet.z-rail.at-.68)<.001)
  }
})

test('both approaches and the entire lane have open sightlines and solid returns',()=>{
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i]
    for(const d of [-1,0,1]){
      const a=x+(i===2?0:d),b=z+(i===2?d:0)
      assert.ok(clear(a,b,u-x,v-z,Math.hypot(u-x,v-z)))
    }
  }
  for(let x=-49.5;x<58;x+=.35){
    assert.ok(!clear(x,-120.6,0,-1,6),'shop opening at '+x)
    assert.ok(!clear(x,-120.6,0,1,5),'block opening at '+x)
  }
  for(const x of [-54,62]){
    for(let z=-76;z>-116;z-=.5)for(const dir of [-1,1])
      assert.ok(!clear(x,z,dir,0,9),'missing side wall '+[x,z,dir])
  }
})

for(const [pace,amount,hz] of [['walk',.85,30],['run',1,60],['sprint',1,30],['sprint',1,120]]){
  for(const reverse of [false,true])test(pace+' at '+hz+' Hz '+(reverse?'from San Francisco':'from Santa Catalina'),()=>{
    const points=reverse?[...route].reverse():route
    const p=player(...points[0]),camera=new PerspectiveCamera(),rig=followCamera(camera,p.blocks)
    const dt=1/hz
    for(const [x,z] of points.slice(1)){
      const a=x-p.feet.x,b=z-p.feet.z,length=Math.hypot(a,b)
      rig.center(Math.atan2(-a,-b))
      for(let i=0;i<hz*90;i++){
        const old=p.feet.y
        p.step(dt,amount*a/length,amount*b/length,pace==='sprint',pace==='sprint' && i===hz)
        rig.follow(p.feet,dt,hz===30)
        if(pace!=='sprint')assert.ok(Math.abs(p.feet.y-old)<.05 && !p.airborne)
        if(i%hz===0){
          const dx=camera.position.x-p.feet.x,dz=camera.position.z-p.feet.z
          assert.ok(clear(p.feet.x,p.feet.z,dx,dz,Math.hypot(dx,dz)),'camera crossed a wall')
        }
        if(Math.hypot(x-p.feet.x,z-p.feet.z)<.14)break
      }
      assert.equal(p.pace,pace)
      assert.ok(Math.hypot(x-p.feet.x,z-p.feet.z)<.14,'blocked at '+JSON.stringify(p.feet))
      p.stop()
    }
  })
}

test('rear gate is closed and the lane never inherits nave labels or floor height',()=>{
  const p=player(lane.gate,-121)
  for(let x=-49;x<=57;x++){
    const pos=player(x,-121).feet,local=cathedral.local(pos)
    assert.equal(pos.y,lane.level)
    assert.equal(insideNave(local.x,local.z),false)
    assert.equal(passageName(x,-121),'Pasaje de la Catedral')
  }
  assert.equal(insideNave(0,-12),true)
  assert.equal(passageName(-54,-92),'Calle Santa Catalina')
  assert.equal(passageName(62,-92),'Calle San Francisco')
  for(let i=0;i<90;i++)p.step(1/60,0,1,true,i===10)
  assert.ok(Math.abs(p.feet.z-(lane.rear-.32))<.001)
  assert.equal(p.feet.y,lane.level)
})
