import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createGait}=await server.ssrLoadModule('/src/gait.ts')
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()

for(const fps of [30,60])test('flat-ground shoe contact and speed transitions at '+fps+' Hz',()=>{
  const actor=protagonist(),feet=[]
  actor.root.traverse(o=>{
    if(o.isSkinnedMesh)feet.push(o.skeleton.bones[2].children.find(b=>b.isBone))
  })
  assert.equal(feet.length,2)
  for(const speed of [.8,1.9,3.6,6.4,'ramp']){
    actor.reset()
    let distance=0,contacts=0,total=0
    const last=[]
    for(let i=0;i<fps*5;i++){
      const v=speed==='ramp'?1.9+2.25*(1-Math.cos(2*Math.PI*i/fps)):speed
      distance+=v/fps
      actor.root.position.z=-distance
      actor.pose(1/fps,v,false,false)
      actor.root.updateMatrixWorld(true)
      for(const [k,foot] of feet.entries()){
        const sole=foot.localToWorld(new Vector3(0,-.099,0))
        assert.ok(sole.y>=-1e-6)
        const previous=last[k]
        if(i>=fps && previous && sole.y<.002 && previous.y<.002){
          const slip=sole.distanceTo(previous)
          assert.ok(slip<.012,'excessive sole travel '+slip+' at '+speed)
          total+=slip
          contacts++
        }
        last[k]=sole
      }
    }
    assert.ok(contacts>fps && total/contacts<.001,'insufficient stable contacts at '+speed)
  }
})

test('walk, jog and sprint increase lift and elbow flex without changing phase on reset',()=>{
  const gait=createGait()
  let lift=0,flex=0
  for(const v of [1.9,3.6,6.4]){
    let peak=0,elbow=0
    for(let i=0;i<120;i++){
      const b=gait.update(1/60,v,false,false)
      assert.ok(b.height>.76 && b.height<=.96)
      if(i>30){
        peak=Math.max(peak,b.feet[0].lift)
        elbow=Math.max(elbow,b.feet[0].elbow)
      }
    }
    assert.ok(peak>lift+.05 && elbow>=flex)
    lift=peak
    flex=elbow
  }
  gait.reset()
  assert.deepEqual(gait.update(0,0,false,false),createGait().update(0,0,false,false))
})

test('a blocked sprint settles both feet even with input held',()=>{
  for(const fps of [30,60]){
    const player=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,{x:0,z:13})
    const gait=createGait()
    for(let i=0;i<fps*2;i++){
      const z=player.feet.z
      player.step(1/fps,0,-1,true)
      gait.update(1/fps,(z-player.feet.z)*fps,false,true)
    }
    assert.ok(Math.abs(player.feet.z-10.15)<1e-6)
    assert.equal(gait.active,false)
    const idle=gait.update(1/fps,0,false,true)
    for(const foot of idle.feet)assert.ok(Math.abs(foot.lift)<1e-9)
  }
})

test('a standing jump returns both shoes to ground without an extra recovery step',()=>{
  for(const fps of [30,60]){
    const gait=createGait()
    for(let i=0;i<fps/2;i++)gait.update(1/fps,0,true,false)
    const landed=gait.update(1/fps,0,false,false)
    for(const foot of landed.feet){
      assert.equal(foot.lift,0)
      assert.equal(foot.z,foot.side*.063)
    }
  }
})

for(const fps of [30,60,120])test('walking has one smooth weight transfer per step at '+fps+' Hz',()=>{
  for(const speed of [.8,1.5,1.8,1.9])for(const reduced of [false,true]){
    const gait=createGait()
    const heights=[]
    for(let i=0;i<fps*4;i++){
      const body=gait.update(1/fps,speed,false,reduced)
      if(i>=fps*2)heights.push(body.height)
    }
    const span=Math.max(...heights)-Math.min(...heights)
    if(reduced)assert.ok(span<1e-6)
    else assert.ok(span>.008 && span<.020)
    // A reach clamp at heel strike can cause a second dip even if the
    // total excursion looks small. Bound both velocity and acceleration.
    for(let i=2;i<heights.length;i++){
      const dy=heights[i]-heights[i-1]
      const previous=heights[i-1]-heights[i-2]
      assert.ok(Math.abs(dy)*fps<.16)
      assert.ok(Math.abs(dy-previous)*fps*fps<2.5)
    }
  }
})
