import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Raycaster } from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {barrierLimit,exits,roadBarriers}=await server.ssrLoadModule('/src/barriers.ts')
const {district}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {westGrade}=await server.ssrLoadModule('/src/elevations.ts')
const {closures}=await server.ssrLoadModule('/src/santaCatalina/layout.ts')
const {market,marketRoute}=await server.ssrLoadModule('/src/mercaderes/route.ts')
const {closures:beyond}=await server.ssrLoadModule('/src/jerusalen/layout.ts')
const {closures:south,thomas}=await server.ssrLoadModule('/src/moran/layout.ts')
const {closures:north}=await server.ssrLoadModule('/src/grau/layout.ts')
const {closures:river}=await server.ssrLoadModule('/src/chili/layout.ts')
const {closures:west}=await server.ssrLoadModule('/src/bolivar/layout.ts')
await server.close()

test('all street closures match their visible rails and stop fast steps in either direction',()=>{
  const group=roadBarriers()
  group.updateMatrixWorld()
  const expected=[
    ['x',-65,-74,-55.8],['x',-64,43.3,57],['z',64,-56,-44.3],
    // ENV_74: General Morán and San Juan de Dios are open. Three rails stand further out.
    // ENV_75: so are the streets to Puente Grau, with three more.
    // CORE_33: Moral's east end and Jerusalén's north end are open. Two rails stand further out.
    ...[...district.closures.filter(c=>c.id.endsWith('-east')&&c.id!=='moral-east'&&c.id!=='ugarte-east'&&c.id!=='zela-east'),...closures,...marketRoute.closures.filter(c=>!market.crossings[0].returns.includes(c)),...beyond,thomas,...south,...north.filter(c=>c.id!=='puente-grau-west'),...river.filter(c=>c.id!=='bolivar-south'&&c.id!=='villalba-zela'),...west]
      .map(c=>[c.axis,c.at,c.lo,c.hi])]
  assert.deepEqual(exits.map(c=>[c.axis,c.at,c.lo,c.hi]).sort(),expected.sort())
  assert.equal(group.children.length,expected.length)
  assert.equal(barrierLimit({x:66,z:-65},{x:176,z:-65}),1)
  for(const {axis,at,lo,hi,level} of exits){
    const along=axis==='x'?'z':'x'
    for(const direction of [-1,1]){
      const a=new Vector3(0,.94,0),b=a.clone()
      a[axis]=at-direction*8
      b[axis]=at+direction*12
      a[along]=b[along]=(lo+hi)/2+.2
      const z=axis==='z'?at:a.z
      const y=level?level(axis==='x'?at:(lo+hi)/2+.2,axis==='z'?at:(lo+hi)/2+.2)+.01:z< -127?district.section(z).street+.01+westGrade(a.x,z):westGrade(a.x,z)
      a.y=b.y=.94+y
      const ray=new Raycaster(a,b.clone().sub(a).normalize(),0,9)
      assert.ok(ray.intersectObject(group,true).length)
      for(const lane of [lo+.05,(lo+hi)/2,hi-.05]){
        a[along]=b[along]=lane
        const stop=a.clone().lerp(b,barrierLimit(a,b))
        assert.ok(Math.abs(stop[axis]-(at-direction*.68))<.001)
        assert.equal(barrierLimit(stop,a),1,'can retreat')
        const sideways=stop.clone()
        sideways[along]+=.1
        assert.equal(barrierLimit(stop,sideways),1,'can move along the rail')
      }
    }
  }
})

test('the plaza routes, Cathedral approach and covered walkways remain open',()=>{
  for(const [x,z,u,v] of [[0,54,0,-84],[-59,43,-59,-56],[69,48,69,-56],[-44,59,58,59],[-52,36,0,0],[61,32,0,0]]){
    assert.equal(barrierLimit({x,z},{x:u,z:v}),1)
  }
})
