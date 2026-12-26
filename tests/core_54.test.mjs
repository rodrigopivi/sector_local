import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Mesh, MeshBasicMaterial} from 'three/webgpu'
import {prepareTraffic} from '../src/gradualDraws.ts'

test('submit both car materials together and immediately return visibility to traffic',async()=>{
  const car=new Group()
  car.visible=false
  const lenses=new Mesh(undefined,new MeshBasicMaterial({vertexColors:true}))
  const shadow=new Mesh(undefined,new MeshBasicMaterial({transparent:true,depthWrite:false}))
  car.add(lenses,shadow)
  let release
  const work=prepareTraffic(car,parts=>{
    assert.ok(car.visible)
    assert.deepEqual(parts,[lenses,shadow])
    return new Promise(resolve=>{release=resolve})
  })
  assert.equal(car.visible,false)
  car.visible=true
  release()
  await work
  assert.equal(car.visible,true)
})

test('traffic preparation restores the original state even on driver failure',async()=>{
  const car=new Group()
  for(const visible of [true,false]){
    car.visible=visible
    await assert.rejects(prepareTraffic(car,()=>{throw Error('driver')}),/driver/)
    assert.equal(car.visible,visible)
  }
})

test('both baked floor maps match the complete pre-change bytes',async()=>{
  const {createServer}=await import('vite')
  const {createHash}=await import('node:crypto')
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  try{
    const {floorShade}=await server.ssrLoadModule('/src/interiors/cafe.ts')
    const {shopShade}=await server.ssrLoadModule('/src/interiors/shop.ts')
    const digest=map=>createHash('sha256').update(map.image.data).digest('hex')
    assert.equal(digest(floorShade()),'383d58b989b23daaf7a3f217824b5db13cba216cf927d084829ff215fbee1c7f')
    assert.equal(digest(shopShade()),'b88f01b7d67abde120117fcd585325b70bbdfd2ed1bee0c3634b6f3fbe4b092d')
  }finally{await server.close()}
})
