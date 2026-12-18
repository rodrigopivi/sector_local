import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
const {buildPark,parkCircuit,SEAT}=await server.ssrLoadModule('/src/sanFrancisco/park.ts')
const {district,districtFloor,gardenLevel,churchLevel,precinct,walls}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
await server.close()
let trees
const {group,solids,seats,lights}=buildPark({layout:district,plantTrees:(_,t)=>trees=t})
test('circuit and Zela entry clear the stroller both ways; the atrium is reached by steps only',()=>{
  const entry=[[40,-431],[40,-440],[38,-440]]
  for(const path of [parkCircuit,entry]){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[u,v]=path[i]
      let h=districtFloor(a,b)
      for(let j=0;j<=300;j++){
        const x=a+(u-a)*j/300,z=b+(v-b)*j/300
        assert.ok(Math.abs(h-districtFloor(x,z))<.121)
        h=districtFloor(x,z)
        for(const p of solids)assert.ok(Math.abs(x-p.x)>p.width/2+.48||Math.abs(z-p.z)>p.depth/2+.48)
      }
    }
  }
  assert.equal(districtFloor(57,-448),churchLevel)
  assert.equal(districtFloor(40,-448),gardenLevel)
  // ENV_42: no ramp. Seven 15 cm risers separate the garden from the atrium.
  let rises=0,last=districtFloor(40,-448)
  for(let x=40;x<=57;x+=.01){
    const y=districtFloor(x,-448)
    if(y-last>1e-6){assert.ok(Math.abs(y-last-.15)<1e-6,'riser '+(y-last));rises++}
    last=y
  }
  assert.equal(rises,7)
})
test('seat anchors land on boards and tree trunks stay inside the planted beds',()=>{
  assert.equal(seats.length,6)
  assert.equal(lights.length,6)
  assert.equal(trees.length,12)
  for(const t of trees){
    assert.ok(t.y+2.4*t.size>gardenLevel+2.5)
    assert.ok(solids.some(b=>b.width===6&&Math.abs(b.x-t.x)<2&&Math.abs(b.z-t.z)<3))
  }
  for(const {x,y,z} of seats){
    const hit=new Raycaster(new Vector3(x,y+1,z),new Vector3(0,-1,0)).intersectObject(group)[0]
    assert.ok(Math.abs(hit.point.y-y)<.001)
    assert.ok(Math.abs(y-districtFloor(x,z)-SEAT)<1e-6)
  }
})
test('west and north garden walks terminate at solid walls, tower ray clears the monument',()=>{
  const {west,north}=precinct
  for(const [x,z] of [[west-.1,-462],[24,north-.1]])
    assert.ok(walls.some(b=>Math.abs(b.x-x)<b.width/2&&Math.abs(b.z-z)<b.depth/2&&b.top>5))
  const t=district.church.tower,eye=new Vector3(40,gardenLevel+1.65,-440)
  const dir=new Vector3(t.x,t.height+churchLevel,t.z).sub(eye)
  assert.equal(new Raycaster(eye,dir.clone().normalize(),0,dir.length()).intersectObject(group).length,0)
})
