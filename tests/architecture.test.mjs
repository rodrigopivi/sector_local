import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'
import { MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three/webgpu'

const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
function length([[x,z],[u,v]]){return Math.hypot(u-x,v-z)}
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})

function check(root,origin,direction,range){
  const ray=new Raycaster(new Vector3(...origin),new Vector3(...direction),0,range)
  const hits=ray.intersectObject(root,true)
  assert.equal(hits.length,0,'Obstruction from '+origin+' toward '+direction+' at '+hits[0]?.point.toArray())
}

test('closed side gates leave the high arches, three front thresholds and galleries open',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {basilica}=await server.ssrLoadModule('/src/cathedralModel/basilica.ts')
  const {named}=await server.ssrLoadModule('/src/cathedralModel/cathedral.ts'),{unpack}=await server.ssrLoadModule('/src/cathedralModel/packed.ts')
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const {root}=basilica(stone,unpack(named,new Uint8Array(gunzipSync(readFileSync('src/cathedralModel/cathedral.bin'))).buffer))
  root.updateMatrixWorld()
  for(const x of [-38,0,38]){
    for(const dx of [-.9,0,.9])for(const y of [.52,1.65,2.33]){
      check(root,[x+dx,y,16],[0,0,-1],20)
      check(root,[x+dx,y,-4],[0,0,1],20)
    }
  }
  for(const s of [-1,1]){
    for(const z of [4,6,7.65,9,11]){
      const ray=new Raycaster(new Vector3(s*51,1.95,z),new Vector3(-s,0,0),0,10)
      assert.ok(ray.intersectObject(root,true).some(hit=>Math.abs(hit.distance-5.4)<.15))
      check(root,[s*51,3.1,z],[-s,0,0],10)
    }
  }
  for(const [name,edge] of Object.entries(fronts)){
    if(name==='Cathedral')continue
    const run=length(edge)
    const group=portales(name,run,15,6.8,stone)
    group.updateMatrixWorld()
    for(const h of [1.65,8.45])check(group,[-run/2,h,-2.6],[1,0,0],run)
    for(let i=0;i<15;i++)check(group,[run*((i+.5)/15-.5),1.65,3],[0,0,-1],5.6)
  }
})
