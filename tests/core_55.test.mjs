import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,PerspectiveCamera,Scene} from 'three/webgpu'
import {createServer} from 'vite'

// CORE_55: after a room, every street is as it was, also those without a rule of their own in blocks.ts.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule(p)
const {hideDistant}=await load('/src/interiors/distant.ts')
const {cafeGlow,enter}=await load('/src/interiors/shelter.ts')
const {shopGlow}=await load('/src/interiors/shop.ts')
const {blocks,sight}=await load('/src/blocks.ts')
await server.close()

const names=['Calle Mercaderes','Calle San Francisco','Calle Santa Catalina','Moral · Ugarte · Zela','Calle Jerusalén','Calle General Morán',
  'Calle Puente Grau','Calle Puente Grau oeste','Río Chili','Puente Bolognesi','Calle Simón Bolívar','Jardines','Flores','Piloto norte']
function city(){
  const scene=new Scene(),camera=new PerspectiveCamera(),groups=names.map(name=>Object.assign(new Object3D(),{name}))
  scene.add(...groups)
  const pieces=sight(scene)
  scene.onBeforeRender=()=>pieces.apply(camera.position)
  hideDistant(scene,camera,()=>false,groups[0],groups.slice(1,11))
  return {look(x,y,z){camera.position.set(x,y,z);scene.onBeforeRender();return groups.filter(o=>o.visible).map(o=>o.name)}}
}
const inside=({site,left,right,far,near})=>{
  const u=(left+right)/2,v=(far+near)/2,c=Math.cos(site.yaw),s=Math.sin(site.yaw)
  return [site.x+c*u+s*v,2,site.z-s*u+c*v]
}
const places=[[-275,2,-311],[-178,2,-430],[-57,2,-300],[0,2,30],[67,2,-250],[200,2,-300],[60,2,60],[0,40,0]]

test('every street is back after the cafe and after the shop',()=>{
  const {look}=city(),before=places.map(p=>look(...p))
  // The case that was lost: streets that no rule brings back.
  const ruled=new Set(blocks.map(b=>b.name)),free=names.filter(n=>!ruled.has(n))
  assert.ok(free.includes('Calle Simón Bolívar')&&free.length>=4,free.join())
  for(const n of free)assert.ok(before.every(seen=>seen.includes(n)),n)
  for(const glow of [cafeGlow,shopGlow]){
    enter(glow)
    const seen=look(...inside(glow))
    for(const n of names.slice(1,11))assert.ok(!seen.includes(n),n+' is left out inside')
    assert.deepEqual(look(...inside(glow)),seen,'a second frame inside is the same')
    // Rules decide again at once, so what they hide is hidden too.
    assert.deepEqual(places.map(p=>look(...p)),before)
  }
  enter(cafeGlow)
})
