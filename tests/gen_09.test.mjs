import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {PerspectiveCamera,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_09/test-cache'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {conversation}=await load('generative/camera/pilot')
const {marketFloor}=await load('mercaderes/route')
const {validatePack}=await load('generative/validate')
const {resolvePack}=await load('generative/resolve')
const {collisionLayout}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
await server.close()

const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const fixture=read('content/fixtures/gen31/mercaderes')
const shot=read('content/pilot/camera')
assert.deepEqual(shot,fixture.records.find(r=>r.kind==='camera'))
const text=JSON.stringify({...fixture,records:fixture.records.map(r=>r.id===shot.id?shot:r)})
const pack=validatePack(text,read('content/fixtures/gen03/cities')[0])
const resolve=scenario=>resolvePack(pack,{families:read('content/fixtures/gen04/families'),ground:marketFloor,scenario})
const city=collisionLayout(portalDimensions.bays,portalDimensions.floor).blocks
const scene=resolve(),feet={x:120.877,y:-.01,z:-69.506}
function setup({blocks=city,reducedMotion=false,aspect=1.6,data=scene}={}){
  const c=new PerspectiveCamera(56,aspect,.25,42000)
  c.position.set(120.68,1.9,-66.05)
  c.lookAt(120.95,1.57,-70.804)
  c.zoom=1.1
  c.updateProjectionMatrix()
  let state={cursor:'locked',moving:true,focus:'canvas'},released=0
  const controls={reducedMotion,suspend(){
    const saved=state
    state={cursor:'free',moving:false,focus:'dialogue'}
    return ()=>{state=saved;released++}
  }}
  const snapshot=()=>[...c.position,...c.quaternion,c.zoom,c.fov,...c.projectionMatrix.elements,state]
  const original=snapshot()
  const start=()=>conversation(c,data,blocks,controls)
  const adapter=start()
  function restored(n=1){
    assert.deepEqual(snapshot(),original)
    assert.equal(released,n)
  }
  return {c,start,adapter,snapshot,restored}
}
const close=(a,b,e=.001)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
function centered(c,g){
  const v=new Vector3(g.x,g.y,g.z).project(c)
  close(v.x,0);close(v.y,0)
  assert.ok(Math.abs(v.z)<1)
  const pitch=Math.asin(c.getWorldDirection(new Vector3()).y)
  assert.ok(pitch>=-.95&&pitch<=.235)
}
for(const aspect of [16/9,9/16,1.6])test('real city clearance and GEN_02 framing at '+aspect,()=>{
  const {adapter:a,c,restored}=setup({aspect})
  assert.ok(a.update(.2,feet,a.gaze))
  close(c.fov,56.5)
  assert.ok(a.update(.2,feet,a.gaze))
  close(c.position.x,121.246,.002);close(c.position.y,1.61);close(c.position.z,-68.584,.002)
  centered(c,a.gaze)
  close(c.fov,57)
  const moved={...a.gaze,x:a.gaze.x+.3}
  assert.ok(a.update(.02,feet,moved))
  centered(c,moved)
  a.complete()
  restored()
})

const obstacle=(x,z)=>({x,z,w:.025,d:.025,top:3,c:1,s:0})
test('right and left obstructions, near plane padding, blocked blend and follow fallback',()=>{
  const left=obstacle(120.4,-68.63),right=obstacle(121.246,-68.584)
  for(const [b,sign] of [[left,1],[right,-1],[obstacle(121.55,-68.584),-1]]){
    const {adapter:a,c}=setup({blocks:[b]})
    assert.ok(a.update(.4,feet,a.gaze))
    assert.equal(Math.sign(c.position.x-feet.x),sign)
    a.abort()
  }
  for(const blocks of [[left,right],[obstacle(120.68,-66.6)]]){
    const {adapter:a,restored}=setup({blocks})
    assert.equal(a.update(.4,feet,a.gaze),false)
    restored()
  }
})
test('exclusive ownership, pause and resume, skip, abort, completion and target loss',()=>{
  for(const end of ['skip','abort','complete','lost','wrong','pitch']){
    const {adapter:a,snapshot,restored,start}=setup()
    assert.equal(start(),null)
    assert.ok(a.update(.12,feet,a.gaze))
    const mid=snapshot()
    a.pause();a.pause()
    restored()
    assert.equal(a.update(.5,feet,a.gaze),false)
    assert.ok(a.resume())
    assert.ok(a.update(0,feet,a.gaze))
    assert.deepEqual(snapshot(),mid)
    if(end==='lost')a.update(0,feet,null)
    else if(end==='wrong')a.update(0,feet,{...a.gaze,id:'other'})
    else if(end==='pitch')a.update(0,feet,{...a.gaze,y:10})
    else a[end]()
    assert.equal(a.resume(),false)
    restored(2)
    a.abort()
    restored(2)
  }
})
test('reduced motion and zero-duration scenario cut immediately, missing anchor never takes input',()=>{
  for(const options of [{reducedMotion:true},{data:resolve(read('content/fixtures/gen04/scenario'))}]){
    const {adapter:a,c,snapshot}=setup(options)
    assert.ok(a.update(0,feet,a.gaze))
    close(c.fov,options.data?52:57)
    centered(c,a.gaze)
    const cut=snapshot()
    a.update(.2,feet,a.gaze)
    assert.deepEqual(snapshot(),cut)
    a.abort()
  }
  const {adapter,restored}=setup({data:{...scene,anchors:[]}})
  assert.equal(adapter,null)
  restored(0)
})

test('temporary vehicle footprints also obstruct near-plane corners after takeover',()=>{
  const blocks=[]
  const {adapter:a,restored}=setup({blocks})
  assert.ok(a.update(.4,feet,a.gaze))
  blocks.push(obstacle(121.55,-68.584))
  assert.equal(a.update(.01,feet,a.gaze),false)
  restored()
})
