import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {sides,end,catalinaFloor,catalinaName,fromRoad,roadY,portal}=await load('santaCatalina/layout')
const {catalinaWalks}=await load('santaCatalina/build')
const {createTraversal}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {passageClearance}=await load('rain')
const {closures:grau}=await load('grau/layout')
await server.close()
const player=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})

// Santa Catalina goes on past Puente Grau (ENV_75).
const far=grau.find(c=>c.id==='catalina-3').at
test('walk past the monastery to west Zela and back without a height jump',()=>{
  // The road's centre. The new kerbs stand further in than the old ones.
  const p=player(-58,-120)
  for(const dir of [-1,1]){
    for(let i=0;i<4000;i++){
      const y=p.feet.y
      p.step(1/30,0,dir,true)
      assert.ok(Math.abs(y-p.feet.y)<.022)
      if(dir>0&&p.feet.z>=-120)break
    }
    if(dir<0)assert.ok(Math.abs(p.feet.z-far-.68)<.001,'stopped at '+p.feet.z)
    else assert.ok(p.feet.z>=-120)
  }
  assert.equal(catalinaName(-62,portal),'Monasterio de Santa Catalina')
  assert.equal(catalinaName(65,portal),undefined)
})
test('only the outer arms end at rails with rain overhead',()=>{
  assert.deepEqual(sides.map(s=>s.gaps.map(g=>g.z)),[[-185.2,-288.4,-489.6],[-185.2,-308.7,-431.4]])
  for(const {sign,gaps,limit} of sides)for(const {z} of gaps){
    const p=player(-56,z)
    for(let i=0;i<200;i++)p.step(1/30,sign,0,true)
    // ENV_81, ENV_82, ENV_83. Zela, Ugarte and Moral go on to Simón Bolívar.
    if(z===-489.6||(sign<0&&(z===-288.4||z===-185.2))){assert.ok(p.feet.x<limit-2&&passageClearance(p.feet.x,z)>0);continue}
    if(sign>0)assert.ok(p.feet.x>limit+2)
    else assert.ok(Math.abs(p.feet.x-limit+sign*.68)<.001)
    assert.ok(passageClearance(p.feet.x,z)>0)
    assert.equal(catalinaFloor(limit+sign,z),undefined)
    assert.ok(passageClearance(limit-sign*4,z+7)<0)
  }
})
test('slab mesh and shoe sampler agree along both curbs and kerb ramps',()=>{
  const slabs=new Mesh(catalinaWalks())
  for(const s of sides)for(const r of s.runs)
    for(const z of [r.north+.38,r.north+1.4,(r.north+r.south)/2,r.south-.6])
      for(const d of [.31,2.42,2.58]){
        const x=s.x-s.sign*d
        // Beside the plaza the eastern sidewalk is narrower.
        if(fromRoad(x,z)<=0)continue
        const hit=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0)).intersectObject(slabs)[0]
        // The kerbs turn the corners in short straight pieces (ENV_89).
        const turning=d>2.3&&z>r.south-11||d>2.3&&s.gaps.some(c=>Math.abs(z-c.z)<8)
        assert.ok(hit&&Math.abs(hit.point.y-catalinaFloor(x,z))<(turning?.03:.0011),[x,z])
        assert.ok(hit.point.y>roadY(z))
      }
})
