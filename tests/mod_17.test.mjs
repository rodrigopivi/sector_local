// MOD_17. The packages could be released: one way to pack, a clean install, and old examples that still work.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {check} from '../tools/modules/check.mjs'
import {rights} from '../tools/modules/rights.mjs'

/** The packages alone in a folder elsewhere, without node_modules. */
function copy(t){
  const root=realpathSync(mkdtempSync(join(tmpdir(),'mod17-')));t.after(()=>rmSync(root,{recursive:true,force:true}))
  const fresh=()=>{
    rmSync(join(root,'packages'),{recursive:true,force:true});cpSync('packages',join(root,'packages'),{recursive:true})
    cpSync('tools/modules/compat',join(root,'tools/modules/compat'),{recursive:true});cpSync('tools/modules/origins.json',join(root,'tools/modules/origins.json'))
  }
  fresh()
  const change=(file,from,to)=>{const f=join(root,file),text=readFileSync(f,'utf8');assert.ok(text.includes(from),`${file} has ${from}`);writeFileSync(f,text.replace(from,to))}
  return {root,fresh,change}
}

test('origins, packed files, clean install, examples, types, old examples and a dry run',()=>{
  const {problems,done}=check()
  assert.deepEqual(problems,[])
  for(const name of ['gen-core','world-builder']){
    assert.ok(done.includes(`${name} as used with 0.0.0: the same results`),name)
    for(const way of ['nodenext','bundler'])assert.ok(done.includes(`${name} as used with 0.0.0: types fit (${way})`),name)
    assert.ok(done.some(d=>d.startsWith(name+'-0.0.0.tgz: ')),name)
  }
})
test('a broken promise is found',t=>{
  const {root,fresh,change}=copy(t),after=(...changes)=>{fresh();for(const c of changes)change(...c);return check(root).problems.join('\n')}
  const core='packages/gen-core/',world='packages/world-builder/'
  // One draw less at the start: everything still works, and every town changes.
  const drawn=after([core+'src/identity.ts','i<12','i<11'])
  assert.match(drawn,/gen-core as used with 0\.0\.0 gives other results\. \/run\/draws/);assert.match(drawn,/world-builder as used with 0\.0\.0 gives other results/)
  assert.match(after([world+'src/shapes.ts','reveal=.22','reveal=.23']),/^world-builder as used with 0\.0\.0 gives other results/)
  assert.match(after([core+'src/index.ts','hash32,','']),/gen-core as used with 0\.0\.0 fails: .*hash32/)
  assert.match(after([core+'src/sequence.ts','readonly targets?:readonly','readonly targets:readonly']),/gen-core as used with 0\.0\.0: types do not fit \(nodenext\)/)
  assert.match(after([core+'CHANGELOG.md','## 0.0.0','## 0.0.1']),/The changelog of gen-core has no entry for 0\.0\.0/)
  assert.match(after([world+'package.json','"gen-core": "0.0.0"','"gen-core": "0.0.1"']),/world-builder names gen-core 0\.0\.1, but here is 0\.0\.0/)
  fresh();writeFileSync(join(root,core,'example/photo.jpg'),Buffer.from([255,216,255,0]));assert.match(check(root).problems.join('\n'),/gen-core packs example\/photo\.jpg, which is not on the list/)
  // Texts for strangers.
  const said=text=>{fresh();change(core+'README.md','## Example',text+'\n\n## Example');return rights(root,{release:false}).problems.join('\n')}
  assert.match(said('See MOD_17.'),/README\.md .*names a card/);assert.match(said('See `src/generative/resolve.ts`.'),/README\.md .*names a place of the repository/);assert.match(said('[Rules](../README.md)'),/README\.md .*links to \.\.\/README\.md, which is not packed/)
  fresh();assert.deepEqual(check(root).problems,[])
})
test('the tools look at their own checkout, or at the one named, from any folder',t=>{
  // Another checkout, whose node_modules are missing. Its types used to be looked up there.
  const {root}=copy(t),tool=resolve('tools/modules/rights.mjs'),run=(...args)=>spawnSync(process.execPath,args,{cwd:root,encoding:'utf8'})
  writeFileSync(join(root,'packages/gen-core/src/stray.ts'),'export const stray=1\n')
  const own=run(tool);assert.equal(own.status,0,own.stdout+own.stderr)
  const named=run(tool,root);assert.equal(named.status,1);assert.match(named.stdout,/gen-core\/dist\/stray\.js \(built\) has no recorded origin/);assert.equal(named.stderr,'')
  rmSync(join(root,'packages/gen-core/src/stray.ts'))
  const packed=run(resolve('tools/modules/pack.mjs'),'world-builder','out');assert.equal(packed.status,0,packed.stderr);assert.equal(packed.stdout.trim(),join(root,'out/world-builder-0.0.0.tgz'))
  assert.equal(run(resolve('tools/modules/boundaries.mjs')).status,0)
})
test('npm refuses to pack in the folder of a package, and says how',t=>{
  const out=mkdtempSync(join(tmpdir(),'mod17-'));t.after(()=>rmSync(out,{recursive:true,force:true}));mkdirSync(join(out,'cache'))
  for(const name of ['gen-core','world-builder']){
    const r=spawnSync('npm',['pack','--dry-run','--offline','--cache',join(out,'cache')],{cwd:join('packages',name),encoding:'utf8'})
    assert.notEqual(r.status,0);assert.match(r.stdout+r.stderr,/Pack with: node tools\/modules\/pack\.mjs/)
  }
})
test('the example says something when it is run by itself, also in a folder with a space',t=>{
  const {root}=copy(t),dir=join(root,'a town');cpSync('packages/world-builder/example',dir,{recursive:true})
  for(const name of ['gen-core','world-builder']){
    const r=spawnSync(process.execPath,[resolve('tools/modules/pack.mjs'),name,root],{encoding:'utf8'});assert.equal(r.status,0,r.stderr)
    mkdirSync(join(root,'node_modules',name),{recursive:true});assert.equal(spawnSync('tar',['-xzf',r.stdout.trim(),'--strip-components=1','-C',join(root,'node_modules',name)]).status,0)
  }
  const r=spawnSync(process.execPath,[join(dir,'town.mjs'),'8'],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/triangles in \d+ sectors/)
})
test('the workflow only checks: these paths, read access, no secret and no release',()=>{
  const text=readFileSync('.github/workflows/packages.yml','utf8'),code=text.replace(/#.*$/gm,'')
  assert.deepEqual([...code.matchAll(/paths: (.*)/g)].map(m=>m[1]),Array(2).fill("['packages/**', 'tools/modules/**']"))
  assert.match(code,/^permissions:\n  contents: read\njobs:/m);assert.equal(code.match(/permissions:/g).length,1)
  assert.doesNotMatch(code,/secrets|publish|login|token|write|pull_request_target/i)
  assert.deepEqual([...code.matchAll(/- run: (.*)/g)].map(m=>m[1]),['npm ci --ignore-scripts','npx --no-install tsc --noEmit -p packages','node tools/modules/check.mjs'])
})
