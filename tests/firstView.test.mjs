import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {
  BoxGeometry, Color, DirectionalLight, DynamicDrawUsage, Group, InstancedMesh,
  Matrix4, MeshBasicMaterial, PerspectiveCamera, WebGLCoordinateSystem, WebGPUCoordinateSystem,
} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {shareInstances}=await server.ssrLoadModule('/src/shaderText.ts')
const {PlazaShadows}=await server.ssrLoadModule('/src/lighting.ts')
await server.close()

test('shared text changes neither live instances nor bounds or colors',()=>{
  const group=new Group()
  const mesh=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),3)
  group.add(mesh)
  const matrix=new Matrix4().makeTranslation(16,4,-5)
  mesh.setMatrixAt(2,matrix)
  mesh.setColorAt(2,new Color(0xff0088))
  const colors=mesh.instanceColor
  mesh.count=2 // Temporarily trimmed. The tail must survive.
  mesh.computeBoundingBox()
  const bounds=mesh.boundingBox.clone()
  const shape=mesh.geometry
  assert.equal(shareInstances(group),1)
  assert.equal(mesh.count,2)
  assert.notEqual(mesh.geometry,shape)
  assert.equal(mesh.geometry.attributes.position,shape.attributes.position)
  assert.equal(mesh.geometry.attributes.instanceW.data.array,mesh.instanceMatrix.array)
  assert.equal(mesh.instanceColor,colors)
  mesh.computeBoundingBox()
  assert.ok(mesh.boundingBox.equals(bounds))
  mesh.count=3
  const read=new Matrix4()
  mesh.getMatrixAt(2,read)
  assert.ok(matrix.equals(read))
  assert.equal(shareInstances(group),0)
  // A changed transform reaches the graphics chip, and another shape takes the mesh out of the group.
  const {version}=mesh.geometry.attributes.instanceX.data
  mesh.instanceMatrix.needsUpdate=true
  assert.equal(mesh.geometry.attributes.instanceX.data.version,version+1)
  assert.equal(mesh.uuid,'instances')
  mesh.geometry=shape
  assert.notEqual(mesh.uuid,'instances')
})

test('moving and empty batches stay as they are',()=>{
  for(const count of [0,10]){
    const mesh=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),count)
    if(count===10)mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    const original=mesh.geometry
    assert.equal(shareInstances(mesh),0)
    assert.equal(mesh.geometry,original)
  }
})

for(const coordinateSystem of [WebGLCoordinateSystem,WebGPUCoordinateSystem]){
  test('one shadow graph per sun with live camera splits on '+coordinateSystem,()=>{
    const camera=new PerspectiveCamera(55,1,.1,500)
    camera.coordinateSystem=coordinateSystem
    const builder={camera,renderer:{coordinateSystem}}
    const create=()=>{
      const sun=new PlazaShadows(new DirectionalLight(),{cascades:3,maxFar:185})
      sun.fade=true
      return sun
    }
    const sun=create(),graph=sun.setup(builder)
    assert.ok(graph)
    assert.notEqual(create().setup(builder),graph)
    const before=sun.breaks.slice()
    camera.far=100
    sun.updateFrustums()
    assert.notDeepEqual(sun.breaks,before)
    assert.equal(sun.setup({...builder}),graph)
    assert.equal(sun.lights.length,3)
  })
}
