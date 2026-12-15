import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Mesh,MeshStandardNodeMaterial,Scene,Texture} from 'three/webgpu'

test('street KTX2 maps have aligned mip chains and color transfer functions',()=>{
  let bytes=0
  for(const key of ['diff','nor_gl','arm']){
    const path='assets/runtime/scenery/'+key
    const data=readFileSync(path+'.ktx2')
    assert.equal(data.subarray(0,12).toString('hex'),'ab4b5458203230bb0d0a1a0a')
    assert.equal(data.readUInt32LE(20),1024)
    assert.equal(data.readUInt32LE(24),1024)
    assert.equal(data.readUInt32LE(40),11)
    const dfd=data.readUInt32LE(48)
    assert.equal(data[dfd+14],key==='diff'?2:1)
    for(let i=0;i<11;i++){
      const offset=Number(data.readBigUInt64LE(80+i*24))
      const length=Number(data.readBigUInt64LE(88+i*24))
      assert.ok(length>0 && offset+length<=data.length)
    }
    bytes+=readFileSync(path+'.jpg').length
  }
  assert.ok(bytes<500000)
})

test('detail arriving in rain replaces both road materials without clearing the weather',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain}=await server.ssrLoadModule('/src/rain.ts')
  const stone=()=>new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const scene=new Scene(),old=stone(),street=new Mesh(undefined,old),next=stone()
  scene.add(street)
  const rain=createRain(scene,stone(),street,false)
  rain.enable(true)
  rain.replaceRoad(next)
  assert.notEqual(street.material,next)
  assert.equal(street.material.map,next.map)
  assert.equal(street.material.roughnessMap,next.roughnessMap)
  assert.ok(scene.getObjectByName('Lluvia').visible)
  rain.enable(false)
  assert.equal(street.material,next)
})
