// MOD_02. The planned interfaces carry an existing pack and an invented street.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
test.after(()=>server.close())
const load=f=>server.ssrLoadModule('/tools/modules/sketch/'+f)
const {readPack,fromV1,story}=await load('core.ts'),{kinds:worldKinds,buildWorld,buffers}=await load('world.ts'),{kinds:gameKinds}=await load('game.ts')
const example=JSON.parse(readFileSync('tools/modules/sketch/hill-street.json','utf8')),kinds=[...worldKinds,...gameKinds]
const read=change=>{const c=structuredClone(example);change?.(c.files,c.head);return readPack(c.head,c.files,kinds)}

test('the invented street, its people and its mission are one valid pack',()=>{
  const {pack,diagnostics}=read()
  assert.deepEqual(diagnostics,[])
  const world=buildWorld(pack)
  assert.ok(Object.keys(world.lots).length>=6)
  for(const m of world.meshes){
    assert.equal(m.position.length,m.normal.length)
    assert.ok(m.index.every(i=>i<m.position.length/3))
    assert.ok(m.position.every(Number.isFinite)&&m.normal.every(Number.isFinite))
  }
  // Ground looks up and no house stands on the road.
  for(const m of world.meshes.filter(m=>m.feature.startsWith('hill/')))for(let i=1;i<m.normal.length;i+=3)assert.ok(m.normal[i]>.9,m.feature)
  for(const b of world.blocks)for(const [x] of b.ring)assert.ok(Math.abs(x)>=4.6-1e-6,b.feature)
})
test('walls of generated houses look outwards',()=>{
  const world=buildWorld(read().pack)
  for(const b of world.blocks){
    const m=world.meshes.find(m=>m.feature===b.feature),cx=b.ring.reduce((s,p)=>s+p[0],0)/4,cz=b.ring.reduce((s,p)=>s+p[1],0)/4
    for(let q=0;q<4;q++){
      const mid=k=>(m.position[q*12+k]+m.position[q*12+3+k])/2+world.origin[k]
      assert.ok((mid(0)-cx)*m.normal[q*12]+(mid(2)-cz)*m.normal[q*12+2]>0,b.feature+' wall '+q)
    }
    assert.ok(m.normal[4*12+1]>.9,b.feature+' roof')
  }
})
test('a door stands on the sidewalk in front of its house',()=>{
  const world=buildWorld(read().pack)
  for(const [id,a] of Object.entries(world.anchors)){
    assert.ok(Math.abs(a.x)>3&&Math.abs(a.x)<4.8,id)
    // The street falls 5 cm in every metre. The sidewalk lies 14 cm above it.
    assert.ok(Math.abs(a.y-(a.z*.05+.14))<1e-9,id)
  }
})
test('the same pack gives the same bytes and the order of records does not matter',()=>{
  const text=w=>JSON.stringify({...w,meshes:w.meshes.map(m=>[m.feature,...m.position]).sort(),blocks:0,floors:0,anchors:Object.entries(w.anchors).sort(),lots:Object.entries(w.lots).sort()})
  const a=buildWorld(read().pack),b=buildWorld(read(f=>{f['streets/hill.json'].records.reverse()}).pack)
  assert.equal(text(a),text(buildWorld(read().pack)));assert.equal(text(a),text(b))
  assert.notEqual(text(a),text(buildWorld(read((f,h)=>{h.seed=8}).pack)))
  assert.equal(text(a),text(buildWorld(read((f,h)=>{h.revision=2}).pack)))
})
test('a pinned house changes and its neighbours stay',()=>{
  const a=buildWorld(read().pack).lots,b=buildWorld(read(f=>{f['houses/hill.json'].records=[]}).pack).lots
  assert.deepEqual(a['hill.west/2'].pinned,['style','height','door']);assert.equal(a['hill.west/2'].height,6.2)
  for(const id of Object.keys(b))if(id!=='hill.west/2')assert.deepEqual(a[id],b[id])
  assert.deepEqual([a['hill.west/2'].from,a['hill.west/2'].to],[b['hill.west/2'].from,b['hill.west/2'].to])
})
test('the result moves to a worker and back without a copy',()=>{
  const world=buildWorld(read().pack),size=world.meshes[0].position.byteLength,moved=structuredClone(world,{transfer:buffers(world)})
  assert.equal(world.meshes[0].position.byteLength,0);assert.equal(moved.meshes[0].position.byteLength,size)
})
test('mistakes come back together, with file, place and reason',()=>{
  const bad=read(f=>{f['streets/hill.json'].records[0].road=90;f['streets/hill.json'].records[1].colour='red';f['people/hill.json'].records.push({kind:'dragon',id:'d'})})
  assert.equal(bad.pack,undefined)
  assert.deepEqual(bad.diagnostics.map(d=>[d.file,d.path,d.code]),[['streets/hill.json','/records/0/road','range'],['streets/hill.json','/records/1/colour','unknown'],['people/hill.json','/records/0/kind','unknown']].map((r,i)=>i===2?['people/hill.json','/records/1/kind','unknown']:r))
  const lost=read(f=>{f['people/hill.json'].records[0].at='nowhere/1/door'})
  assert.deepEqual(lost.diagnostics.map(d=>[d.path,d.code]),[['/records/0/at','reference']])
})
test('the mission runs, ignores wrong events, saves and goes on',()=>{
  const m=read().pack.records.find(r=>r.kind==='mission'),run=story(m.first,m.stages)
  assert.equal(run.emit('enter','hill.east/1/door'),false)
  assert.equal(run.emit('interact','baker'),true);assert.equal(run.emit('dialogueEnd','other'),false)
  const later=story(m.first,m.stages,JSON.parse(JSON.stringify(run.at)))
  assert.ok(later.emit('dialogueEnd','hello')&&later.emit('enter','hill.east/1/door'));assert.equal(later.at,null)
})
test('the shop study of the game fits without losing a record, a reference or a seed',async()=>{
  const v1=JSON.parse(readFileSync('content/pilot/index.json','utf8')),{head,records}=fromV1(v1),any={test:()=>true,say:''}
  const point={anchor:['owner'],resident:['anchor','outfit','voice'],frontage:['anchor','finish'],bicycle:['anchor'],camera:['target','fallback'],mission:['triggerZone']}
  const names=[...new Set(records.map(r=>r.kind))],all=names.map(kind=>({kind,fields:Object.fromEntries(records.filter(r=>r.kind===kind).flatMap(r=>Object.keys(r)).filter(k=>k!=='kind'&&k!=='id').map(k=>[k,any])),
    refs:r=>(point[kind]??[]).filter(k=>r[k]!==undefined).map(k=>({path:'/'+k,id:r[k],kinds:names}))}))
  const {pack,diagnostics}=readPack(head,{'index.json':{records}},all)
  assert.deepEqual(diagnostics,[])
  assert.equal(pack.records.length,v1.records.length+v1.catalog.anchors.length+v1.catalog.resources.length+v1.catalog.flags.length+v1.catalog.climates.length+v1.catalog.factions.length+2)
  const {streamKey}=await server.ssrLoadModule('/src/generative/identity.ts')
  for(const r of v1.records)if(r.seed!==undefined)assert.equal(streamKey({generatorVersion:pack.generator,worldSeed:pack.seed,packId:pack.id,recordId:r.id,feature:'stock',seed:pack.records.find(q=>q.id===r.id).seed}),
    streamKey({generatorVersion:v1.generatorVersion,worldSeed:v1.seed,packId:v1.id,recordId:r.id,feature:'stock',seed:r.seed}))
  const {validatePack}=await server.ssrLoadModule('/src/generative/validate.ts');assert.equal(typeof validatePack,'function')
})
