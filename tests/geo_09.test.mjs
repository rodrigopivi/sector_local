import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,BufferGeometry,Group,InstancedMesh,Mesh,MeshBasicMaterial} from 'three/webgpu'
import {createServer} from 'vite'

const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'})
const {plan,rules,renewed,sectors,streetParts,streamSectors,dropVertexArrays}=await vite.ssrLoadModule('/src/sectors.ts')
test.after(()=>vite.close())

const box=(x,z,half=5)=>({min:{x:x-half,z:z-half},max:{x:x+half,z:z+half}})
const part=(name,x,resident,drawn=0,bytes=10)=>({sector:name,box:box(x,0),bytes,resident,drawn})
const here={x:0,z:0},still={x:0,z:0}
const names=a=>a.map(p=>p.sector)

test('within the budget nothing is released',()=>{
  assert.deepEqual(plan([part('a',500,true),part('b',900,true)],here,still,99,20).release,[])
})
test('over the budget the farthest idle part goes first, and only as many as needed',()=>{
  const parts=[part('near',60,true),part('far',900,true),part('middle',500,true)]
  assert.deepEqual(names(plan(parts,here,still,99,20).release),['far'])
  assert.deepEqual(names(plan(parts,here,still,99,5).release),['far','middle','near'])
})
test('what was just drawn or is close stays, even over the budget',()=>{
  const parts=[part('seen',900,true,95),part('close',30,true)]
  assert.deepEqual(plan(parts,here,still,99,0).release,[])
})
test('a street ahead comes back before the player arrives, and one behind does not',()=>{
  const parts=[part('ahead',70,false),part('behind',-70,false)]
  assert.deepEqual(plan(parts,here,still,99,99).load,[])
  assert.deepEqual(names(plan(parts,here,{x:9,z:0},99,99).load),['ahead'])
  assert.deepEqual(names(plan(parts,here,{x:-9,z:0},99,99).load),['behind'])
})
test('room is made for what is coming, and never from the same street',()=>{
  const parts=[part('ahead',70,false),part('also ahead',72,true),part('old',-300,true)]
  const todo=plan(parts,here,{x:9,z:0},99,20)
  assert.deepEqual([names(todo.release),names(todo.load)],[['old'],['ahead']])
})

const geometry=()=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(9),3));g.setIndex(new BufferAttribute(new Uint16Array([0,1,2]),1));return g}
test('a renewed geometry shares its arrays and has a new identity',()=>{
  const a=geometry();a.addGroup(0,3,0);a.computeBoundingSphere()
  const b=renewed(a)
  assert.notEqual(a.id,b.id);assert.notEqual(a.index,b.index);assert.notEqual(a.attributes.position,b.attributes.position)
  assert.equal(a.index.array,b.index.array);assert.equal(a.attributes.position.array,b.attributes.position.array)
  assert.equal(b.groups,a.groups);assert.equal(b.boundingSphere,a.boundingSphere)
})

function city(){
  const scene=new Group(),material=new MeshBasicMaterial(),streets={}
  Object.keys(sectors).forEach((name,i)=>{
    const g=streets[name]=new Group();g.name=name
    const mesh=new Mesh(geometry(),material);mesh.position.x=i*300;g.add(mesh);scene.add(g)
  })
  return {scene,streets,material}
}
test('anything shared or instanced is left alone',()=>{
  const {scene,streets,material}=city(),[a,b,c]=Object.values(streets)
  scene.add(new Mesh(a.children[0].geometry,material))
  b.add(new InstancedMesh(geometry(),material,2))
  const twin=geometry();twin.setAttribute('position',c.children[0].geometry.attributes.position);c.add(new Mesh(twin,material))
  assert.deepEqual(streetParts(scene).map(p=>p.sector),[sectors[b.name],...Object.values(sectors).slice(3)])
})

test('a long walk back and forth keeps the budget, and ends where it began',()=>{
  const {scene,streets}=city(),held=new Set(),sent=[]
  const buffers={has:a=>held.has(a),delete:a=>held.delete(a),update(a){held.add(a);sent.push(a)}}
  const meshes=Object.values(streets).map(g=>g.children[0]),arrays=meshes.map(m=>m.geometry.index.array)
  let text;const s=streamSectors({_attributes:buffers,backend:{}},scene,90,t=>text=t)
  const draw=m=>{m.onBeforeRender();for(const a of [m.geometry.index,m.geometry.attributes.position])if(!held.has(a))held.add(a)}
  for(let lap=0;lap<20;lap++)for(let i=0;i<1200;i++){
    const x=(lap%2?1200-i:i)*.75;s.update(.1,{x,z:0})
    for(const m of meshes)if(Math.abs(m.position.x-x)<25)draw(m)
  }
  const now=JSON.parse(text)
  assert.ok(now.released>20,text);assert.ok(now.peak<=126,text);assert.ok(held.size<=6,String(held.size))
  assert.ok(sent.length>20,'streets came back ahead of the player')
  meshes.forEach((m,i)=>assert.equal(m.geometry.index.array,arrays[i]))
})
test('WebGL 2 vertex arrays that hold a released buffer go too, and no others',()=>{
  const gone=[],backend={isWebGLBackend:true,vaoCache:{':1:2':'a',':12:3':'b',':4:1':'c'},state:{resetVertexState(){gone.push('reset')}},gl:{deleteVertexArray:v=>gone.push(v)}}
  dropVertexArrays(backend,new Set(['1']))
  assert.deepEqual(gone,['reset','a','c']);assert.deepEqual(Object.keys(backend.vaoCache),[':12:3'])
  const {scene}=city();assert.throws(()=>streamSectors({_attributes:{has(){},delete(){},update(){}},backend:{isWebGLBackend:true}},scene,0))
})
test('without a player nothing is moved, and a strange renderer is refused',()=>{
  const {scene}=city();let n=0
  const s=streamSectors({_attributes:{has:()=>true,delete:()=>n++,update:()=>n++},backend:{}},scene,0)
  for(let i=0;i<100;i++)s.update(1,null)
  assert.equal(n,0);assert.throws(()=>streamSectors({},scene,0))
})
test('the limits leave a street time to arrive',()=>{
  // The bicycle's top speed, in metres per second, is about 8.
  assert.ok(rules.near>rules.reach&&8*rules.ahead+rules.reach>rules.near)
})
