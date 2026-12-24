import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const survey=JSON.parse(readFileSync(new URL('../tasks/evidence/REF_08/route.json',import.meta.url)))
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {mercaderes,stations,seam,atX,atStation,length}=await server.ssrLoadModule('/src/mercaderes/layout.ts')
const {groundSampler,radius}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()
const layout=mercaderes()
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)

test('All nine controls and intermediate points use cumulative distance, reversible in both directions',()=>{
  assert.equal(stations.length,9)
  for(const [i,p] of survey.stations.entries()){
    assert.deepEqual([stations[i].x,stations[i].z],p.xz)
    near(stations[i].m,p.m,.0051)
    near(atStation(stations[i].m).z,p.xz[1])
  }
  for(const sign of [1,-1]){
    for(let i=0;i<=5000;i++){
      const m=length*(sign>0?i:5000-i)/5000
      const {x,z,tangent}=atStation(m)
      near(atX(x).m,m)
      near(atX(x).z,z)
      near(Math.hypot(tangent.x,tangent.z),1)
      assert.ok(tangent.x>.99)
    }
  }
  for(const m of [-1,NaN,length+.01])assert.throws(()=>atStation(m),RangeError)
})

test('The complete asymmetric plaza return survives the join and fades out over three metres',()=>{
  const plaza=groundSampler(),{floor,section}=layout
  near(seam.m,12.6,.001)
  near(seam.z,-65.1287,.0001)
  near(section(74).north,-72)
  near(section(74).south,-56.2)
  for(let i=0;i<=1580;i++){
    const z=-72+i/100
    const start=plaza({x:73.999,z})
    assert.equal(floor(74,z),undefined)
    near(floor(74.000001,z),start,1e-4)
    // The kerb of the plaza's corner may start within a hair of this line (ENV_89).
    near(floor(75.5,z),(start-.01)/2,1e-4)
    near(floor(77,z),-.01)
  }
  near(floor(74.000001,-71),.085)
  near(floor(74.000001,-70.21),.0375)
  assert.equal(floor(74.01,52),undefined)
  assert.equal(floor(73.99,-65),undefined)
  assert.equal(floor(555,-62),undefined)
  for(const dx of [-.01,0,.01])near(floor(150+dx,-65),-.01)
})

test('Three through junctions, a terminal and one shared cycle crossing',()=>{
  const {crossings,floor,stage}=layout
  assert.deepEqual(crossings.map(c=>[c.north,c.south,c.direction,c.terminal]),[
    ['Jerusalén','San Juan de Dios',-1,false],['Rivero','Nicolás de Piérola',-1,false],
    ['Peral','Perú',1,false],['Colón','Pizarro',-1,true]])
  const [first]=crossings
  near(first.cycle.x-first.x,1.7)
  near(first.cycle.width,1.5)
  assert.ok(first.cycle.x+first.cycle.width/2<=first.x1-2.2)
  for(const j of crossings.slice(0,3)){
    for(const x of [j.x0,j.x,j.x1,j.cycle?.x??j.x]){
      for(const z of [j.z0,j.z,j.z1])near(floor(x,z),-.01)
      assert.equal(floor(x,j.z0-.01),undefined)
      assert.equal(floor(x,j.z1+.01),undefined)
    }
    for(const x of [j.x0-.001,j.x1+.001])assert.equal(floor(x,j.z0+1),undefined)
  }
  assert.equal(stage('full',radius).returnWalls.length,12)
  for(const wall of layout.returnWalls){
    near(wall.from,layout.section(wall.x)[wall.side])
    near(Math.abs(wall.to-wall.from),12,.1)
  }
})

test('All gallery markers remain closed on the south side, with only the first tagged below grade',()=>{
  assert.deepEqual(layout.corridors.map(c=>c.layer),[-1,undefined,undefined])
  for(const [i,c] of layout.corridors.entries()){
    const p=survey.stations[[3,4,7][i]]
    near(c.x,p.xz[0])
    assert.ok(c.z>p.xz[1] && p.joins[0].neighbor[1]>c.z)
    near(c.z,layout.section(c.x).south)
    assert.equal(c.open,false)
    assert.equal(layout.floor(c.x,c.z+.01),undefined)
  }
})

test('All eight lots match the paving, including a wider third block and its returns',()=>{
  const wide=mercaderes({blocks:[{},{},{north:4.5},{}]})
  for(const route of [layout,wide]){
    assert.equal(route.lots.length,8)
    for(const lot of route.lots){
      for(let i=1;i<lot.wall.length;i++){
        const a=lot.wall[i-1],b=lot.wall[i]
        assert.ok(a.x<b.x)
        for(const t of [.001,.25,.5,.75,.999]){
          const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
          const s=route.section(x)
          near(z,s[lot.side])
          assert.equal(route.floor(x,z+(lot.side==='north'?-.01:.01)),undefined)
          for(const strip of s.strips)near(strip[1]-strip[0],2.2)
          assert.ok(s.strips[1][0]-s.strips[0][1]>=3.6-1e-8)
        }
      }
    }
  }
  near(wide.section(350).north,layout.section(350).north-.5)
  near(wide.section(350).south,layout.section(350).south)
  near(wide.section(200).north,layout.section(200).north)
  near(wide.returnWalls[6].from,layout.returnWalls[6].from-.5)
  assert.throws(()=>mercaderes({blocks:[{},{},{north:3.6},{}]}),RangeError)
})

test('Synthetic rises stay continuous through bends, road edges and changes of grade',()=>{
  const route=mercaderes({blocks:[{rise:1},{rise:-2},{rise:3},{rise:-1}]})
  for(const [i,j] of route.crossings.entries())near(route.floor(j.x,j.z),[-.01+1,-1.01,1.99,.99][i])
  for(const x of [...stations.slice(1,-1).map(p=>p.x),...route.crossings.slice(0,3).flatMap(j=>[j.x0,j.x1]),150]){
    const {z}=atX(x)
    near(route.floor(x-1e-6,z),route.floor(x+1e-6,z),1e-6)
  }
  let prev=-.01
  for(let i=1;i<=48030;i++){
    const x=74+i/100,y=route.floor(x,atX(x).z)
    assert.ok(Math.abs(y-prev)<.0003)
    prev=y
  }
})

for(const phase of ['first','full'])test(phase+' stage stops before the crossing and exports reachable paired cameras',()=>{
  const first=phase==='first',s=layout.stage(phase,radius)
  assert.equal(s.closures.length,first?1:7)
  assert.equal(s.lots.length,first?2:8)
  near(s.stop.at,layout.crossings[first?0:3].x0)
  near(s.last.x,s.stop.at-.36-radius)
  near(s.floor(s.face,s.last.z),-.01)
  assert.equal(s.floor(s.face+.001,s.last.z),undefined)
  const alternate=mercaderes({railDepth:1}).stage(phase,.4)
  near(alternate.last.x,s.stop.at-.9)
  assert.equal(s.poses.length,first?6:18)
  for(let i=0;i<s.poses.length;i+=2){
    const a=s.poses[i],b=s.poses[i+1]
    near(a.dx,-b.dx)
    near(a.dz,-b.dz)
    near(a.x,b.x)
    near(a.z,b.z)
    assert.ok(a.x<=s.last.x)
    near(a.y,s.floor(a.x,a.z)+1.6)
  }
})
