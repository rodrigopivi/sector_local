import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const {house}=await vite.ssrLoadModule('/src/casaMoral/house.ts'),site=await vite.ssrLoadModule('/src/casaMoral/site.ts')
const {MeshStandardMaterial,Texture,Raycaster,Vector3,FrontSide,DoubleSide}=await vite.ssrLoadModule('three/webgpu')
const {toGround}=await import('../tools/geo/coordinates/frame.mjs')
test.after(()=>vite.close())
const {toPlaza,toHouse,outline,patio,passage,footprints,fronts,stand,height,depth}=site
const map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),mesh=house(stone)
mesh.updateMatrixWorld()
const world=([x,y,z])=>{const [a,b]=toPlaza(x,z);return new Vector3(a,y,b)}
/** Rays are given in the house's own metres. */
const hits=(from,to,far=80,side=FrontSide)=>{
  mesh.material.side=side
  const a=world(from),d=world(from.map((v,i)=>v+to[i])).sub(a).normalize()
  return new Raycaster(a,d,0,far).intersectObject(mesh)
}
const inside=(x,z)=>footprints.some(f=>{
  const c=Math.cos(f.yaw),s=Math.sin(f.yaw),dx=x-f.x,dz=z-f.z
  return Math.abs(c*dx-s*dz)<f.width/2&&Math.abs(s*dx+c*dz)<f.depth/2
})
const near=(a,b,by,name)=>assert.ok(Math.abs(a-b)<by,`${name}: ${a} ${b}`)

test('house and patio stand on the mapped outline',()=>{
  const osm=JSON.parse(readFileSync(new URL('../references/casa-del-moral/outline.json',import.meta.url)))
  const range=nodes=>{const p=nodes.map(n=>toHouse(...toGround(n,'WGS84')));return [0,1].flatMap(k=>[Math.min(...p.map(q=>q[k])),Math.max(...p.map(q=>q[k]))])}
  const [e,w,b,f]=range(osm.outer.nodes)
  near(e,outline.east,.2,'east');near(w,outline.west,.2,'west');near(b,outline.back,.2,'back');near(f,outline.front,.2,'front')
  const [pe,pw,pb,pf]=range(osm.patio.nodes)
  near(pe,patio.east,.35,'patio east');near(pw,patio.west,.35,'patio west');near(pb,patio.far,.35,'patio far');near(pf,patio.near,.35,'patio near')
  // The mesh itself, and which way the front looks: to the north, on Calle Moral.
  near(hits([-14,3,9],[0,0,-1])[0].distance,9,.01,'front');near(hits([30,3,-9],[-1,0,0])[0].distance,30-outline.west,.01,'side')
  assert.ok(toPlaza(0,5)[1]<stand.z-4.9)
  const [x,z]=toGround(osm.museum.at,'WGS84'),[u,v]=toHouse(x,z)
  assert.ok(u>outline.east&&u<outline.west&&v<0&&v>outline.back)
})
test('the way from the street to the patio is open',()=>{
  for(const x of [-.2,.2,.75])for(const y of [.4,1.2,1.9])assert.equal(hits([x,y,6],[0,0,-1],28,DoubleSide).length,0,`${x} ${y}`)
  for(let z=3;z>-20;z-=.25)for(const x of [0,.7])assert.ok(!inside(...toPlaza(x,z)),`${x} ${z}`)
  assert.ok(passage.west-passage.east>2)
})
test('footprints cover the walls, and nothing low stands out past them by more than a sill',()=>{
  const p=mesh.geometry.getAttribute('position')
  for(const [x,z] of [[-15,-1],[14,-1],[-15,-15],[13,-15],[0,-27],[-1.9,.2],[2,.2],[-1.2,-6.5]])assert.ok(inside(...toPlaza(x,z)),`${x} ${z}`)
  for(const [x,z] of [[0,-15],[0,2],[20,-5]])assert.ok(!inside(...toPlaza(x,z)),`${x} ${z}`)
  for(let i=0;i<p.count;i++){
    const [x,z]=toHouse(p.getX(i),p.getZ(i)),y=p.getY(i)
    if(y<2.7&&y>0)assert.ok(z<.5&&x<outline.west+.25&&x>outline.east-.05&&z>outline.back-.05,`${x} ${y} ${z}`)
  }
})
test('every wall has a face on the side that can be seen',()=>{
  const faces=(from,to)=>{
    const h=hits(from,to,80,DoubleSide)[0];assert.ok(h,`nothing at ${from}`)
    const n=h.face.normal.clone().transformDirection(mesh.matrixWorld),a=world(from),d=world(from.map((v,i)=>v+to[i])).sub(a)
    assert.ok(n.dot(d)<0,`back of a face from ${from} towards ${to}`)
  }
  for(let x=-19;x<16.6;x+=.31)for(const y of [.17,1.13,2.31,3.37,4.23,5.13,5.93])faces([x,y,12],[0,0,-1])
  for(const [x,to] of [[40,-1],[-40,1]])for(let z=-.8;z>-30;z-=1.7)for(const y of [.5,5.9])faces([x,y,z],[to,0,0])
  for(let x=-19;x<16.6;x+=1.7)faces([x,3,-50],[0,0,1])
  for(let x=-18;x<16;x+=1.7)for(const z of [-3,-15,-28,-.3,-29.9])faces([x,40,z],[0,-1,0])
  for(let x=-11;x<8;x+=.7)for(const y of [.4,2,4,5.8]){faces([x,y,-15],[0,0,-1]);if(Math.abs(x)>1.4||y>3.5)faces([x,y,-15],[0,0,1])}
  for(let z=-22;z<-7;z+=1.3)for(const to of [1,-1])faces([0,4,z],[to,0,0])
  for(const x of [-2.1,0,2.1])for(const y of [6.6,6.9])faces([x,y,-20],[0,0,1])
})
test('no two front surfaces share a plane, which would flicker',()=>{
  for(let x=-18.97;x<16.5;x+=.1371)for(const y of [.71,2.13,2.61,3.31,3.93,4.31,5.03,5.41,6.13]){
    const h=hits([x,y,12],[0,0,-1])
    // Carved shapes may cross at an angle. Only parallel faces flicker.
    if(h.length>1&&h[0].face.normal.dot(h[1].face.normal)>.9995)assert.ok(h[1].distance-h[0].distance>.002,`${x} ${y} ${h[1].distance-h[0].distance}`)
  }
})
test('the house is level, its threshold follows the street and its walls reach the ground',()=>{
  const slope=(x,z)=>4+(x-stand.x)*.03,other=house(stone,slope),a=mesh.geometry.getAttribute('position'),b=other.geometry.getAttribute('position')
  for(let i=0;i<a.count;i+=97)near(b.getY(i)-a.getY(i),4,1e-4,'lift')
  for(const f of fronts)for(const [x,z] of [f.from,f.to])assert.ok(4-depth<slope(x,z))
  let low=0;for(let i=0;i<a.count;i++)low=Math.min(low,a.getY(i));near(low,-depth,.11,'foot')
})
test('fronts are the two mapped streets, and the model stays inside its budget',()=>{
  assert.deepEqual(fronts.map(f=>f.street),['Calle Moral','Calle Simón Bolívar'])
  const long=f=>Math.hypot(f.to[0]-f.from[0],f.to[1]-f.from[1])
  near(long(fronts[0]),35.8,.1,'Moral');near(long(fronts[1]),30.2,.1,'Bolívar')
  assert.ok(footprints.every(f=>[f.x,f.z,f.width,f.depth,f.yaw,f.top].every(Number.isFinite))&&height>6)
  assert.ok(mesh.geometry.index.count/3<25000&&!Array.isArray(mesh.material))
  assert.ok(readFileSync(new URL('../src/casaMoral/house.json',import.meta.url)).length<500000)
  assert.doesNotMatch(readFileSync(new URL('../src/casaMoral/site.ts',import.meta.url),'utf8'),/^import/m)
})
