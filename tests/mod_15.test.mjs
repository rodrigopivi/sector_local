// MOD_15. The invented town of world-builder: from JSON to shapes, here and in an empty project.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {overlap,standAt} from 'world-builder'
import {build,files} from '../packages/world-builder/example/town.mjs'
import {pack} from '../tools/modules/pack.mjs'
const change=f=>{const t=files();f(t.files['houses.json'].records,t.files['streets.json'].records,t.head);return build(t)}
const plain=({world,diagnostics})=>{assert.deepEqual(diagnostics,[]);return world}
const hash=w=>createHash('sha256').update(JSON.stringify(w,(k,v)=>ArrayBuffer.isView(v)?[...v]:v)).digest('hex'),town=plain(build()),of=(w,id)=>w.houses.find(h=>h.id===id)

test('a slope, a crossing, two families of houses and one protected lot',()=>{
  assert.equal(town.blocks.length,1);assert.equal(town.plan.crossings.length,4);assert.deepEqual([...new Set(town.houses.map(h=>h.design.style))].sort(),['arcade','cottage']);assert.ok(town.houses.length>14);assert.equal(town.houses.length+town.empty.length,town.lots.length)
  const mill=files().files['houses.json'].records.find(r=>r.id==='windmill');for(const l of town.lots)assert.ok(overlap(l,mill)<2e-3,l.id)
  town.lots.forEach((l,i)=>town.lots.slice(0,i).forEach(o=>assert.ok(overlap(l,o)<2e-3,`${l.id} and ${o.id}`)))
  for(const h of town.houses){const a=town.anchors[h.id+'/door'],s=standAt(town.plan.floors,a.approach[0],a.approach[2],a.approach[1],.17,.17);assert.ok(s,h.id)}
})
test('the same files give the same bytes, in any order. Another seed gives another town on the same lots',()=>{
  assert.equal(hash(plain(build())),hash(town));assert.equal(hash(plain(change((h,s,head)=>{head.revision=9}))),hash(town))
  const turned=plain(change((h,s)=>{h.reverse();s.reverse()}));assert.deepEqual(turned.houses.map(h=>h.design).sort((a,b)=>a.id<b.id?-1:1),town.houses.map(h=>h.design).sort((a,b)=>a.id<b.id?-1:1))
  const other=plain(change((h,s,head)=>{head.seed=8}));assert.deepEqual(other.lots,town.lots);assert.ok(other.houses.filter((h,i)=>JSON.stringify(h.design)!==JSON.stringify(town.houses[i].design)).length>10)
  assert.equal(of(other,'inn').design.wall,'clay')
})
test('one decision changes one house and no neighbour',()=>{
  const id=town.houses[3].id,w=plain(change(h=>h.push({kind:'house',id:'blue',of:id,wall:'blue',openings:[{at:'0/0/0',set:{kind:'none'}}].filter(()=>of(town,id).design.entry!=='0/0/0'),basis:'guess'})))
  assert.equal(of(w,id).design.wall,'blue');for(const h of town.houses)if(h.id!==id)assert.deepEqual(of(w,h.id),h);assert.deepEqual(w.lots,town.lots)
  // A landmark in place of a house: no drawing, but its lot, outline and door stay.
  const m=plain(change(h=>h.push({kind:'house',id:'hall',of:id,model:'town.hall',basis:'photo',source:'Invented'})));assert.deepEqual(of(m,id).solid,of(town,id).solid);assert.deepEqual(m.anchors,town.anchors);assert.ok(!m.sectors.some(s=>s.shapes.meshes.some(x=>x.parts.some(p=>p.feature===id))))
})
test('mistakes name the file and the place, and nothing is half built',()=>{
  const wrong=(f,...list)=>{const {world,diagnostics}=change(f);assert.equal(world,undefined);assert.deepEqual(diagnostics.map(d=>[d.file,d.at,d.code]),list,JSON.stringify(diagnostics))}
  const H='houses.json',S='streets.json'
  wrong((h,s)=>{s[0].road=900;s[1].colour='red';h[4].use='castle';h.push({kind:'dragon',id:'d'})},[S,'/records/0/road','schema'],[S,'/records/1/colour','unknown'],[H,'/records/4/use','schema'],[H,'/records/7/kind','unknown'])
  wrong(h=>{h[6].style='castle';h[3].along.street='nowhere'},[H,'/records/3/along/street','missing'],[H,'/records/6/style','missing']);wrong(h=>{h[6].of='inn2'},[H,'/records/6/of','missing'])
  wrong(h=>{h[6].of='tanner/0/right/1'},[H,'/records/6/of','missing']);wrong(h=>{h[5].from=2;h[5].depth=40},[H,'/records/5','lots']);wrong(h=>{h[6].openings.push({at:'0/9/9',set:{}})},[H,'/records/6/openings/1','house'])
  wrong(h=>{h[0].door.height=5},[H,'/records/0/door','style']);wrong((h,s)=>{s[3].stairs[0].to=45},[S,'/records/3/stairs/0','stairs']);wrong(h=>{h[3].along={street:'tanner',part:0,side:'right'}},[H,'/records/3/along','missing'])
  wrong((h,s,head)=>{head.seed=-1;h[1].id='cottage'},['','/seed','schema'],[H,'/records/1/id','duplicate'])
})
test('lots without a fitting style stay empty, and open rows need no block',()=>{
  const w=plain(change(h=>{h.find(r=>r.id==='town').styles=['arcade'];h[1].least=9}));assert.ok(w.empty.length>0);assert.match(w.empty[0].why,/too narrow/)
  assert.equal(town.lots.filter(l=>l.side==='mill/0/left').length,5)
})
test('both packages work in an empty project, with the same bytes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'mod15-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  writeFileSync(join(dir,'package.json'),'{"private":true,"type":"module"}')
  execFileSync('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',pack('gen-core',dir),pack('world-builder',dir)],{cwd:dir})
  assert.deepEqual(readdirSync(join(dir,'node_modules')).filter(f=>!f.startsWith('.')).sort(),['gen-core','world-builder'])
  const at=join(dir,'node_modules/world-builder'),all=readdirSync(at,{recursive:true}).filter(f=>/\.(js|ts|json|mjs|md)$/.test(f)&&!f.endsWith('README.md')).map(f=>readFileSync(join(at,f),'utf8')).join('\n');assert.doesNotMatch(all,/arequipa|aqp|\/Users\/|from ['"]three/i)
  writeFileSync(join(dir,'run.mjs'),`for(const k of ['fetch','navigator','WebSocket','localStorage'])Object.defineProperty(globalThis,k,{get(){throw Error('used '+k)}})
const {build}=await import('./node_modules/world-builder/example/town.mjs'),{createHash}=await import('node:crypto')
console.log(createHash('sha256').update(JSON.stringify(build().world,(k,v)=>ArrayBuffer.isView(v)?[...v]:v)).digest('hex'))`)
  const run=spawnSync(process.execPath,['run.mjs'],{cwd:dir,encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),hash(town))
})
