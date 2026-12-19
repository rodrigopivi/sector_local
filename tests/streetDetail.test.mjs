import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {catalinaFloor,catalinaName,roadY,portal}=await load('santaCatalina/layout')
const {catalinaWalks}=await load('santaCatalina/build')
const {createTraversal}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {passageClearance}=await load('rain')
const player=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const {court,flowerbed,seats,lamps}=await load('santaCatalina/layout')
const {entryWidth}=await load('streetFacade')
await server.close()

test('historic entrances scale with height and keep both jambs clear',()=>{
  for(const span of [3.1,3.65,4.2])for(const h of [2.6,3.8,4.9]){
    const main=entryWidth(span,h,false),secondary=entryWidth(span,h,true)
    assert.ok(secondary>=1.85 && secondary<=main)
    assert.ok(main<=span-1.06 && main<=2.56)
  }
  assert.ok(entryWidth(3.65,4.5,false)>entryWidth(3.65,3,false))
})
test('visitor route crosses the covered threshold, reaches the court and returns',()=>{
  const p=player(court.mouth+1,portal)
  const slabs=new Mesh(catalinaWalks())
  for(const dir of [-1,1]){
    for(let j=0;j<220;j++){
      p.step(1/30,dir,0,true)
      const {x,y,z}=p.feet
      if(x>court.mouth+1.3)break
      const hit=new Raycaster(new Vector3(x,3,z),new Vector3(0,-1,0)).intersectObject(slabs)[0]
      assert.ok(hit&&Math.abs(hit.point.y-y)<.001,[x,y,z,hit?.point.y,catalinaFloor(x,z),roadY(z)])
      assert.equal(catalinaName(x,z),'Monasterio de Santa Catalina')
    }
    if(dir<0)assert.ok(Math.abs(p.feet.x-court.far-.32)<.002,p.feet.x)
    else assert.ok(p.feet.x>court.mouth+1.3)
  }
  assert.ok(passageClearance(court.mouth-3,portal)<0)
  assert.ok(passageClearance(court.near-3,portal)>0)
})
test('courtyard walls, planted bed, benches and gate jambs block passage',()=>{
  function stop(x,z,dx,dz,distance){
    const p=player(x,z)
    for(let j=0;j<150;j++)p.step(1/30,dx,dz,true)
    assert.ok(Math.abs(Math.hypot(p.feet.x-x,p.feet.z-z)-distance+.32)<.01,[x,z,p.feet.x,p.feet.z])
  }
  for(const side of [-1,1]){
    stop(court.mouth-2,portal,0,side,court.throat)
    stop(court.far+3,portal,0,side,court.half)
  }
  stop(flowerbed.x,portal,0,1,flowerbed.z-portal-flowerbed.depth/2)
  for(const p of seats){
    assert.ok(!lamps.some(l=>Math.hypot(l.x-p.x,l.z-p.z)<1.25))
    stop(p.x-p.sign*1.6,p.z,p.sign,0,1.3)
  }
})
