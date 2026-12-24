import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {check} from '../tools/ground/sidewalks.mjs'
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=p=>server.ssrLoadModule(p)
const {groundSampler}=await load('/src/traversal.ts'),ground=groundSampler()

test('every front has a sidewalk and no strip of kerb lies loose',async()=>{
  const faults=await check(load)
  // Level by design: the lane by the park, the church wall along it, the forecourt of the station and Tejada's mouth.
  const level=/^(lane|convent|tejada|estacion)$/
  const known=[
    // The mapped corner house at Jerusalén and Moral leaves no room on the road's east side.
    [189.9,-187.6],[189.5,-189.1],[189.7,-189],
    // Mercaderes has no kerbs, so the sidewalks of its side streets come down to it.
    [193.1,-82.6],[180.8,-82.1],[189.4,-48.6],[180.8,-48],
    // The foot of the first flight on Moral, one step under the front.
    [-332.3,-190.5],
    // The steps of the south arcade, not a sidewalk.
    [-2.9,62.1],[3.7,62.1]]
  const left=faults.filter(f=>!level.test(f.street)&&!known.some(([x,z])=>Math.hypot(x-f.at[0],z-f.at[1])<3))
  assert.deepEqual(left,[])
})
test('the kerbs turn every corner of Santa Catalina in a curve',async()=>{
  const {sides,fromRoad,curb}=await load('/src/santaCatalina/layout.ts')
  for(const s of sides)for(const c of s.gaps)for(const end of [-1,1]){
    // From the straight kerb of the street to that of the side street without a jump.
    const line=s.x-s.sign*curb
    let last
    for(let i=0;i<=40;i++){
      const a=i/40*Math.PI/2
      let r=0;for(let q=0;q<4;q+=.01)if(fromRoad(line+s.sign*(2-q*Math.cos(a)),c.z+end*(5.5-q*Math.sin(a)+.5))<=0){r=q;break}
      if(last!==undefined&&r&&last)assert.ok(Math.abs(r-last)<.35,`${c.name} ${s.sign} ${end} ${a}`)
      last=r
    }
    // The sidewalk goes round the corner of the house at full height.
    const y=ground({x:s.x-s.sign*.5,z:c.z+end*5.3,y:0}),road=ground({x:line-s.sign*1,z:c.z+end*5.3,y:0})
    assert.ok(y-road>.08,`${c.name} ${s.sign} ${end} ${y-road}`)
  }
})
test('no kerb crosses the mouth of Simón Bolívar, Villalba or the passage',()=>{
  const flat=(x0,x1,z0,z1)=>{for(let x=x0;x<=x1;x+=.2)for(let z=z0;z<z1;z+=.1){
    const y=ground({x,z,y:0}),n=ground({x,z:z+.1,y:0});assert.ok(Math.abs(y-n)<.02,`${x} ${z}`)}}
  flat(-177.6,-174.4,-556,-540)
  flat(-244.8,-241.4,-445,-428)
  flat(-58.4,-54,-130,-100)
})
test('nothing stands in the mouth of Cruz Verde',async()=>{
  const {walls}=await load('/src/bolivar/layout.ts')
  const south=walls.find(w=>w.street==='agustin-marina'&&w.side==='left')
  const source=(await import('node:fs')).readFileSync(new URL('../src/marina/climbs.ts',import.meta.url),'utf8')
  const from=Number(source.slice(source.indexOf('agustin:{',source.indexOf('const fronts'))).match(/from:([\d.]+)/)[1])
  const {lane,half}=await load('/src/marina/plan.ts'),p=lane('agustin',half.agustin)(from)
  assert.ok(p.x<=Math.max(south.a.x,south.b.x)+.15,`${p.x}`)
})
test('no house without width stands at the mouth of the lane by the church',async()=>{
  const {MeshStandardMaterial,Texture}=await import('three/webgpu'),{buildDistrict}=await load('/src/sanFrancisco/route.ts'),{district}=await load('/src/sanFrancisco/contracts.ts'),{mouthEast}=await load('/src/grau/mode.ts')
  const {group}=buildDistrict({layout:district,stone:new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})})
  let near=0
  group.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||/Templo/.test(o.name))return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-mouthEast)<.02&&p.getZ(i)<-483&&p.getZ(i)>-486&&p.getY(i)>1.6)near++
  })
  assert.equal(near,0)
})
