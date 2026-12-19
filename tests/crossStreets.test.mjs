import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {links,linkFloor,base}=await load('crossStreets/layout')
const {crossWalks}=await load('crossStreets/build')
const {catalinaWalks}=await load('santaCatalina/build')
const {cobbles}=await load('terraces')
const {createTraversal,groundSampler}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {passageClearance}=await load('rain')
const {barrierLimit}=await load('barriers')
await server.close()
const player=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const ground=groundSampler()
const paving=[new Mesh(cobbles()),new Mesh(crossWalks())]
for(const l of links){
  test(l.name+' gains 40 cm on each side without shifting either curb',()=>{
    for(const side of [-1,1]){
      const a=l.edge(l.left,side),b=l.edge(l.right,side)
      for(let i=0;i<=20;i++){
        const x=l.left+(l.right-l.left)*i/20
        const original=a+(b-a)*i/20
        const width=l.widthAt(x,side)
        const wall=l.edge(x,side)
        assert.ok(Math.abs(wall-side*width-(original-side*l.walk))<1e-8)
        assert.ok(width>=l.walk && width<=l.walk+.4)
        if(i===0||i===20)assert.ok(Math.abs(width-l.walk)<1e-8)
        if(i===10){
          assert.ok(Math.abs(width-l.walk-.4)<1e-8)
          const z=original+side*.04
          const p=player(x,z)
          p.step(1/30,0,0,false)
          assert.ok(Math.abs(p.feet.z-z)<.001)
          const hit=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0)).intersectObject(paving[1])[0]
          assert.ok(hit && Math.abs(hit.point.y-ground({x,z}))<.003)
        }
      }
    }
  })
  test(l.name+' crosses both former barriers in either direction',()=>{
    for(const sign of [1,-1]){
      const x=sign===1?-56:68,z=l.z
      const p=player(x,z)
      assert.equal(barrierLimit({x,z},{x:12-x,z}),1)
      for(let i=0;i<1300 && sign*(12-x-p.feet.x)>0;i++){
        const y=p.feet.y
        p.step(1/30,sign,0,true)
        assert.ok(Math.abs(p.feet.y-y)<.015)
        assert.ok(passageClearance(p.feet.x,z)>0,p.feet.x+"")
      }
      assert.ok(sign*(p.feet.x-(12-x))>=0,p.feet.x+'')
    }
  })
  test(l.name+' matches the visual grade, curb ramps and both seams',()=>{
    for(const x of [l.start+.6,l.left-.01,l.left+.01,-28,-17,-2.5,l.right-.01])
      for(const side of [-1,1])for(const d of [.45,1,l.walk-.1,2]){
        const z=l.edge(x,side)-side*d
        const y=linkFloor(x,z)
        const hit=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0)).intersectObjects(paving)[0]
        assert.ok(Math.abs(hit.point.y-y)<.003,[x,z,y,hit.point.y])
        assert.ok(y>=base(x,z))
        assert.equal(ground({x,z}),y)
      }
    for(const x of [l.start,l.left,l.right])for(const side of [-1,1]){
      const z=l.edge(x,side)-side*.6
      assert.ok(Math.abs(ground({x:x-.001,z})-ground({x:x+.001,z}))<.001)
    }
  })
  test(l.name+' buildings stop sprint jumps along both walls',()=>{
    for(let x=l.left+.5;x<l.right;x+=5)for(const sign of [-1,1]){
      const p=player(x,l.z)
      for(let i=0;i<55;i++)p.step(1/30,0,sign,true,i===11)
      assert.ok(Math.abs(l.clearance(p.feet.x,p.feet.z)-.32)<.002)
    }
  })
}

test('the diagonal Moral entrance follows the apron and stops the capsule at the door',()=>{
  const apron=new Mesh(catalinaWalks())
  const p=player(-51,-189.7)
  for(let i=0;i<65;i++)p.step(1/30,1,-1,true)
  assert.ok(Math.abs((2.6-(p.feet.x+50)+p.feet.z+190.7)*Math.SQRT1_2-.32)<.001)
  for(let u=.1;u<2.5;u+=.18)for(let v=.1;v<2.59-u;v+=.2){
    const x=-50+u,z=-190.7-v
    const hit=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0)).intersectObject(apron)[0]
    assert.ok(Math.abs(hit.point.y-ground({x,z}))<.0001)
  }
})
