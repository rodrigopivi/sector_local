import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three/webgpu'
import { createServer } from 'vite'

const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
function distance(group,from,dir){
  return new Raycaster(new Vector3(...from),new Vector3(...dir)).intersectObject(group,true)[0]?.distance??Infinity
}

test('all arcade ends have deep openings, roof and back walls behind both walks',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const {buildingDepth,frontage}=await server.ssrLoadModule('/src/arcadeBuilding.ts')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  for(const [name,depth] of Object.entries(buildingDepth)){
    const [[x,z],[u,v]]=fronts[name]
    const length=Math.hypot(u-x,v-z),n=Math.round(depth/4)
    const group=portales(name,length,15,6.8,stone)
    group.updateMatrixWorld()
    assert.ok(depth>=12)
    const rear=frontage-depth
    for(const y of [1.65,8.45]){
      const door=distance(group,[.3,y,-2.6],[0,0,-1])
      assert.ok(door>4 && door<5,name+' doorway '+door)
      assert.ok(Math.abs(distance(group,[1,y,rear-2],[0,0,1])-2)<.01)
      for(const sign of [-1,1]){
        const entry=sign===1?1:n-2
        const end=sign*(length/2+2)
        const hit=distance(group,[end,y,frontage-(entry+.5)*depth/n+.30],[-sign,0,0])
        assert.ok(hit>2.35 && hit<2.7,name+' side reveal '+hit)
        assert.equal(distance(group,[end,y,-2.6],[-sign,0,0]),Infinity)
      }
    }
    // Both rails sit on the projecting slab, outside the circulation span.
    for(const sign of [-1,1]){
      const rail=distance(group,[sign*length/2,7.99,-2.6],[sign,0,0])
      assert.ok(rail>0 && rail<.42)
    }
    const roof=distance(group,[1,20,rear+3],[0,-1,0])
    assert.ok(roof>6 && roof<7)
    // Cross the two side streets parallel to the new end walls.
    for(const sign of [-1,1])assert.equal(distance(group,[sign*(length/2+2),1.65,3],[0,0,-1]),Infinity)
  }
})
