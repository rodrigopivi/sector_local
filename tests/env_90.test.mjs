import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MeshStandardMaterial,Texture,Triangle,Vector3} from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=p=>server.ssrLoadModule(p),stone=()=>new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})

/** Pairs of upright faces that look the same way and lie on each other within 1.5 mm. */
function doubled(group,keep,least=.15){
  group.updateMatrixWorld(true)
  const planes=new Map(),found=[]
  group.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh&&o.count!==1)return
    const p=o.geometry.getAttribute('position'),ix=o.geometry.index
    for(let i=0;i<(ix?ix.count:p.count);i+=3){
      const [a,b,c]=[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,ix?ix.array[i+k]:i+k).applyMatrix4(o.matrixWorld)),t=new Triangle(a,b,c)
      if(t.getArea()<least)continue
      const n=t.getNormal(new Vector3()),m=t.getMidpoint(new Vector3())
      if(Math.abs(n.y)>.02||!keep(m,n))continue
      const key=`${n.x.toFixed(1)},${n.z.toFixed(1)}`;if(!planes.has(key))planes.set(key,[]);planes.get(key).push({t,n,m})
    }
  })
  for(const list of planes.values())for(const p of list)for(const q of list)if(p!==q&&p.n.dot(q.n)>.9999&&Math.abs(p.n.dot(q.m)-p.n.dot(p.t.a))<.0015&&p.t.containsPoint(q.m))found.push(q.m.toArray().map(v=>+v.toFixed(2)).join())
  return found
}
test('the backs and ends of the arcade buildings have one face in each place',async()=>{
  const {portales}=await load('/src/portales.ts'),{buildingDepth,frontage}=await load('/src/arcadeBuilding.ts'),plan=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8')).fronts
  for(const [name,depth] of Object.entries(buildingDepth)){
    const [[x,z],[u,v]]=plan[name],group=portales(name,Math.hypot(u-x,v-z),15,6.8,stone())
    assert.deepEqual(doubled(group,(m,n)=>n.z<-.9&&m.z<frontage-depth+.1),[],name)
  }
})
test('the houses of the cross streets have one face at each end',async()=>{
  const {crossBuildings}=await load('/src/crossStreets/build.ts')
  // Smaller faces lie inside the joinery of the doors.
  assert.deepEqual(doubled(crossBuildings(stone()).group,(_,n)=>Math.abs(n.x)>.9,1),[])
})
test('the west foot of the Puente Bolognesi stands out from its wall',()=>{
  const {parts}=JSON.parse(readFileSync('src/puenteBolognesi/bridge.json','utf8')),least=name=>Math.min(...parts[name].position.filter((_,i)=>i%3===0))
  assert.ok(least('feet')<=least('walls')-30)
})
