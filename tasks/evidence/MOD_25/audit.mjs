// Run at the repository root. No runtime source or build output is written.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {dirname,join,relative,matchesGlob} from 'node:path'
import {build} from 'vite'
import {readCode,cycles} from '../../../tools/modules/map.mjs'
const tracked=new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:16000000}).split('\0'))
const files=[...tracked].filter(f=>f==='tools/generative/clips/clip.mjs'||/^(src|packages\/[^/]+\/src|content\/fixtures\/cities)\/.*\.(ts|mjs|js|tsx)$/.test(f)).sort()
const roles=new Map()
function group(owner,reason,list){
  for(const key of list.split(/\s+/).filter(Boolean)){
    const matches=files.filter(f=>key.endsWith('/')?f.startsWith(key):f===key||f==='src/'+key+'.ts')
    if(!matches.length)throw Error(key)
    for(const f of matches){
      if(roles.has(f))throw Error(f)
      roles.set(f,{owner,reason})
    }
  }
}
group('Library','Record and identity contracts','packages/gen-core/src/')
group('Library','Spatial planning','packages/world-builder/src/')
group('Fixture','Development selection proof','content/fixtures/cities/ generative/city/switcher')
group('Instance','Selection and application wiring','main cities/arequipa/start cities/arequipa/opening cities/arequipa/registration')
group('Game','Campaign and equipment','cities/arequipa/cleanPlaza cities/arequipa/pursuit airRifle')
group('City','Local representation or placement',`
src/bridge/ src/casaMoral/ src/cathedralModel/ src/chili/ src/compania/ src/crossStreets/
src/grau/ src/interiors/ src/marina/ src/mercaderes/ src/moran/ src/puenteBolognesi/
src/sanAgustin/ src/sanFrancisco/ src/santaCatalina/ src/villalba/
arcadeBuilding arcadeFinish barriers bays blocks corners elevations fountain fountainModel fountainSpray
gardenLayout gardens municipalFlag nave naveMaterials passage passageDining passageLayout plaza portalStairs
portales rails skyline streets terraces tour tuturutu vehicles/parking
bolivar/build bolivar/layout bolivar/walkers jerusalen/build jerusalen/layout jerusalen/walkers
northPilot/build paving/plazaCorners paving/plazaCornersMesh cities/arequipa/browserCity src/cities/arequipa/nodeManifest.mjs`)
group('Mixed','Local defaults in shared techniques','rainVisibility aimCamera residents/visitor residentLooks generative/architecture/block bolivar/cutting bolivar/ground.worker')
group('Mixed','Gameplay tied to site or avatar','cities/arequipa/flock cities/arequipa/sightlines cities/arequipa/visitor cities/arequipa/waypoint walk traversal protagonist rideControl')
group('Mixed','Policy or stored preferences','generative/capabilities/index generative/mission/checkpoints generative/mission/graph settings quality language generative/identity')
group('Mixed','City content and shared drawing or movement',`
src/dataStreets/ src/houseKit/ bolivar/net bolivar/ground jerusalen/street northPilot/houses
ambience fixtureLight lighting pedestrians pigeons rain rainfall sectors stone streetFacade surface turf vegetation vehicles/surface vehicles/bicycle residents/places residents/navigation`)
group('Mixed','Developer tools with application context','src/debug/')
group('Candidate','Shared computation and host interfaces',`
src/engine/ tools/generative/clips/clip.mjs generative/capabilities/climate
generative/city/clearance generative/city/document generative/city/manifest generative/city/start
generative/contracts generative/mission/bridge src/generative/motion/ generative/resources generative/validate
paving/cells paving/corner paving/quads paving/trim terrainGeometry`)
group('Candidate','Drawing and browser services',`
bloom broadleaf compact framePacing gradualDraws heldPointer houseParts input leafTexture loading orientation renderer shaderText shadowHold textureLoader`)
group('Candidate','Character and motion techniques',`
characterTexture face follow footPlant gait idle jump legSkin src/life/
residents/atlas residents/layers residents/model residents/resident residents/stroller residents/wardrobe
riding secondaryMotion turn vehicles/bicycleModel vehicles/types`)
const edges=[],lines={},globals={}
for(const f of files){
  if(!roles.has(f))throw Error('Classify '+f)
  const source=readFileSync(f,'utf8'),code=readCode(f,source)
  lines[f]=source.trimEnd().split('\n').length
  globals[f]=Object.keys(code.globals).join(' ')
  for(const i of code.imports){
    const [s,q]=i.to.split('?')
    let target=s.startsWith('.')?join(dirname(f),s):['gen-core','world-builder'].includes(s)?'packages/'+s+'/src/index.ts':s
    if(i.kind==='glob'){
      const hits=[...tracked].filter(p=>matchesGlob(p,target)).sort()
      if(!hits.length)throw Error(target)
      for(const t of hits)edges.push([f,t,'glob',i.to])
      continue
    }
    if(s.startsWith('.')){
      target=[target,target+'.ts',target+'/index.ts'].find(p=>tracked.has(p))
      if(!target)throw Error(f+' '+i.to)
    }
    if(s.startsWith('.')&&/\.(mjs|js|tsx|ts)$/.test(target)&&!roles.has(target))throw Error(target)
    const kind=i.type?'type':q?.includes('worker')?'worker':i.dev?'dev':roles.has(target)?i.kind:s.startsWith('.')?'asset':'external'
    edges.push([f,target,kind,i.to])
  }
}
const seen=new Set()
await build({logLevel:'error',build:{write:false,reportCompressedSize:false},plugins:[{
  name:'mod25',generateBundle(_,bundle){
    for(const c of Object.values(bundle))if(c.type==='chunk')
      for(const [id,m] of Object.entries(c.modules))if(m.renderedLength>0&&!id.includes('?'))seen.add(relative(process.cwd(),id))
  }
}]})
for(const f of seen)if(tracked.has(f)&&/\.(mjs|ts|js|tsx)$/.test(f)&&!roles.has(f))throw Error('Missing production module '+f)
const graph=(kinds)=>new Map(files.map(f=>[f,edges.filter(([a,b,k])=>a===f&&roles.has(b)&&kinds.includes(k)).map(e=>e[1])]))
const stat=graph(['static']),runtime=graph(['static','dynamic','worker'])
function walk(g,start){
  const paths=new Map([[start,[start]]])
  for(const [v,path] of paths)for(const w of g.get(v))if(!paths.has(w))paths.set(w,[...path,w])
  return paths
}
const boot=walk(stat,'src/main.ts'),all=walk(runtime,'src/main.ts')
const sourceGraph=graph(['static','dynamic','worker','type'])
const rows=files.map(f=>{
  const {owner,reason}=roles.get(f),paths=walk(runtime,f)
  const hit=[...paths].find(([v])=>v!==f&&!['Candidate','Library'].includes(roles.get(v).owner))
  const strict=[...walk(sourceGraph,f).keys()].every(v=>
    ['Candidate','Library'].includes(roles.get(v).owner)&&
    !edges.some(([a,,k])=>a===v&&['asset','glob'].includes(k)))
  const callers=files.filter(a=>runtime.get(a).includes(f)).length
  return [f,owner,reason,lines[f],seen.has(f)?1:0,boot.has(f)?'static':all.has(f)?'async/worker':'outside',globals[f],hit?.[1].join(' > ')??'',strict?1:0,callers]
})
const write=(name,s)=>writeFileSync(new URL(name,import.meta.url),s)
function csv(name,h,data){write(name,[h,...data.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','))].join('\n')+'\n')}
csv('modules.csv','file,owner,reason,lines,productionJS,mainPath,globals,nearestNonCoreDependency,closedWithTypesAndNoAssets,runtimeImporters',rows)
csv('imports.csv','source,target,kind,specifier',edges)
const counts=values=>Object.fromEntries([...new Set(values)].sort().map(v=>[v,values.filter(x=>x===v).length]))
function totals(list){return [list.length,list.reduce((n,r)=>n+r[3],0),list.filter(r=>r[4]).length,list.filter(r=>r[5]==='static').length]}
const metrics={columns:['files','lines','productionJS','staticFromMain'],all:totals(rows),owners:{},edges:counts(edges.map(e=>e[2])),staticCycles:cycles(stat),runtimeCycles:cycles(runtime)}
for(const o of new Set(rows.map(r=>r[1])))metrics.owners[o]=totals(rows.filter(r=>r[1]===o))
metrics.closedCandidates=totals(rows.filter(r=>r[1]==='Candidate'&&!r[7]))
metrics.strictCandidates=totals(rows.filter(r=>r[1]==='Candidate'&&r[8]))
metrics.strictLibraries=totals(rows.filter(r=>r[1]==='Library'&&r[8]))
metrics.typeInclusiveCycles=cycles(sourceGraph).map(c=>c.files)
write('counts.json',JSON.stringify(metrics,null,2)+'\n')
console.log(metrics)
