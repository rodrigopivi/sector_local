import test from 'node:test'
import assert from 'node:assert/strict'
import {generate} from '../tools/geo/streets/network.mjs'
import {audit} from '../tools/geo/streets/audit.mjs'

const network=await generate()
const {current,stations,floor,data}=network

test('serialized sections weld into a single upward sheet around two blocks',()=>{
  const report=audit({...network,data:JSON.parse(JSON.stringify(data))})
  assert.equal(report.euler,-1)
  assert.ok(report.maxControlDelta<=.004001)
  assert.ok(report.maxCentroidError<.012)
  assert.equal(report.joins.length,3)
  assert.ok(report.joins.every(j=>j.shared>100))
})

test('mapped nodes retain reviewed offsets and route clearances',()=>{
  assert.deepEqual(data.junctions.map(j=>j.way),[23994451,23798530,110829876])
  for(const j of data.junctions){
    j.centres.forEach(([x,y,z],i)=>{
      assert.ok(Math.abs(z-j.mapped[i][1])<.1)
      assert.ok(Math.abs(x-j.mapped[i][0])<2.5)
      assert.equal(floor(x,z),y)
    })
    assert.equal(j.corners.length,4)
    for(const corner of j.corners)assert.ok(corner.clearance>=1.5)
  }
  for(const {id,rows} of data.streets){
    for(const {at,edges:[a,b,c,d]} of rows){
      const ref=stations.find(s=>s.id===id)?.link
      if(ref){
        assert.ok(Math.abs(b-a-ref.widthAt(at,-1))<1e-7)
        assert.ok(Math.abs(d-c-ref.widthAt(at,1))<1e-7)
      }else{
        assert.ok(Math.min(b-a,d-c)>=2.1-1e-7)
      }
    }
  }
})

for(const s of stations)test(s.id+' shared grades, kerb ramps and bidirectional seams',()=>{
  const {centres:[[x0,,z0],[x1,,z1]]}=data.junctions.find(j=>j.id===s.id)
  const centre=x=>{
    if(x<=s.start)return z0
    if(x>=s.end)return z1
    const [,a,b]=s.edges(x)
    return (a+b)/2
  }
  for(const direction of [1,-1]){
    let previous
    for(let i=0;i<=4000;i++){
      const x=x0+(x1-x0)*(direction===1?i:4000-i)/4000,z=centre(x)
      const h=network.walk(x,z)
      assert.ok(Number.isFinite(h))
      assert.equal(h,network.bicycle(x,z))
      assert.equal(h,network.collision(x,z))
      assert.ok(Math.abs(h-current.ground({x,z}))<.004001)
      if(i)assert.ok(Math.abs(h-previous)<.002)
      previous=h
    }
    for(const x of [s.start,s.end]){
      const [a,,,b]=s.edges(x)
      for(let i=1;i<500;i++){
        const z=a+(b-a)*i/500
        assert.ok(Math.abs(floor(x+direction*1e-5,z)-floor(x,z))<1e-5)
      }
    }
  }
  for(const {centre:{x,z},radius,side,near} of s.junction.corners){
    for(let i=0;i<=90;i++){
      const angle=i*Math.PI/180
      const a=x+(side==='left'?1:-1)*radius*Math.cos(angle)
      const b=z+(near?-1:1)*radius*Math.sin(angle)
      if(b<current.precinct.south){
        // Far Zela arcs continue into the authored forecourt past the fence.
        assert.equal(s.id,'zela')
        assert.equal(floor(a,b),undefined)
        assert.ok(Number.isFinite(current.walkingSurface(a,b)))
        continue
      }
      const y=floor(a,b)
      assert.ok(Number.isFinite(y))
      assert.ok(Math.abs(y-current.ground({x:a,z:b}))<.004001)
    }
  }
})

test('passage bypass, monastery entry and church approach meet the authored floor',()=>{
  const paths=[
    [[-56.8,-128],[-56.8,-118.5],[64.8,-118.5],[64.8,-128]],
    [[-56.8,-304.9],[-65,-304.9]],
    [[69,-431.7],[69,-436.2]]
  ]
  for(const path of paths)for(const route of [path,[...path].reverse()]){
    let previous
    for(let i=1;i<route.length;i++){
      const [x,z]=route[i-1],[a,b]=route[i]
      const n=Math.ceil(Math.hypot(a-x,b-z)/.01)
      for(let k=0;k<=n;k++){
        const u=x+(a-x)*k/n,v=z+(b-z)*k/n
        const authored=current.ground({x:u,z:v})
        const h=floor(u,v)??authored
        assert.ok(Number.isFinite(h))
        if(previous!==undefined)assert.ok(Math.abs(h-previous)<.005)
        previous=h
      }
    }
  }
  assert.equal(floor(-100,-185),undefined)
  assert.equal(floor(0,-230),undefined)
})

test('both edges of the Zela garden datum meet the road continuously',()=>{
  const {east,south}=current.precinct
  const x=east-13,z=south+4.4
  for(const [a,b,dx,dz] of [[x,z-.1,.00001,0],[x+.5,z,0,.00001],[-1.4,south,.00001,0]]){
    assert.ok(Math.abs(floor(a-dx,b-dz)-floor(a+dx,b+dz))<.00001)
    assert.ok(Math.abs(current.ground({x:a-dx,z:b-dz})-current.ground({x:a+dx,z:b+dz}))>.003)
  }
})

test('street and link grades agree with the authored control at one metre intervals',()=>{
  for(const s of stations){
    for(let x=-48;x< -4;x++){
      const z=s.link.z
      const grade=floor(x+1,z)-floor(x,z)
      const control=current.ground({x:x+1,z})-current.ground({x,z})
      assert.ok(Math.abs(grade-control)<1e-7)
      if(x>=-36)assert.ok(Math.abs(grade-.6/34)<1e-7)
    }
  }
  for(const x of [-56.8,65]){
    for(const [start,grade] of [[-140,.003],[-225,.0035],[-355,.004]]){
      assert.ok(Math.abs(floor(x,start-1)-floor(x,start)-grade)<1e-7)
    }
  }
})
