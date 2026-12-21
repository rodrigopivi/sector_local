import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {assemble,packages} from '../tools/generative/packagePilot.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_12/tests',logLevel:'error'})
const {plan,pilot}=await server.ssrLoadModule('/src/generative/pilot.ts')
const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts')
const {portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
const {parse}=await server.ssrLoadModule('/src/residents/model.ts')
const T=await server.ssrLoadModule('three/webgpu')
await server.close()
const text=name=>readFileSync('public/pilot/'+name+'/pack.json','utf8')

test('six records compile reproducibly and the published manifests are current',()=>{
  assert.deepEqual(assemble(),JSON.parse(text('mercaderes')))
  for(const [name,files] of Object.entries(packages()))
    for(const [path,value] of files)assert.equal(readFileSync('public/pilot/'+name+'/'+path,'utf8'),value)
})
test('night uses the same ledger revision and changed clothes, Portales changes five authored details',()=>{
  const day=plan(text('mercaderes')),night=plan(text('night')),alt=plan(text('portales'))
  assert.equal(day.pack.contentVersion,night.pack.contentVersion)
  assert.equal(day.keeper.outfit.resource,'keeper.standard')
  assert.equal(night.keeper.outfit.resource,'keeper.market')
  assert.equal(alt.keeper.outfit.resource,'keeper.market')
  assert.notEqual(day.shop.stock.seed,alt.shop.stock.seed)
  for(const [kind,k] of [['bicycle','paint'],['camera','fovDegrees'],['dialogue','lines']]){
    const get=p=>p.pack.records.find(r=>r.kind===kind)[k]
    assert.notDeepEqual(get(day),get(alt))
  }
  assert.deepEqual(day.shop.counter,alt.shop.counter)
})
test('reject invalid content and unregistered names before loading actors',async()=>{
  await assert.rejects(pilot('../other',false),/Unknown pilot/)
  assert.throws(()=>plan(text('mercaderes').replace('keeper.standard','not.installed')))
  assert.throws(()=>plan(text('mercaderes').replace('"seed":33','"seed":33,"seed":23')))
  assert.throws(()=>plan(text('mercaderes').replaceAll('talk.keeper','other.dialogue')))
})
test('ten mounts share the atlas, keep two solid footprints and release without growth, including failed compilation',async t=>{
  const data=parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
  const materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
  const crowd={root:new T.Group(),meshes:[{material:materials}],blocks:[]}
  const scene=new T.Scene(), camera=new T.PerspectiveCamera()
  const base=scene.children.length
  const player=createTraversal(portalDimensions.bays,portalDimensions.floor)
  const n=player.blocks.length
  let installed,disposed=0
  const walk={install(e){
    assert.equal(installed,undefined)
    installed=e
    player.setObstacles(e.obstacles)
    return ()=>{installed=undefined;player.setObstacles([])}
  }}
  for(const m of materials)m.addEventListener('dispose',()=>disposed++)
  t.mock.method(globalThis,'fetch',async()=>new Response(text('mercaderes')))
  globalThis.window=new EventTarget()
  t.after(()=>{delete globalThis.window})
  for(let i=0;i<=10;i++){
    const p=await pilot('mercaderes',false)
    p.onShared(data)
    const pending=p.mount({scene,camera,walk,crowd,reduced:()=>false,compile:async parts=>{
      assert.equal(parts.filter(m=>m.isSkinnedMesh).length,1)
      assert.equal(parts.filter(m=>m.name==='bike.pilot').length,1)
      if(i===10)throw Error('compile failed')
    }})
    if(i===10)await assert.rejects(pending,/compile failed/)
    else{
      const sceneSession=await pending
      assert.equal(scene.children.length,base+1)
      const keeper=installed.obstacles[0]
      assert.ok(Math.abs(installed.spawn.x-keeper.x)>.75,'keeper visible beside the player at spawn')
      assert.ok(Math.abs(installed.spawn.x-keeper.x)<1.5,'straight walk still reaches the greeting')
      assert.equal(player.blocks.length,n+2)
      assert.deepEqual(crowd.blocks,installed.obstacles)
      await sceneSession.dispose()
      await sceneSession.dispose()
    }
    assert.equal(disposed,0)
    assert.equal(scene.children.length,base)
    assert.equal(player.blocks.length,n)
    assert.equal(crowd.blocks.length,0)
  }
})
