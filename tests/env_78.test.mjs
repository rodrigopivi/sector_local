import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const [{water},shore,L,{MeshStandardMaterial,Texture,Matrix4,Vector3}]=await Promise.all(['/src/chili/water.ts','/src/chili/banks.ts','/src/chili/layout.ts','three/webgpu'].map(p=>vite.ssrLoadModule(p)))
test.after(()=>vite.close())
const map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const river=water(),root=shore.banks(stone),parts=root.children,named=text=>parts.filter(m=>m.name.includes(text))
const loose=parts.filter(m=>m.isInstancedMesh),wall=named('muro')[0],grounds=named('suelo')
const triangles=m=>(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3*(m.count??1)
/** Every corner of every stone and leaf, in plaza metres. */
function*corners(mesh){
  const p=mesh.geometry.getAttribute('position'),at=new Matrix4(),v=new Vector3()
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,at);for(let k=0;k<p.count;k++)yield v.fromBufferAttribute(p,k).applyMatrix4(at)}
}

test('the modules keep their names and every part has its own',()=>{
  assert.equal(river.name,'Río Chili');assert.equal(root.name,'Riberas del Chili')
  assert.equal(new Set(parts.map(m=>m.name)).size,parts.length)
})
test('stones and plants stay off the avenue and clear of the bridge',()=>{
  for(const mesh of loose)for(const {x,z} of corners(mesh)){
    assert.ok(!L.onAvenue(x,z),`${mesh.name} on the avenue at ${x} ${z}`)
    const [s,t]=shore.toBridge(x,z)
    assert.ok(s<-62||Math.abs(t)>5.2,`${mesh.name} under the bridge at ${s} ${t}`)
    for(const [a,b,deep] of shore.piers)assert.ok(s<a||s>b||Math.abs(t)>deep,`${mesh.name} in a pillar at ${s} ${t}`)
  }
})
test('the same stones and plants come out each time',()=>{
  const again=shore.banks(stone).children
  parts.forEach((m,i)=>{
    assert.deepEqual(again[i].geometry.getAttribute('position').array,m.geometry.getAttribute('position').array)
    if(m.isInstancedMesh)assert.deepEqual(again[i].instanceMatrix.array,m.instanceMatrix.array)
  })
})
test('stones are 0.2 to 1.7 m wide and thin out away from the water',()=>{
  assert.ok(shore.stones.every(s=>s.r>=.1&&s.r<=.85))
  const share=(a,b)=>shore.stones.filter(s=>{const {bank,west}=L.toRiver(s.x,s.z);return west&&bank>=a&&bank<b}).length/(b-a)
  assert.ok(share(0,3)>share(3,7)&&share(3,7)>share(7,13))
})
test('the river wall follows the outline and ends inside the bridge pillar',()=>{
  const line=L.banks.find(b=>b.side==='river').line
  const off=([x,z])=>Math.min(...line.slice(1).map((b,i)=>{const a=line[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}))
  assert.equal(shore.wallRuns.length,2)
  for(const run of shore.wallRuns)run.forEach(([p,q],i)=>{
    if(p[1]<=L.southEnd)assert.ok(off(p)<1e-6,String(p))
    const wide=Math.hypot(p[0]-q[0],p[1]-q[1]);assert.ok(wide>.449&&wide<.5,String(wide))
    assert.ok(!L.onAvenue(...q))
    if(i)assert.ok(Math.hypot(p[0]-run[i-1][0][0],p[1]-run[i-1][0][1])<6.01)
  })
  const ends=[shore.wallRuns[0].at(-1),shore.wallRuns[1][0]]
  for(const end of ends)for(const p of end){
    const [s,t]=shore.toBridge(...p)
    assert.ok(s>-9.75&&s<-5.55+.02&&Math.abs(t)<5.025&&Math.abs(t)>4.9,`${s} ${t}`)
  }
  assert.deepEqual(shore.wallRuns[0][0][0],line[0])
})
test('the wall stands 0.95 m over the avenue and its foot is in the ground',()=>{
  const p=wall.geometry.getAttribute('position')
  for(const run of shore.wallRuns)for(const [a,b] of run){
    const ys=[a,b].map(([x,z])=>{const v=[];for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<1e-3)v.push(p.getY(i));return v})
    assert.ok(Math.abs(Math.max(...ys[0])-L.avenueHeight(...a)-.95)<1e-4)
    assert.ok(Math.min(...ys[0])<L.avenueHeight(...a)-.2);assert.ok(Math.min(...ys[1])<L.land(...b)-.5)
  }
})
test('the ground is land() and reaches from the wall to 14 m west of the water',()=>{
  let west=0
  for(const {geometry} of grounds){
    const p=geometry.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      assert.ok(Math.abs(p.getY(i)-L.land(x,z))<1e-3,`${x} ${z}`)
      const r=L.toRiver(x,z);if(r.west)west=Math.max(west,r.bank)
      assert.ok(r.bank<14.01||z>-656.3)
    }
  }
  assert.ok(Math.abs(west-14)<.01)
  const zs=grounds.map(({geometry:g})=>{g.computeBoundingBox();return [g.boundingBox.min.z,g.boundingBox.max.z]})
  assert.equal(zs[0][0],-800);assert.equal(zs[0][1],zs[1][0]);assert.equal(zs[1][1],zs[2][0]);assert.equal(zs[2][1],-340)
})
test('the water covers the river and its edges lie under the banks',()=>{
  const p=river.geometry.getAttribute('position'),edges=[]
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(p.getY(i)-L.waterLevel(p.getZ(i)))<1e-4)
    if(i%5===0||i%5===4)edges.push([p.getX(i),p.getY(i),p.getZ(i)])
  }
  for(const [x,y,z] of edges)if(z>-800&&z<-340)assert.ok(L.land(x,z)>y+.2,`${x} ${z}`)
})
test('the drawing stays inside its budget',()=>{
  // ENV_87. The stretch to Puente Bolognesi has a limit of its own.
  const south=parts.filter(m=>m.name.includes('Bolognesi'))
  assert.ok(south.length<=2&&south.reduce((a,m)=>a+triangles(m),0)<45000)
  const all=[river,...parts].filter(m=>!south.includes(m)),side=all.filter(m=>!m.name.includes('norte')).reduce((a,m)=>a+triangles(m),0)
  assert.ok(all.length<=12);assert.ok(side<120000,String(side))
  assert.ok(all.reduce((a,m)=>a+triangles(m),0)<140000)
  // WebGL 2 may hold only 256 instances in a uniform block. Three uses one up to 1000.
  for(const m of loose){const n=m.instanceMatrix.count;assert.ok(n<=256||n>1000,m.name)}
})
