import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=n=>vite.ssrLoadModule(n)
const {convent,stand}=await load('/src/santaCatalina/convent.ts'),{portal,roadY,sides,court}=await load('/src/santaCatalina/layout.ts')
const {passageClearance}=await load('/src/rain.ts'),{createTraversal}=await load('/src/traversal.ts'),{portalDimensions}=await load('/src/portalStairs.ts')
const {MeshStandardMaterial,Texture,Raycaster,Vector3,FrontSide,DoubleSide}=await load('three/webgpu')
const {toGround}=await import('../tools/geo/coordinates/frame.mjs')
test.after(()=>vite.close())
const map=new Texture(),mesh=convent(new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}))
mesh.updateMatrixWorld()
const west=sides[0].x,p=mesh.geometry.getAttribute('position')
const hits=(from,to,far=200,side=FrontSide)=>{mesh.material.side=side;return new Raycaster(new Vector3(...from),new Vector3(...to).normalize(),0,far).intersectObject(mesh)}

test('church and domed end stand where the map has them',()=>{
  const osm=JSON.parse(readFileSync(new URL('../references/expansion/osm.json',import.meta.url))),nodes=new Map(osm.nodes.map(n=>[n.id,n]))
  const range=id=>{const z=osm.ways.find(w=>w.id===id).nodes.map(n=>nodes.get(n)).map(n=>toGround([n.lat,n.lon],'WGS84')[1]);return [Math.min(...z),Math.max(...z)]}
  const [north,south]=range(405340992)
  // The body of the domed end, 11 m up, seen from the street side.
  const wall=z=>hits([west+10,roadY(z)+12.2,z],[-1,0,0],14).length>0
  for(const [z,there] of [[north+.4,true],[south-.4,true],[north-.8,false]])assert.equal(wall(z),there,String(z))
  const nave=range(405340991)
  assert.ok(Math.abs(nave[1]-(stand.z-10.9))<.5&&Math.abs(nave[0]-(stand.z-50.3))<.5)
})
test('no gap below: every wall reaches under the pavement',()=>{
  for(let z=sides[0].runs[2].south-.3;z>sides[0].runs[2].north;z-=.9){
    if(Math.abs(z-portal)<1.8)continue
    assert.ok(hits([west+5,roadY(z)+.11,z],[-1,0,0],12).length>0,String(z))
  }
})
test('nothing stands in the street or in the way to the patio',()=>{
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)-roadY(z)
    if(y>.12&&y<3)assert.ok(x<west+.07,`${x} ${y} ${z}`)
    if(y>.12&&y<2.4&&x>court.near-.6&&x<west)assert.ok(Math.abs(z-portal)>1.55,`${x} ${y} ${z}`)
  }
  for(const y of [.6,1.7,3.9])assert.equal(hits([west+4,y,portal],[-1,0,0],20,DoubleSide).length,0)
})
test('free standing parts have a face on every side',()=>{
  const both=(from,to,name)=>{
    const d=to.map((v,i)=>v-from[i]),far=Math.hypot(...d)
    assert.ok(hits(from,d,far).length>0,name+' front')
    assert.ok(hits(to,d.map(v=>-v),far).length>0,name+' back')
  }
  for(const [z,y,name] of [[-420,5.9,'raised panel'],[-450,5.8,'long wall'],[-450,3,'long wall foot'],[-478,3,'lower wall'],[portal,7.8,'relief arch'],[-301,3,'corner wall'],[-309.5,7,'wall by the belfry'],[-330,11.5,'roof'],[-381,6,'lower rooms']])
    both([west+6,y,z],[west-22,y,z],name)
  for(const y of [5,12.9,17.5])both([west-3.2,y,-300],[west-3.2,y,-340],'belfry '+y)
  both([west-7,13.5,-340],[west-7,13.5,-400],'drum')
  both([west-7.3,17,-340],[west-7.3,17,-400],'dome')
  both([west-8,4,-280],[west-8,4,-310],'wall of Ugarte')
  both([west-8,3,-490],[west-8,3,-470],'wall of Zela')
})
test('the rain rules hold and players still reach the patio',()=>{
  assert.ok(passageClearance(court.far+5,portal)>0)
  assert.ok(passageClearance(west-.8,portal)<0)
  const walker=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:west+2.9,z:portal})
  for(let i=0;i<300;i++)walker.step(1/30,-1,0,true)
  assert.ok(walker.feet.x<west-10,String(walker.feet.x))
})
test('the model stays inside its budget and one draw',()=>{
  assert.ok(mesh.geometry.index.count/3<60000)
  assert.ok(readFileSync(new URL('../src/santaCatalina/convent.json',import.meta.url)).length<600000)
  assert.ok(!Array.isArray(mesh.material)&&mesh.name==='Monasterio de Santa Catalina')
})
