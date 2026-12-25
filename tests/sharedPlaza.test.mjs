import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Group,MeshStandardMaterial,Texture,Raycaster,Vector3,Matrix4} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {district,gardenLevel}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
const {buildDistrict}=await server.ssrLoadModule('/src/sanFrancisco/route.ts')
const {broadleaf}=await server.ssrLoadModule('/src/broadleaf.ts')
await server.close()
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const plantTrees=broadleaf(new MeshStandardMaterial(),new MeshStandardMaterial(),new MeshStandardMaterial())
const {group}=buildDistrict({layout:district,stone,plantTrees})
group.updateMatrixWorld()

test('each San Francisco block shares textured sillar, joinery, metal and glazing across both faces',()=>{
  const blocks=group.getObjectByName('San Francisco frontages').children
  const faces=blocks.filter(m=>m.geometry.getAttribute('stoneFinish'))
  const panes=blocks.filter(m=>m.geometry.getAttribute('paneInfo'))
  assert.equal(faces.length,3)
  assert.equal(panes.length,3)
  assert.equal(stone.vertexColors,false)
  for(const block of faces){
    assert.equal(block.material,faces[0].material)
    for(const key of ['map','normalMap','roughnessMap'])assert.equal(block.material[key],stone[key])
    const finish=block.geometry.getAttribute('stoneFinish')
    const tags=new Set()
    for(let i=3;i<finish.array.length;i+=4)tags.add(finish.array[i])
    assert.ok(tags.has(128))
    assert.ok(tags.has(192)||tags.has(224))
  }
  for(const f of district.frontages){
    const mesh=group.getObjectByName(f.leg)
    const side=f.side==='left'?-1:1
    for(let z=f.from-.2;z>f.to;z-=.41){
      const x=district.section(z).edges[side<0?0:3]
      const ray=new Raycaster(new Vector3(x-side*2,1.65,z),new Vector3(side,0,0),0,2.5)
      assert.ok(ray.intersectObject(mesh).length, f.id+' gap at '+z)
    }
  }
})

test('park shares plaza tree resources with independent transforms and ground heights',()=>{
  const plaza=new Group()
  plantTrees(plaza,[{x:0,y:.23,z:1}])
  const trees=group.getObjectByName('Plaza San Francisco').children.filter(m=>m.name==='Broadleaf')
  assert.equal(trees.length,3)
  for(const [i,m] of trees.entries()){
    assert.equal(m.geometry,plaza.children[i].geometry)
    assert.equal(m.material,plaza.children[i].material)
    assert.notEqual(m.instanceMatrix,plaza.children[i].instanceMatrix)
    assert.equal(m.count,12)
    for(let j=0;j<m.count;j++){
      const transform=new Matrix4()
      m.getMatrixAt(j,transform)
      const {x,y,z}=new Vector3().setFromMatrixPosition(transform)
      // ENV_44: trunks stand on the turf inside the 28 cm sillar kerb.
      assert.ok(Math.abs(y-gardenLevel-.24)<1e-6)
      assert.ok([15,34].some(a=>Math.abs(x-a)<1))
      assert.ok([-449,-462,-475].some(b=>Math.abs(z-b)<2))
      const trunk=new Matrix4()
      trees[0].getMatrixAt(j,trunk)
      assert.deepEqual(transform.elements,trunk.elements)
    }
  }
})
