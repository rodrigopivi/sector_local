import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {BufferAttribute,BufferGeometry,Group,Mesh,MeshBasicMaterial} from 'three/webgpu'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {plan,sectors,streamSectors}=await vite.ssrLoadModule('/src/sectors.ts')
const {blocks}=await vite.ssrLoadModule('/src/blocks.ts')
const part=(sector,x,hidden)=>({sector,box:{min:{x,z:0},max:{x:x+10,z:10}},bytes:10,resident:true,drawn:0,hidden})
const still={x:0,z:0}

test('every piece of the city can give its memory back',()=>{
  for(const b of blocks)assert.ok(sectors[b.name],b.name)
  assert.equal(sectors['Moral oeste stone'],sectors['Moral oeste signs'])
  assert.notEqual(sectors['Moral oeste stone'],sectors['Moral stone'])
})
test('hidden pieces go before those that only lie behind the player',()=>{
  const behind=part('behind',900),hidden=part('hidden',200,true),farther=part('farther',400,true)
  assert.deepEqual(plan([behind,hidden,farther],still,still,99,10).release.map(p=>p.sector),['farther','hidden'])
  assert.deepEqual(plan([behind,hidden,farther],still,still,99,0).release.map(p=>p.sector),['farther','hidden','behind'])
})
test('a hidden piece next to the player stays',()=>{
  assert.deepEqual(plan([part('near',30,true)],still,still,99,0).release,[])
})
test('a piece keeps its own step before drawing, and the rules decide what is hidden',()=>{
  const scene=new Group(),names=blocks.slice(0,2).map(b=>b.name),held=new Set(),calls=[]
  const meshes=names.map((name,i)=>{
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(9),3))
    const mesh=new Mesh(g,new MeshBasicMaterial()),group=new Group();group.name=name;mesh.position.x=500+i*500
    mesh.onBeforeRender=function(){calls.push(this===mesh)}
    group.add(mesh);scene.add(group);held.add(g.attributes.position);return mesh
  })
  meshes[0].parent.visible=false
  // Room for one of the two: the nearer goes, because it is hidden.
  const s=streamSectors({_attributes:{has:a=>held.has(a),delete:a=>held.delete(a),update:a=>held.add(a)},backend:{}},scene,40)
  for(const m of meshes)m.onBeforeRender();assert.deepEqual(calls,[true,true])
  for(let i=0;i<40;i++)s.update(.5,{x:0,z:0})
  assert.equal(held.has(meshes[0].geometry.attributes.position),false)
  assert.equal(held.has(meshes[1].geometry.attributes.position),true)
})
