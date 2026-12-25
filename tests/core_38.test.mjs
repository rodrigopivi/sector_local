import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {PerspectiveCamera} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
after(()=>server.close())
const P=await server.ssrLoadModule('/src/pedestrians.ts'),M=await server.ssrLoadModule('/src/residents/model.ts')
const file=readFileSync('src/residents/residents.bin'),data=M.parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
const keep={make:140,drop:170}
const camera=(x,z,yaw=0)=>{const c=new PerspectiveCamera(60,16/9,.1,900);c.position.set(x,1.7,z);c.rotation.y=yaw;c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();return c}
const crowd=o=>P.pedestrians({west:true,market:true,data,keep,...o})
const away=(c,i,p)=>Math.hypot(c.people[i].x-p.x,c.people[i].y-1.7,c.people[i].z-p.z)
const settle=(c,cam)=>{for(let k=0;k<200;k++)c.update(0,{x:cam.position.x,z:cam.position.z},cam)}
const near=c=>c.meshes.filter(Boolean).length
const bytes=g=>[g.index,...Object.values(g.attributes)].map(a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength).toString('base64')).join()

test('only those near the player have a body, and they get it back unchanged',t=>{
  const dropped=[],c=crowd({onDrop:g=>dropped.push(g)});t.after(()=>c.dispose())
  const here=camera(0,35),there=camera(-176,-300)
  settle(c,here)
  assert.ok(c.ready&&near(c)<80,`${near(c)} bodies`)
  c.people.forEach((p,i)=>{if(away(c,i,here.position)<keep.make)assert.ok(c.meshes[i],'nobody at '+i)})
  const first=c.meshes.findIndex((m,i)=>m&&away(c,i,there.position)>keep.drop),was=bytes(c.meshes[first].geometry)
  const total=new Set(c.meshes.filter(Boolean))
  settle(c,there)
  assert.equal(c.meshes[first],undefined);assert.equal(c.rigs[first],undefined)
  assert.ok(dropped.length>5)
  c.people.forEach((p,i)=>{assert.ok(!c.meshes[i]||away(c,i,there.position)<=keep.drop)})
  settle(c,here)
  assert.equal(bytes(c.meshes[first].geometry),was)
  // The meshes are used again, not replaced.
  assert.ok(c.meshes.filter(Boolean).filter(m=>total.has(m)).length>total.size*.8)
  assert.equal(c.root.children.filter(o=>o.name==='resident').length,near(c))
  for(const [i,m] of c.meshes.entries())if(m){assert.equal(m.children[0],c.rigs[i].root);assert.deepEqual(m.skeleton.bones,c.rigs[i].bones)}
})
test('a person with a used mesh stands exactly as with a new one',t=>{
  const a=crowd(),b=crowd({keep:undefined});t.after(()=>{a.dispose();b.dispose()})
  const here=camera(0,35),there=camera(8,-250)
  for(const c of [a,b]){settle(c,here);settle(c,there);for(let k=0;k<30;k++)c.update(1/60,{x:8,z:-250},there)}
  let seen=0
  for(const [i,m] of a.meshes.entries())if(m?.visible){
    // Those out of view hold an older pose until they are seen.
    const o=b.meshes[i];seen++
    assert.equal(bytes(m.geometry),bytes(o.geometry))
    for(const k of [m,o]){k.updateMatrixWorld(true);k.skeleton.update()}
    const worst=Math.max(...m.skeleton.boneMatrices.map((v,j)=>Math.abs(v-o.skeleton.boneMatrices[j])))
    assert.ok(worst<1e-5,`${i} ${worst} ${JSON.stringify([a.people[i].role,!!a.people[i].talk,!!a.people[i].pushchair])}`)
  }
  assert.ok(seen>3,`${seen} seen`)
})
test('nobody is missing in view on a fast ride, one body at a time',t=>{
  const c=crowd();t.after(()=>c.dispose())
  const at=camera(8,-60);settle(c,at)
  for(let z=-60;z>-430;z-=9/60){
    const cam=camera(8,z);c.update(1/60,{x:8,z},cam)
    if(Math.round(-z*20)%40===0)c.people.forEach((p,i)=>{if(!p.gone&&away(c,i,cam.position)<112)assert.ok(c.meshes[i],`${i} at ${z}`)})
  }
})
test('people leave and return without a body in between',t=>{
  const c=crowd();t.after(()=>c.dispose())
  const here=camera(0,35);settle(c,here)
  c.evacuate();for(let k=0;k<200;k++)c.update(1/30,{x:0,z:35},here)
  c.restore();settle(c,here)
  c.people.forEach((p,i)=>{if(away(c,i,here.position)<keep.make)assert.ok(c.meshes[i])})
})
test('the look of the crowd can be borrowed where nobody is near',async t=>{
  const {sharedFrom}=await server.ssrLoadModule('/src/residents/resident.ts'),c=crowd();t.after(()=>c.dispose())
  settle(c,camera(3000,3000))
  assert.equal(near(c),0)
  assert.deepEqual(sharedFrom(c,data).materials,c.materials)
})
