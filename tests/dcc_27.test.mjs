// DCC_27 • The Blender Cathedral in the square. The checks the old outside had to pass, on the new one with its nave.
import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {MeshStandardMaterial,Mesh,Raycaster,Texture,Vector3} from 'three/webgpu'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=p=>server.ssrLoadModule(p)
const {named}=await load('/src/cathedralModel/cathedral.ts'),{unpack}=await load('/src/cathedralModel/packed.ts')
const {basilica}=await load('/src/cathedralModel/basilica.ts'),{cathedral:frame}=await load('/src/traversal.ts'),{cathedralPaving}=await load('/src/terraces.ts'),{cathedralLift,basilicaSteps}=await load('/src/elevations.ts')
const {root}=basilica(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}),unpack(named,new Uint8Array(gunzipSync(readFileSync('src/cathedralModel/cathedral.bin'))).buffer))
root.updateMatrixWorld(true)
const hits=(from,to,far=Infinity,list=[root])=>new Raycaster(new Vector3(...from),new Vector3(...to),0,far).intersectObjects(list,true)
const clear=(from,to,far)=>{const h=hits(from,to,far);assert.equal(h.length,0,`from ${from} at ${h[0]?.point.toArray()}`)}

test('one nave stands inside, and the three ways in are clear from both sides',()=>{
  assert.equal(root.children.filter(o=>o.name==='Nave').length,1)
  for(const x of [-38,0,38])for(const dx of [-.9,0,.9])for(const y of [.52,1.65,2.33]){
    clear([x+dx,y,16],[0,0,-1],20);clear([x+dx,y,-4],[0,0,1],20)
  }
})
test('gates close the side arches where the player meets them',()=>{
  for(const s of [-1,1])for(const z of [4,6,7.65,9,11]){
    assert.ok(hits([s*51,1.95,z],[-s,0,0],10).some(h=>Math.abs(h.distance-5.4)<.3),`${s} ${z}`)
    clear([s*51,3.4,z],[-s,0,0],10)
  }
})
test('the floor stays under the platform and the end footings reach the square',()=>{
  root.position.y=cathedralLift;root.updateMatrixWorld(true)
  const deck=basilicaSteps[0],tread=new Mesh(cathedralPaving())
  for(const x of [-30,-5,20,41])for(const z of [2,8,14.9])
    assert.equal(hits([x,3,z],[0,-1,0],Infinity,[root,tread]).filter(h=>Math.abs(h.point.y-deck.top)<.004).length,1,`${x},${z}`)
  // The footings have no underside, so look at their faces just above the square.
  for(const s of [-1,1])for(const z of [1.6,13.7]){
    const hit=hits([s*51,.03,z],[-s,0,0],10)[0]
    assert.ok(hit&&hit.distance<3.5,`${s},${z}: ${hit?.distance}`)
  }
  root.position.y=0;root.updateMatrixWorld(true)
})
test('the game always uses it',()=>{
  const plaza=readFileSync(new URL('../src/plaza.ts',import.meta.url),'utf8')
  assert.match(plaza,/const basilica=newBasilica\(sillar,parts\)/)
  assert.doesNotMatch(plaza,/get\('cathedral'\)|\.\/cathedral'/)
  assert.ok(frame.length>92&&frame.length<93)
})

test('nothing of the nave comes out through the front',async()=>{
  const {buildNave}=await server.ssrLoadModule('/src/nave.ts'),nave=buildNave();nave.updateMatrixWorld(true)
  let worst=-9
  nave.traverse(m=>{
    if(!m.isMesh)return
    const p=m.geometry.attributes.position,v=m.position.clone()
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);if(v.y>1)worst=Math.max(worst,v.z)}
  })
  assert.ok(worst<-.5,`${worst}`)
})
