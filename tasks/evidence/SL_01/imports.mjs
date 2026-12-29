// Inspect resolved production dependencies, including lazy boundaries before tree shaking.
import {build} from 'vite'
import {relative} from 'node:path'
import assert from 'node:assert/strict'

const graph=new Map()
await build({logLevel:'error',build:{write:false,copyPublicDir:false},plugins:[{
  name:'city-import-audit',
  buildEnd(error){
    if(error)return
    for(const file of this.getModuleIds()){
      const info=this.getModuleInfo(file)
      graph.set(relative('.',file),{
        eager:info.importedIds.map(id=>relative('.',id)),
        lazy:info.dynamicallyImportedIds.map(id=>relative('.',id))
      })
    }
  }
}]})
function reach(root,lazy){
  assert.ok(graph.has(root),root)
  const files=new Set([root])
  for(const file of files){
    const edges=graph.get(file)
    if(!edges)continue
    for(const child of edges.eager)files.add(child)
    if(lazy)for(const child of edges.lazy)files.add(child)
  }
  return files
}
const installed=/^(src\/(cities|mercaderes|crossStreets|sanFrancisco|santaCatalina)\/|content\/(cities|pilot)\/|src\/(traversal|plaza|residentLooks|vehicles\/parking)\.ts$)/
const shell=reach('src/main.ts',false)
assert.deepEqual([...shell].filter(id=>installed.test(id)),[])
const normal=reach('src/cities/arequipa/start.ts',false)
assert.ok(normal.has('src/plaza.ts'))
const all=reach('src/main.ts',true)
assert.ok(!normal.has('src/generative/pilot.ts'))
assert.ok(all.has('src/generative/pilot.ts'))
assert.ok(all.has('src/cities/arequipa/market.ts'))
assert.ok(![...all].some(id=>id.startsWith('content/fixtures/')))
for(const id of [...all].sort()){
  if(!id.startsWith('src/generative/')&&!['src/main.ts','src/cities/arequipa/market.ts'].includes(id))continue
  const markers=[...reach(id,true)].filter(p=>installed.test(p))
  if(id.startsWith('src/generative/city/'))assert.deepEqual(markers,[],id)
  console.log(id,shell.has(id)?'shell':normal.has(id)?'city':'lazy',markers.length,graph.get(id).lazy.join(','))
}
