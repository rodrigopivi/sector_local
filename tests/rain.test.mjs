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

test('the mirror stays active through each doorway and drops out behind solid walls',async()=>{
  const {pavingVisibility}=await import('../src/rainVisibility.ts')
  const {Matrix4,PerspectiveCamera,Vector3,WebGPUCoordinateSystem}=await import('three/webgpu')
  const frame=new Matrix4().makeRotationY(-.026).setPosition(6,0,-72.3)
  const visible=pavingVisibility(frame)
  const camera=new PerspectiveCamera(56,16/9,.25,42000)
  const check=(from,to)=>{
    camera.position.set(...from).applyMatrix4(frame)
    camera.lookAt(new Vector3(...to).applyMatrix4(frame))
    camera.updateMatrixWorld()
    return visible(camera)
  }
  for(const aspect of [16/9,9/16,2.4]){
    camera.aspect=aspect
    camera.coordinateSystem=WebGPUCoordinateSystem
    camera.updateProjectionMatrix()
    for(const x of [-38,0,38]){
      for(const z of [-22,-12,-6,-3.01,-3,-1,1,5]){
        for(const dx of [-1.5,0,1.5]){
          assert.ok(check([x+dx,2.08,z],[x,.055,15]),[aspect,x,z,dx].join())
        }
      }
    }
    assert.ok(!check([0,2,-12],[0,1,-20]))
    assert.ok(check([0,2,-12],[0,1,20]))
    assert.ok(check([0,2,-2.9],[0,1,-20]))
    assert.ok(check([0,8,-12],[0,1,-20]))
    assert.ok(check([0,1.65,10],[0,1,-20]))
  }
  camera.aspect=16/9
  camera.updateProjectionMatrix()
  assert.ok(!check([-29,2.08,-12],[25,10,-12]))
  assert.ok(!check([-26,2.08,-12],[-41,7.35,-12]))
  // A diagonal view out of a side door must survive even off the centerline.
  assert.ok(check([-30,2.08,-12],[-39,.12,1]))
})
