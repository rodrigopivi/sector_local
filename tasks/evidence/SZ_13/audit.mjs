// Run from the repository root. Emits Markdown only, never executes game modules.
import ts from 'typescript'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {posix as path} from 'node:path'
import assert from 'node:assert/strict'

const cache=new Map()
function dependencies(file){
  if(cache.has(file))return cache.get(file)
  const edges=[]
  cache.set(file,edges)
  if(!file.endsWith('.ts'))return edges
  const ast=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true)
  function add(spec,type=false){
    if(!spec?.startsWith('.'))return
    const base=path.join(path.dirname(file),spec.split('?')[0])
    const target=[base+'.ts',base+'/index.ts',base].find(existsSync)
    assert.ok(target,'Cannot resolve '+spec+' in '+file)
    edges.push({target,type})
  }
  for(const n of ast.statements){
    if(ts.isImportDeclaration(n)){
      const c=n.importClause,b=c?.namedBindings
      const typed=c?.isTypeOnly||(!c?.name&&b&&ts.isNamedImports(b)&&b.elements.length>0&&b.elements.every(e=>e.isTypeOnly))
      add(n.moduleSpecifier.text,!!typed)
    }else if(ts.isExportDeclaration(n))add(n.moduleSpecifier?.text,n.isTypeOnly)
  }
  return edges
}
const prefix='src/generative/'
const short=s=>s.replace(/^src\//,'').replace(/^generative\//,'').replace(/\.ts$/,'')
const city=/^src\/(?:mercaderes|sanFrancisco|santaCatalina|crossStreets)\/|^src\/(?:plaza|traversal|passageLayout|elevations|vehicles\/parking|residentLooks)\.ts$|^content\/pilot\//
function routes(root){
  const seen=new Map([[root,[root]]])
  for(const [from,chain] of seen){
    for(const {target,type} of dependencies(from)){
      if(!type&&!seen.has(target))seen.set(target,[...chain,target])
    }
  }
  seen.delete(root)
  return seen
}
const list=readdirSync(prefix,{recursive:true}).filter(f=>f.endsWith('.ts')).sort()
const fmt=xs=>xs.map(x=>'`'+short(x)+'`').join(', ')||'—'
console.log('# GEN_12 static import inventory\n')
console.log('Paths relative to src/generative, then src or the repository. Counts exclude the root.\n')
console.log('| Module | Direct value imports | Direct type imports | Reachable files | City markers |')
console.log('|---|---|---|---:|---:|')
for(const f of list){
  const root=prefix+f,edges=dependencies(root),all=routes(root)
  const direct=type=>fmt(edges.filter(e=>e.type===type).map(e=>e.target))
  const hits=[...all.keys()].filter(x=>city.test(x))
  if(['contracts','validate','resolve','identity','resources','session'].includes(short(root)))assert.equal(hits.length,0,root)
  console.log('| '+[fmt([root]),direct(false),direct(true),all.size,hits.length].join(' | ')+' |')
}
console.log('\n## Shortest value paths to selected city modules\n')
for(const f of ['camera/pilot','adapters/bicycle','adapters/frontage','pilot']){
  for(const [target,chain] of routes(prefix+f+'.ts')){
    if(city.test(target))console.log('- '+chain.map(x=>'`'+short(x)+'`').join(' → '))
  }
}
