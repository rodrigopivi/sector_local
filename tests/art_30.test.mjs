import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const P=await server.ssrLoadModule('/src/pedestrians.ts')
const L=await server.ssrLoadModule('/src/residentLooks.ts')
const M=await server.ssrLoadModule('/src/residents/model.ts')
const W=await server.ssrLoadModule('/src/residents/wardrobe.ts')
const {MeshStandardMaterial}=await import('three/webgpu')
const bin=readFileSync(new URL('../src/residents/residents.bin',import.meta.url))
const data=M.parse(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))
await server.close()

// The first 130 are the crowd before Jerusalén opened. Its ten residents are appended.
const cast=P.crowdSimulation({market:true,west:true}).people.map(p=>p.look).slice(0,130)
const wear=W.castWardrobe(cast)
const build=i=>{const {geometry}=P.residentMesh(data,wear.look(i));return wear.finish(i,geometry)}
const same=(a,b)=>a.every((x,i)=>x===b[i])
const codes=g=>{const n=g.attributes.normal,out=new Set();for(let v=0;v<n.count;v++)out.add(n.array[4*v+3]/4096);return out}

test('a resident looks the same after a reload and whoever else is in town',()=>{
  const again=W.castWardrobe(structuredClone(cast)),fewer=W.castWardrobe(cast.slice(0,42))
  cast.forEach((_,i)=>assert.deepEqual(again.look(i),wear.look(i)))
  for(let i=0;i<42;i++)assert.deepEqual(fewer.look(i),wear.look(i))
  for(const i of [2,40,41,45,70]){
    const a=build(i),b=build(i)
    for(const k of Object.keys(a.attributes))assert.ok(same(a.attributes[k].array,b.attributes[k].array),i+' '+k)
    a.dispose();b.dispose()
  }
})

test('the first wearer of a portrait keeps the authored look and the others become someone else',()=>{
  const first=new Map()
  cast.forEach((look,i)=>{
    const mine=wear.look(i)
    for(const k of ['face','sex','age','height','outfit','shoes','hat','style','bottom','hairColour','skin'])assert.equal(mine[k],look[k],i+' '+k)
    if(!first.has(look.face)){first.set(look.face,i);assert.equal(mine,look);return}
    const original=cast[first.get(look.face)]
    const moved=mine.features.map((f,j)=>Math.abs(f-original.features[j]))
    assert.ok(mine.features.every(f=>Math.abs(f)<=1) && Math.max(...moved)>.15,i+' features')
    assert.ok(P.contrast(mine.top,look.top)>=40 && P.contrast(mine.top,mine.skin)>=60,i+' top')
    const s=mine.shape
    assert.ok(s.weight>=0 && s.weight<=1 && s.asian>=0 && s.asian+s.african<=1+1e-9,i+' shape')
    if(look.age<13)assert.deepEqual(mine.shape,look.shape)
  })
  assert.equal(first.size,42)
  // No two people share both a portrait and its measurements.
  assert.equal(new Set(cast.map((_,i)=>wear.look(i).face+':'+wear.look(i).features)).size,cast.length)
})

test('every resident of the crowd finishes with sound geometry inside the atlas contracts',()=>{
  const outfits=new Set(),kinds=new Set()
  for(let i=0;i<cast.length;i++){
    const look=wear.look(i),plain=P.residentMesh(data,look).geometry,g=build(i)
    outfits.add(look.outfit)
    for(const k of codes(g))kinds.add(k)
    assert.ok(same(g.index.array,plain.index.array))
    for(const [k,a] of Object.entries(g.attributes)){
      assert.equal(a.array.byteLength,plain.attributes[k].array.byteLength,k+' grew')
      assert.ok(a.array.every(Number.isFinite),i+' '+k)
    }
    const n=g.attributes.normal.array,c=g.attributes.color.array,p=g.attributes.position.array,q=plain.attributes.position.array
    for(let v=0;v<g.attributes.normal.count;v+=7)assert.ok(Math.abs(Math.hypot(n[4*v],n[4*v+1],n[4*v+2])/32767-1)<.001)
    assert.ok(c.every(x=>x>=0 && x<=3.5))
    // Only socks move, by less than three centimetres.
    for(let v=0;v<p.length;v++)if(p[v]!==q[v])assert.ok(q[3*Math.floor(v/3)+1]<.4 && Math.abs(p[v]-q[v])<.03,i+' moved')
    // Heads still read their own face tile.
    const [head]=g.groups,t=M.faceTile(look.face),uv=g.attributes.uv
    for(let k=head.start;k<head.start+head.count;k+=211){
      const v=g.index.array[k]
      assert.ok(uv.getX(v)>=t.u-1e-6 && uv.getX(v)<=t.u+t.w+1e-6 && uv.getY(v)>=t.v-1e-6 && uv.getY(v)<=t.v+t.h+1e-6)
    }
    plain.dispose();g.dispose()
  }
  assert.equal(outfits.size,11)
  assert.deepEqual([...kinds].sort(),[0,1,2,3,4,5,6])
})

test('children get no stubble or pores, and suits a white shirt',()=>{
  const boy=build(40)
  assert.ok(!codes(boy).has(W.FINISH.skin) && codes(boy).has(W.FINISH.eye))
  const i=cast.findIndex(l=>l.outfit==='male_elegantsuit01'),g=build(i),n=g.attributes.normal.array,c=g.attributes.color.array
  let linen=0
  for(let v=0;v<g.attributes.normal.count;v++)if(n[4*v+3]===W.FINISH.cotton*4096){linen++;assert.ok(Math.abs(c[3*v]-c[3*v+2])<.05)}
  assert.ok(linen>100,'shirt vertices '+linen)
})

test('residents outside the crowd carry no finish, so story characters keep their look',()=>{
  // Authored residents are built by createResident, which never calls the wardrobe.
  for(const file of ['pilot.ts','visitor.ts'])assert.doesNotMatch(readFileSync(new URL('../src/residents/'+file,import.meta.url),'utf8'),/wardrobe'/)
  const g=P.residentMesh(data,cast[20]).geometry,c=g.attributes.color.array
  assert.deepEqual([...codes(g)],[0])
  const [head]=g.groups
  for(let k=head.start;k<head.start+head.count;k++)for(let j=0;j<3;j++)assert.equal(c[3*g.index.array[k]+j],1)
})

test('materials keep one shared detail texture, also in the copies that story characters use',()=>{
  const pair=()=>[new MeshStandardMaterial({roughness:.77}),new MeshStandardMaterial({roughness:.86,vertexColors:true,alphaTest:.3})]
  const materials=pair()
  W.refineMaterials(materials)
  for(const m of materials){
    const copy=m.clone()
    assert.ok(copy!==m && copy.isMeshStandardMaterial && copy.vertexColors)
    for(const k of ['colorNode','normalNode','roughnessNode'])assert.ok(m[k]?.isNode && copy[k]?.isNode,k)
    assert.equal(copy.roughness,m.roughness);assert.equal(copy.alphaTest,m.alphaTest)
    assert.equal(Object.keys(copy).includes('clone'),false)
  }
  assert.throws(()=>W.refineMaterials([]))
  const pixels=W.detailPixels()
  assert.equal(pixels.byteLength,128*128*4*5)
  assert.deepEqual(pixels,W.detailPixels())
  W.disposeWardrobe();W.disposeWardrobe()
})

test('the crowd in the game wears the finish, and so do the residents behind ?jerusalen',async()=>{
  const flags={market:true,west:true}
  globalThis.location={search:'?play&jerusalen'}
  const opened=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  let Q,compactGeometry
  try{
    Q=await opened.ssrLoadModule('/src/pedestrians.ts')
    ;({compactGeometry}=await opened.ssrLoadModule('/src/compact.ts'))
  }finally{delete globalThis.location;await opened.close()}
  const more=Q.crowdSimulation(flags).people.map(p=>p.look)
  assert.equal(more.length,261)
  // Appending people leaves everyone already in town as they were.
  const all=W.castWardrobe(more)
  cast.forEach((_,i)=>assert.deepEqual(all.look(i),wear.look(i)))
  const crowd=Q.pedestrians({...flags,data})
  try{
    for(let i=0;i<600 && !crowd.ready;i++)await new Promise(r=>setTimeout(r,20))
    assert.equal(crowd.meshes.filter(Boolean).length,261)
    // WebGL 2 may hold only 256 matrices in one block. Above 1000 Three.js uses attributes.
    const shadow=crowd.root.getObjectByName('shadows')
    assert.equal(shadow.count,261)
    assert.ok(shadow.instanceMatrix.count<=256||shadow.instanceMatrix.count>1000,String(shadow.instanceMatrix.count))
    for(let i=0;i<180;i++){
      const g=crowd.meshes[i].geometry,{geometry:plain}=P.residentMesh(data,all.look(i))
      all.finish(i,plain)
      compactGeometry(plain)
      assert.ok(codes(g).size>=3,i+' has no finish')
      for(const k of ['position','normal','uv','color'])assert.ok(same(g.attributes[k].array,plain.attributes[k].array),i+' '+k)
      plain.dispose()
    }
    assert.ok(crowd.meshes[139].material.every(m=>m.normalNode?.isNode))
  }finally{crowd.dispose()}
})
