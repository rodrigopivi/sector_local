import test from 'node:test'
import assert from 'node:assert/strict'
import {getEventListeners} from 'node:events'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {mounts} from '../tasks/evidence/ENG_10/mounts.mjs'

// ENG_10: whoever mounts a scene can give all of it back, also after a failure or in the middle of loading.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/ENG_10/cache-'+process.pid,logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
const {mount}=await load('/src/engine/scenes/mount.ts')
const T=await load('three/webgpu'),P=await load('/src/pedestrians.ts'),V=await load('/src/cities/arequipa/visitor.ts'),M=await load('/src/residents/model.ts')
await server.close()
const tick=()=>new Promise(resolve=>setImmediate(resolve))

/** Something that owns a place in a world and a listener. */
const thing=(world,bus,name)=>scope=>{
  world.add(name)
  scope.defer(()=>world.delete(name))
  bus.addEventListener('visit',()=>{},{signal:scope.signal})
  return {name}
}

test('a scene owns what it made until it is given back, however often that is asked',async()=>{
  const world=new Set(),bus=new EventTarget(),order=[]
  for(let i=0;i<100;i++){
    const one=await mount(async scope=>{
      scope.defer(()=>order.push('first'))
      const made=thing(world,bus,'a')(scope)
      await tick()
      scope.defer(()=>order.push('last'))
      return made
    })
    assert.equal(one.scene.name,'a')
    assert.deepEqual([world.size,getEventListeners(bus,'visit').length],[1,1])
    await Promise.all([one.dispose(),one.dispose()])
    assert.deepEqual([world.size,getEventListeners(bus,'visit').length],[0,0])
    assert.deepEqual(order.splice(0),['last','first'])
  }
})

test('a failed or cancelled building leaves nothing, and its parent forgets it',async()=>{
  const world=new Set(),bus=new EventTarget(),town=new AbortController()
  for(let i=0;i<100;i++){
    await assert.rejects(mount(scope=>{thing(world,bus,'a')(scope);throw Error('no')},town.signal),/no/)
    const gone=await mount(thing(world,bus,'b'),town.signal)
    await gone.dispose()
    const parent=new AbortController(),late=Promise.withResolvers()
    const cancelled=assert.rejects(mount(async scope=>{
      thing(world,bus,'c')(scope)
      await late.promise
      return thing(world,bus,'late')(scope)
    },parent.signal),{name:'AbortError'})
    await tick()
    parent.abort()
    late.resolve()
    await cancelled
    await assert.rejects(mount(thing(world,bus,'d'),parent.signal),{name:'AbortError'})
  }
  assert.deepEqual([world.size,getEventListeners(bus,'visit').length,getEventListeners(town.signal,'abort').length],[0,0,0])
  // What is in use goes with its parent.
  await mount(thing(world,bus,'child'),town.signal)
  assert.equal(world.size,1)
  town.abort()
  await tick()
  assert.equal(world.size,0)
})

// Not the editor or the regions themselves, only that their needs fit.
test('an editor can add, replace, undo and remove one placement beside others (ENG_12)',async()=>{
  const world=new Set(),bus=new EventTarget(),placed=new Map()
  async function place(id,look){
    const next=look&&await mount(thing(world,bus,id+'/'+look)),old=placed.get(id)
    if(next)placed.set(id,next);else placed.delete(id)
    await old?.dispose()
  }
  await place('bench','red');await place('lamp','tall')
  const lamp=placed.get('lamp')
  for(let i=0;i<50;i++){await place('bench','blue');await place('bench','red');await place('bench');await place('bench','red')}
  assert.deepEqual([...world].sort(),['bench/red','lamp/tall'])
  assert.equal(placed.get('lamp'),lamp)
  assert.equal(getEventListeners(bus,'visit').length,2)
})
test('two regions live beside each other, and turning back cancels the one that loads (GEN_22)',async()=>{
  const world=new Set(),bus=new EventTarget(),north=await mount(thing(world,bus,'north'))
  for(let i=0;i<50;i++){
    const turn=new AbortController(),late=Promise.withResolvers()
    const south=assert.rejects(mount(async scope=>{await late.promise;scope.signal.throwIfAborted();return thing(world,bus,'south')(scope)},turn.signal),{name:'AbortError'})
    turn.abort();late.resolve();await south
    assert.deepEqual([...world],['north'])
  }
  const south=await mount(thing(world,bus,'south'))
  assert.equal(world.size,2)
  await north.dispose()
  assert.deepEqual([...world],['south'])
  await south.dispose()
})

test('the residents of the plaza give back materials, places and obstacles on every way out',async t=>{
  const read=path=>new Uint8Array(readFileSync(new URL('../'+path,import.meta.url))).buffer
  t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:async()=>read('content/fixtures/gen41/'+String(url).split('?')[0].split('/').pop())}))
  const sim=P.crowdSimulation({west:false,market:false}),world=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.1,400),player={x:0,y:.055,z:35},blocks=[]
  const own=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()],crowd={...sim,root:new T.Group(),meshes:[{material:own}]}
  let copies=0,made=0
  for(const m of own){const clone=m.clone;m.clone=function(){const c=clone.call(this);copies++;made++;c.addEventListener('dispose',()=>copies--);return c}}
  camera.position.set(0,1.8,39);camera.updateMatrixWorld()
  const visit=(extra={},cast=V.members.slice(0,2))=>V.mountVisitors({scene:world,camera,crowd,data:M.parse(read('src/residents/residents.bin')),reduced:()=>false,compile:async()=>{},obstacles:()=>blocks,...extra},cast)
  const left=()=>[copies,world.children.length,sim.guests.length,blocks.length]
  for(let i=0;i<10;i++){
    const v=await visit()
    await v.complete
    for(let k=0;k<5;k++)v.update(1/60,{...player,z:V.first.z+2,x:V.first.x})
    assert.ok(copies===4&&world.children.length===2&&sim.guests.length>0)
    await v.dispose()
    assert.deepEqual(left(),[0,0,0,0],'used')
    // The last step of the mounting fails, after everything was made.
    await assert.rejects(visit({scene:{add(){throw Error('full')}}}),/full/)
    assert.deepEqual(left(),[0,0,0,0],'failed')
    const early=await visit()
    await new Promise(resolve=>setTimeout(resolve,i))
    await early.dispose()
    assert.deepEqual(left(),[0,0,0,0],'cancelled')
  }
  assert.ok(made>=80)
})

for(const webgl of [false,true])test('missions and residents mounted again and again leave nothing in the game, '+(webgl?'WebGL 2':'WebGPU'),{timeout:600000},async t=>{
  const {backend,errors,cases}=await mounts({webgl,times:5})
  assert.equal(backend,webgl?'WebGL 2':'WebGPU')
  assert.deepEqual(errors,[])
  // Two materials for each of four residents, five times.
  assert.equal(cases['residents, all four'].copied,40)
  assert.ok(cases['M01, shown'].copied>0)
  for(const [name,{before,grew,shapes}] of Object.entries(cases)){
    assert.equal(grew.geometries??0,shapes.raw-shapes.added.length+shapes.removed.length,name)
    assert.deepEqual(grew,{},name+' '+JSON.stringify(shapes))
    assert.deepEqual([before['mission state'],before.guests>0],[0,true],name)
  }
  t.diagnostic(Object.keys(cases).length+' cases')
})
