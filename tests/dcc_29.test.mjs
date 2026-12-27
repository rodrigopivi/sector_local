import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Box3,Raycaster,Vector3} from 'three/webgpu'

const raw=readFileSync(new URL('../src/cathedralModel/nave.json',import.meta.url))
const parts=JSON.parse(raw)
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {buildNave}=await server.ssrLoadModule('/src/nave.ts')
const {pendants}=await server.ssrLoadModule('/src/naveMaterials.ts')
const nave=buildNave()
nave.updateMatrixWorld()
const meshes=nave.children.filter(o=>o.isMesh)
const [stone,wood,floor,organ]=meshes

test('all four nave finishes are indexed copies of the Blender meshes',()=>{
  assert.equal(meshes.length,4)
  let triangles=0,bytes=0
  for(const [batch,{geometry:g}] of meshes.entries()){
    let vertices=0,indices=0
    for(const p of parts.filter(p=>p.batch===batch)){
      const corners=Buffer.from(p.corners,'base64'),index=Buffer.from(p.index,'base64')
      assert.equal(corners.length%15,0)
      assert.equal(index.length%6,0)
      assert.ok(p.places.length>0&&p.places.length%3===0&&p.places.every(Number.isSafeInteger))
      for(let i=0;i<index.length;i+=2)assert.ok(index.readUInt16LE(i)<corners.length/15)
      vertices+=corners.length/15*(p.places.length/3)
      indices+=index.length/2*(p.places.length/3)
    }
    assert.equal(g.attributes.position.count,vertices)
    assert.equal(g.index.count,indices)
    assert.ok(vertices>0)
    triangles+=indices/3
    for(const a of [g.index,...Object.values(g.attributes)])bytes+=a.array.byteLength
  }
  assert.ok(parts.every(p=>Number.isInteger(p.batch)&&p.batch>=0&&p.batch<4))
  assert.ok(triangles<=320000&&bytes<15000000&&raw.length<1500000)
})

test('the interior fits the standing exterior and keeps pew seats and pendant reflections aligned',()=>{
  const {min,max}=new Box3().setFromObject(nave)
  assert.ok(min.x>=-46.2&&max.x<=46.2&&min.z>=-24.55&&max.z<=0&&max.y<18.15)
  const down=(mesh,x,z,y)=>new Raycaster(new Vector3(x,y,z-12),new Vector3(0,-1,0))
    .intersectObject(mesh)[0]?.point.y
  for(const [i,z] of [[-9,2.4],[5,-3.1],[12,3.2]])
    assert.ok(Math.abs(down(wood,i*1.14+.05,z,1.2)-.98)<.001)
  for(let x=-pendants.limit;x<=pendants.limit;x+=pendants.pitch){
    assert.ok(Math.abs(down(stone,x,0,pendants.height+.32)-pendants.height-.295)<.001)
  }
  assert.ok(Math.abs(down(floor,.5,.5,1)-.43)<.001)
  assert.ok(down(stone,32,0,2.6)>2.45,'altar table')
  assert.ok(new Box3().setFromObject(organ).max.x< -39,'organ pipes at opposite end')
})
