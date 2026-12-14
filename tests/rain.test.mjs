import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import { Mesh, MeshStandardNodeMaterial, Scene, Texture } from 'three/webgpu'

const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))

test('rain stays clear of every portal and restores dry surfaces without reinitialization',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain,clearance}=await server.ssrLoadModule('/src/rain.ts')
  for(const [name,[[x,z],[u,v]]] of Object.entries(fronts)){
    const L=Math.hypot(u-x,v-z)
    const sign=x*v-z*u>0?1:-1
    const nx=(z-v)*sign/L,nz=(u-x)*sign/L
    const entries=name==='Cathedral'?[-38,0,38]:Array.from({length:15},(_,i)=>(i-7)*L/15)
    for(const offset of entries){
      const distance=d=>clearance((x+u)/2+offset*nz+d*nx,(z+v)/2-offset*nx+d*nz)
      for(const d of [-5,-1,0,.6])assert.ok(distance(d)<0,name+' canopy '+offset)
      assert.ok(distance(3)>1,name+' exterior '+offset)
    }
  }
  const scene=new Scene()
  const stone=()=>new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const dry=stone(),road=stone(),inside=stone()
  const paving=new Mesh(undefined,dry),street=new Mesh(undefined,road),nave=new Mesh(undefined,inside)
  scene.add(paving,street,nave)
  const weather=createRain(scene,dry,street,true)
  const drops=scene.getObjectByName('Lluvia')
  assert.ok(!drops.visible)
  const pos=drops.geometry.getAttribute('position')
  assert.ok(pos.count>1000)
  for(let i=0;i<pos.count;i+=2){
    const x=pos.getX(i),z=pos.getZ(i)
    assert.ok(clearance(x,z)>0)
    assert.ok(clearance(x-.06*16.2,z+.016*16.2)>0)
  }
  const count=scene.children.length
  for(let i=0;i<3;i++){
    weather.enable(true)
    assert.equal(nave.material,inside)
    assert.notEqual(paving.material,dry)
    assert.equal(paving.material.normalMap,dry.normalMap)
    assert.ok(drops.visible)
    weather.enable(false)
    assert.equal(paving.material,dry)
    assert.equal(street.material,road)
    assert.equal(scene.children.length,count)
    assert.ok(!drops.visible)
  }
})
