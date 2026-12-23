import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=n=>vite.ssrLoadModule(n)
const {church}=await load('/src/sanAgustin/church.ts'),place=await load('/src/sanAgustin/place.ts')
const {MeshStandardMaterial,Texture,Raycaster,Vector3,FrontSide,DoubleSide}=await load('three/webgpu')
const {toGround}=await import('../tools/geo/coordinates/frame.mjs')
test.after(()=>vite.close())
const map=new Texture(),stone=()=>new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),mesh=church(stone())
mesh.updateMatrixWorld()
const p=mesh.geometry.getAttribute('position'),{stand,footprints,railings,fronts,outline}=place
/** From the model's metres (x west, z to the street) to the plaza. */
const at=(x,y,z)=>[stand.x-x,y,stand.z-z]
const first=(from,to,side=DoubleSide)=>{mesh.material.side=side;const d=to.map((v,i)=>v-from[i]);return new Raycaster(new Vector3(...from),new Vector3(...d).normalize(),0,300).intersectObject(mesh)[0]}

test('outline is the mapped one and holds the church',()=>{
  const osm=JSON.parse(readFileSync(new URL('../references/expansion/osm.json',import.meta.url))),nodes=new Map(osm.nodes.map(n=>[n.id,n]))
  const ring=osm.ways.find(w=>w.id===247762432).nodes.map(n=>nodes.get(n)).map(n=>toGround([n.lat,n.lon],'WGS84'))
  assert.equal(ring.length,outline.length)
  ring.forEach(([x,z],i)=>assert.ok(Math.hypot(x-outline[i][0],z-outline[i][1])<.1,String(i)))
  // Walls meet the map within 0.7 m. Mouldings, pillars and pedestals may pass it.
  const range=(axis,keep)=>{let a=Infinity,b=-Infinity;for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)];if(keep(v)){a=Math.min(a,v[axis]);b=Math.max(b,v[axis])}}return [a,b]}
  const [west,east]=range(0,v=>v[1]>2&&v[1]<11&&v[2]>-50),[,south]=range(2,()=>true)
  assert.ok(Math.abs(west+174.2)<.7&&Math.abs(east+150.6)<.7,`${west} ${east}`)
  assert.ok(Math.abs(south-10.95)<.5,String(south))
})
test('no surface shows its back or lets light in',()=>{
  const bad=[]
  const look=(from,to,name)=>{const h=first(from,to);if(h&&h.face.normal.clone().dot(h.point.clone().sub(new Vector3(...from)))>1e-4){const q=h.point;bad.push(name+' '+[stand.x-q.x,q.y,stand.z-q.z].map(v=>v.toFixed(2)))}}
  let n=0
  const eyes=[[0,1.7,9],[8,1.7,9],[-8,1.7,9],[20,1.7,8],[25,1.7,-15],[24,1.7,-50],[0,30,10],[30,30,-20],[-20,25,-30],[0,35,-60],[-14,16,-20]]
  for(const [k,e] of eyes.entries())for(let i=0;i<420;i++){
    // A fixed spread of targets over the whole building.
    const u=(i*.754877)%1,v=(i*.569840)%1,w=(i*.324718)%1
    look(at(...e),at(-11+23*u,13*v,k<4?.2:-58*w),'eye '+k);n++
  }
  for(let i=0;i<260;i++)look(at(7+4.6*((i*.7549)%1),30,-4+4.4*((i*.5698)%1)),at(9.3,18,-3.8),'belfry')
  assert.ok(n>4000)
  assert.deepEqual(bad,[])
})
test('roof is closed from above',()=>{
  for(let x=-10.6;x<11.9;x+=.7)for(let z=-.3;z>-57.8;z-=.9){
    if(z<-44.5&&(x>5.9||x<-6.3)||x>11.55&&z<-8)continue
    const h=first(at(x,40,z),at(x,0,z),FrontSide)
    assert.ok(h&&h.point.y>7,`${x} ${z} ${h?.point.y}`)
  }
})
test('walls reach the ground on a slope and the roof stays level',()=>{
  const height=(x,z)=>3+(x+162)*.02+(z+47)*.015,sloped=church(stone(),{height}),q=sloped.geometry.getAttribute('position')
  let low=0,high=0
  for(let i=0;i<q.count;i++){
    const y=q.getY(i),gap=y-height(q.getX(i),q.getZ(i))
    if(Math.abs(gap+.15)<.002)low++
    high=Math.max(high,y)
  }
  assert.ok(low>100)
  assert.ok(Math.abs(high-height(stand.x,stand.z)-24.9)<.01)
})
test('solids cover what a walker meets, and the way in stays free',()=>{
  const all=[...footprints,...railings]
  const inside=(x,z,m)=>all.some(s=>Math.abs(x-s.x)<s.width/2+m&&Math.abs(z-s.z)<s.depth/2+m)
  for(let i=0;i<p.count;i++)if(p.getY(i)>.2&&p.getY(i)<1.9)assert.ok(inside(p.getX(i),p.getZ(i),.36),`${stand.x-p.getX(i)} ${p.getY(i)} ${stand.z-p.getZ(i)}`)
  for(let z=20;z>.4;z-=.2)assert.ok(!all.some(s=>Math.abs(stand.x-s.x)<s.width/2+.6&&Math.abs(stand.z-z-s.z)<s.depth/2),String(z))
  for(const f of Object.values(fronts))assert.ok(Math.abs((f.to[0]-f.from[0])*f.out[0]+(f.to[1]-f.from[1])*f.out[1])<.5)
  for(const s of all)assert.deepEqual(Object.keys(s),['x','z','width','depth','yaw','top'])
})
test('one draw inside its budget, and the forecourt can be left out',()=>{
  assert.ok(mesh.geometry.index.count/3<30000)
  assert.ok(readFileSync(new URL('../src/sanAgustin/church.json',import.meta.url)).length<600000)
  assert.ok(!Array.isArray(mesh.material))
  const bare=church(stone(),{forecourt:false}).geometry.getAttribute('position')
  for(let i=0;i<bare.count;i++)assert.ok(stand.z-bare.getZ(i)<1.9)
  assert.ok(!/three|import /.test(readFileSync(new URL('../src/sanAgustin/place.ts',import.meta.url),'utf8')))
})
