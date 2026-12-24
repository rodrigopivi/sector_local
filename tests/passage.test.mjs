import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {PerspectiveCamera,Raycaster,Vector3,MeshStandardMaterial,Texture} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTraversal,cathedral}=await server.ssrLoadModule('/src/traversal.ts')
const {exits}=await server.ssrLoadModule('/src/barriers.ts')
const {passageOffset,westGrade,passageDrop}=await server.ssrLoadModule('/src/elevations.ts')
const {lane,cornerHeight,gates,wing,corners,sidewalks,tables,terraceBlocks,approaches,insideNave,passageName,cornerWraps}=await server.ssrLoadModule('/src/passageLayout.ts')
const {followCamera}=await server.ssrLoadModule('/src/follow.ts')
const {streets}=await server.ssrLoadModule('/src/streets.ts')
const {portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
const {passageDining,sidewalkPaving}=await server.ssrLoadModule('/src/passageDining.ts')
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

test('both streets open and the paving rises smoothly at sprint speed',()=>{
  for(const {outer,inner} of approaches){
    const rail=exits.find(r=>r.axis==='z' && r.at===-127 && r.lo===Math.min(outer,inner) && r.hi===Math.max(outer,inner))
    assert.equal(Boolean(rail),false)
    const p=player((outer+inner)/2,-113)
    let highest=p.feet.y,mouth=-Infinity
    for(let frame=0;frame<80;frame++){
      const y=p.feet.y
      p.step(1/30,0,-1,true,false)
      highest=Math.max(highest,p.feet.y)
      if(p.feet.z>-127)mouth=Math.max(mouth,p.feet.y)
      assert.ok(Math.abs(y-p.feet.y)<.021)
    }
    // Both streets keep their cobbles through the mouth (ENV_41, ENV_89) and follow only their grade.
    if(outer<0)assert.equal(highest,player((outer+inner)/2,-113).feet.y)
    else{assert.equal(mouth,-.01);assert.equal(highest,p.feet.y)}
    assert.ok(Math.abs(p.feet.y-(-.01+.003*(-127-p.feet.z)-(outer<0?passageDrop:0)))<1e-6)
    assert.ok(p.feet.z< -130)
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
  for(const x of [-56,65]){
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
        if(pace!=='sprint')assert.ok(Math.abs(p.feet.y-old)<(p.feet.x>-29&&p.feet.x< -20?.101:.05) && !p.airborne)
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
    assert.equal(pos.y,lane.level+passageOffset(x,-121))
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

test('both sidewalks on both streets match visual heights and ramp into each crossing',()=>{
  const g=sidewalkPaving(),v=g.getAttribute('position')
  assert.equal(sidewalks.length,4)
  for(let i=0;i<v.count;i++){
    const actual=player(v.getX(i),v.getZ(i)).feet.y
    // The inside ends of the corner returns tuck below the existing higher slabs.
    const buried=corners.some(c=>v.getX(i)===c.join)
    // San Agustín's own paving starts on the line where the west corner ends.
    if(v.getX(i)===cornerWraps[0].exit)continue
    if(buried)assert.ok(actual>=v.getY(i)-.001)
    else assert.ok(Math.abs(actual-v.getY(i))<.001,'paving mismatch at '+i)
  }
  for(const {edge,wall,end} of sidewalks){
    const x=edge+Math.sign(wall-edge)*.895
    for(const dir of [-1,1]){
      const p=player(x,dir<0?end+1:lane.rear-1)
      for(let i=0;i<300;i++){
        const prev=p.feet.y
        p.step(1/30,0,dir,true)
        // The sidewalks by the Cathedral end at a kerb (ENV_89).
        assert.ok(Math.abs(prev-p.feet.y)<(Math.abs(p.feet.z-end)<.6?.1:.023),JSON.stringify([x,prev,p.feet]))
        assert.ok(Math.abs(p.feet.x-x)<.001)
        if(p.feet.z<end-2 && p.feet.z>lane.rear+2)assert.ok(Math.abs(p.feet.y-.085-westGrade(x,p.feet.z))<1e-6)
        if(dir>0?p.feet.z>end+.5:p.feet.z<lane.rear-.5)break
      }
      assert.ok(dir>0?p.feet.z>end+.5:p.feet.z<lane.rear-.5)
    }
  }
})

test('a 2.4 m clear route and the shop door axes remain accessible',()=>{
  for(const z of [-121.9,-120.7,-119.5]){
    const p=player(-54,z)
    for(let i=0;i<900;i++)p.step(1/60,1,0,true)
    assert.ok(p.feet.x>61)
    assert.equal(p.feet.z,z)
  }
  for(const [a,b] of [[-50,-34],[-34,-15],[-15,2],[2,19],[19,35],[35,48],[48,58]]){
    const n=Math.round((b-a)/3.65)
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*(b-a)/n
      const p=player(x,-120.7)
      for(let frame=0;frame<60;frame++)p.step(1/60,0,-1,true)
      assert.ok(p.feet.z< -124.4,'door at '+x)
      assert.equal(p.feet.x,x)
    }
  }
})

test('tables and planters block sprint jumps, and orbiting stays below nearby canvas',()=>{
  const dining=passageDining()
  dining.updateMatrixWorld()
  assert.equal(dining.getObjectByName('Terrazas').count,tables.length)
  assert.equal(dining.getObjectByName('Sombrillas').count,tables.filter(t=>t.shade).length)
  for(const spot of terraceBlocks){
    const dir=Math.sign(spot.z+120.7)
    const p=player(spot.x,-120.7)
    for(let i=0;i<35;i++)p.step(1/60,0,dir,true,i===5)
    assert.ok(Math.abs(p.feet.z-spot.z)>=spot.depth/2+.31)
    assert.ok(Math.abs(p.feet.z-spot.z)<spot.depth/2+.36)
    if(!spot.shade)continue
    const camera=new PerspectiveCamera(),rig=followCamera(camera,p.blocks)
    rig.center(dir>0?0:Math.PI)
    rig.orbit(0,140)
    rig.follow(p.feet,1/60,true)
    assert.ok(camera.position.y<=2.141)
    assert.ok(Math.abs(camera.position.z-spot.z)>spot.depth/2)
  }
})

test('both widened streets reach the walls and the two pairs of iron leaves stay open',()=>{
  const dining=passageDining()
  dining.updateMatrixWorld()
  const leaves=dining.getObjectByName('Rejas abiertas')
  assert.equal(leaves.count,8)
  for(const [i,a] of approaches.entries()){
    assert.ok(Math.abs(Math.abs(a.inner-a.x)-[7,8][i]*1.7)<1e-6)
    assert.ok(Math.abs(Math.abs(a.inner-a.outer)-[8,9][i]*1.7)<1e-6)
    for(const walk of sidewalks.slice(i*2,i*2+2))
      assert.ok(Math.abs(walk.wall-walk.edge)>=2.09)
    const middle=(a.inner+a.outer)/2
    for(const direction of [-1,1]){
      assert.ok(clear(middle,-106,direction,0,6.2))
      assert.ok(!clear(middle,-106,direction,0,8))
    }
    const ray=new Raycaster(new Vector3(middle,1.6,-120.75),new Vector3(-Math.sign(middle),0,0),0,14)
    assert.equal(ray.intersectObject(dining,true).length,0)
  }
  assert.equal(dining.getObjectByName('Paños fijos').count,4)
  for(const g of gates){
    const side=Math.sign(g.hinge.x)
    assert.ok((g.x-g.hinge.x)*side<0 && (g.fold.x-g.hinge.x)*side<0)
    assert.ok(Math.abs(g.width*2+wing-(lane.rear-lane.shops)/2)<1e-6)
    // Shoot through the middle rail along the normal and approach from the lane.
    const s=Math.sin(g.angle),c=Math.cos(g.angle),sign=Math.sign((lane.rear+lane.shops)/2-g.z)*Math.sign(c)
    const x=g.x+sign*s,z=g.z+sign*c
    const ray=new Raycaster(new Vector3(x,lane.level+westGrade(x,z)+1.06,z),new Vector3(-sign*s,0,-sign*c),0,1.1)
    assert.ok(ray.intersectObject(leaves).length)
    const p=player(x,z)
    for(let i=0;i<35;i++)p.step(1/60,-sign*s,-sign*c,true,i===0)
    assert.ok(Math.abs(Math.hypot(p.feet.x-g.x,p.feet.z-g.z)-.3875)<.002)
  }
})

test('both side arches stop a sprint jump from either face and both corners meet the forecourt',()=>{
  for(const side of [-1,1]){
    for(const dir of [-1,1])for(const z of [4.3,7.65,11]){
      const mid=cathedral.length/2-.6
      const start=cathedral.world(side*(mid-dir*3),z)
      const target=cathedral.world(side*mid,z)
      const p=player(start.x,start.z)
      for(let i=0;i<50;i++)p.step(1/60,(target.x-start.x)/3,(target.z-start.z)/3,true,i===8)
      assert.ok(Math.abs((mid-side*cathedral.local(p.feet).x)*dir-.395)<.002)
    }
    const {inner,join,end}=corners.find(c=>Math.sign(c.inner)===side)
    const p=player(inner+side,-54.12)
    for(let i=0;i<150 && (p.feet.x-join)*side>0;i++){
      p.step(1/60,-side,0,true)
      assert.ok(p.feet.y>=cornerHeight(end,p.feet.z)-.001 && p.feet.y>.05 && p.feet.y<=.83,JSON.stringify(p.feet))
    }
    assert.ok((p.feet.x-join)*side<=0,JSON.stringify(p.feet))
  }
})
