import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Box3,MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {district:layout,precinct,districtFloor,atriumEdge}=await load('sanFrancisco/contracts')
const {buildChurch}=await load('sanFrancisco/church')
const {clearance}=await load('follow')
await server.close()
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const {group,solids,height}=buildChurch({layout,stone})
const {portal:p,fence:f,tower:t}=layout.church
// ENV_42: the fence stands at the top of the seven-course Zela flight.
const fz=atriumEdge
const pavement=districtFloor(p.x,fz-.1)
const blocks=solids.map(b=>({...b,w:b.width/2,d:b.depth/2,c:Math.cos(b.yaw),s:Math.sin(b.yaw)}))
const blocked=(x,z,r=.32)=>blocks.some(b=>Math.hypot(Math.max(0,Math.abs(b.x-x)-b.w),Math.max(0,Math.abs(b.z-z)-b.d))<r)
const ray=(x,y,z,dx,dy,dz)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz)).intersectObject(group)[0]
group.updateMatrixWorld()

test('tower crown, opening, bell and single west shaft',()=>{
  assert.equal(stone.vertexColors,false)
  assert.equal(group.children.length,3)
  assert.ok(Math.abs(new Box3().setFromObject(group).max.y-pavement-t.height)<.001)
  assert.ok(t.x<p.x)
  assert.equal(ray(t.x+1.14,pavement+16,fz,0,0,-1),undefined)
  assert.ok(ray(t.x,pavement+16,fz,0,0,-1).point.z>t.z)
  assert.equal(ray(p.x,pavement+17,fz,0,0,-1),undefined)
  assert.ok(ray(t.x,pavement+t.height-.5,fz,0,0,-1))
})

test('four rises and the east ramp agree with downward mesh intersections',()=>{
  for(const offset of [-6,0,4,5.7,6.9]){
    let previous=pavement,rises=0
    for(let i=0;i<159;i++){
      const x=p.x+offset,z=p.z+9.117-i*.05,h=height(x,z)
      assert.ok(!blocked(x,z))
      assert.ok(h>=previous-1e-8 && h-previous<=(offset>5?.00401:.12001))
      if(h-previous>.1)rises++
      if(h>pavement)assert.ok(Math.abs(ray(x,pavement+2,z,0,-1,0).point.y-h)<.0001)
      previous=h
    }
    assert.equal(rises,offset>5?0:4)
    assert.equal(previous,pavement+.48)
  }
})

test('both closed leaves stop the camera boom and player',()=>{
  for(const u of [-1.3,-.4,.4,1.3]){
    const x=p.x+u
    const distance=clearance({x,y:pavement+2,z:p.z+2},0,-1,3.5,1.2,blocks)
    assert.ok(distance>1 && distance<2)
    assert.ok(blocked(x,p.z+.2))
    const door=ray(x,pavement+2,p.z+2,0,0,-1)
    assert.ok(door.point.z<p.z && door.point.z>p.z-.42)
    assert.ok(door.distance>distance)
  }
  assert.ok(blocked(precinct.east-.1,fz-3))
  assert.ok(blocked(precinct.divide-.1,p.z-7))
})

test('one clear gate, level turn to the park and bounded floor ownership',()=>{
  for(let i=-12;i<=12;i++)assert.equal(blocked(f.x+i,fz,.1),Math.abs(i)>=f.width/2)
  for(let i=0;i<30;i++)assert.ok(!blocked(f.x,fz-i*.05))
  for(let x=f.x;x>precinct.divide;x-=.1){
    assert.ok(!blocked(x,fz-1.5))
    assert.equal(height(x,fz-1.5),districtFloor(x,fz-1.5))
  }
  assert.equal(height(precinct.divide-.01,fz-1),undefined)
  assert.equal(height(p.x,fz+.1),undefined)
  assert.equal(height(p.x,p.z-.1),undefined)
})
