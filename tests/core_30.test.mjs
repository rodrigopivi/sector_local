import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

// CORE_30: the greeters share the crowd's shaders. While start.ts hides the
// crowd to let WebGL 2 prepare them, a greeter must live on but not be drawn.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/CORE_30/cache-'+process.pid,logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
const T=await load('three/webgpu'),P=await load('/src/pedestrians.ts'),V=await load('/src/cities/arequipa/visitor.ts'),M=await load('/src/residents/model.ts')
await server.close()
const root=new URL('../',import.meta.url),read=path=>new Uint8Array(readFileSync(new URL(path,root))).buffer
const data=M.parse(read('src/residents/residents.bin'))
globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>read('content/fixtures/gen41/'+String(url).split('?')[0].split('/').pop())})

/** The usual start, with the crowd's shaders ready after so many frames. */
async function start(preparing,frames,cast=V.members.slice(0,1)){
  const sim=P.crowdSimulation({west:false,market:false}),group=new T.Group(),world=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.1,400)
  const crowd={...sim,root:group,meshes:[{material:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]}]},player={x:0,y:.055,z:35}
  camera.position.set(0,1.8,39);camera.updateMatrixWorld()
  const visit=await V.mountVisitors({scene:world,camera,crowd,data,reduced:()=>false,compile:async()=>{},obstacles:()=>[]},cast)
  await visit.complete
  const log=[]
  for(let i=0;i<frames;i++){
    group.visible=i>=preparing
    sim.update(1/60,player);visit.update(1/60,player)
    log.push(visit.list.map(v=>{const p=v.actor.root.position;return {drawn:v.actor.root.visible,shown:v.shown,guest:sim.guests.length,at:[p.x,p.z],doing:v.visitor.state.doing}}))
  }
  await visit.dispose()
  return log
}

test('the greeter is there from the first frame and drawn on the frame the shaders are ready',async()=>{
  const log=(await start(90,600)).map(f=>f[0])
  assert.ok(log.every(f=>f.shown && f.guest===1),'present throughout')
  assert.ok(Math.hypot(log[0].at[0]-V.first.x,log[0].at[1]-V.first.z)<.05,'in his place')
  assert.deepEqual(log.map(f=>f.drawn),log.map((_,i)=>i>=90))
})
test('slow shaders change the picture only, never where he walks or when he greets',async()=>{
  const quick=(await start(0,900)).map(f=>f[0]),slow=(await start(200,900)).map(f=>f[0])
  assert.ok(quick.every(f=>f.drawn),'nothing to wait for: drawn at once')
  assert.deepEqual(slow.map(({at,doing})=>[at,doing]),quick.map(({at,doing})=>[at,doing]))
  assert.ok(quick.some(f=>f.doing==='greet'))
})
test('the others who live in the plaza follow the same rule',async()=>{
  const log=await start(60,120,V.members)
  assert.ok(log[0].length===V.members.length)
  assert.ok(log.slice(0,60).every(f=>f.every(o=>!o.drawn)))
  assert.ok(log[60].every(o=>o.drawn===o.shown) && log[60].filter(o=>o.drawn).length>1)
})
