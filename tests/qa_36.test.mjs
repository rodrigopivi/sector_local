// QA_36. `npm run test:changed` finds the tests that a change can break.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mentions,plan,read,select} from '../tools/tests.mjs'

// In two pieces, or this file would count as a browser test itself.
const CHROME='tools/'+'chrome.mjs'
const files=new Set(['src/a.ts','src/b/index.ts','src/b/c.bin','tools/x.mjs','tests/a.test.mjs','packages/gen-core/src/index.ts'])
const exists=p=>files.has(p)?'file':[...files].some(f=>f.startsWith(p.replace(/\/$/,'')+'/'))?'folder':undefined
const found=(text,file='tests/a.test.mjs')=>[...mentions(file,text,exists)].sort()

test('imports, modules loaded through Vite and files read are followed',()=>{
  assert.deepEqual(found("import {a} from '../src/a.ts'"),['src/a.ts'])
  assert.deepEqual(found("import {a} from './a'\nimport url from './b/c.bin?url'",'src/z.ts'),['src/a.ts','src/b/c.bin'])
  assert.deepEqual(found("await vite.ssrLoadModule('/src/b/index.ts')"),['src/b/index.ts'])
  assert.deepEqual(found("readFileSync('src/b/c.bin')"),['src/b/c.bin'])
  assert.deepEqual(found("import {hash} from 'gen-core'"),['packages/gen-core/src/'])
  assert.deepEqual(found("readdirSync('src',{recursive:true})"),['src/'])
  assert.deepEqual(found("import test from 'node:test'\nconst word='constructor'"),[])
})
test('types leave no trace at run time, so they do not count',()=>{
  assert.deepEqual(found("import type {A} from './a'\nexport type {B} from './b'",'src/z.ts'),[])
})
test('a short name for loading is understood, and an unreadable one follows all of src',()=>{
  const load="const load=n=>server.ssrLoadModule('/src/'+n+'.ts')\n"
  assert.deepEqual(found(load+"await Promise.all(['a','other'].map(load))"),['src/a.ts'])
  assert.deepEqual(found(load+"await load(names[0])"),['src/'])
  assert.deepEqual(found(load+"await load('a')\nawait load(`${n}/build`)"),['src/','src/a.ts'])
})
test('a change reaches tests through other files, folders and circles',()=>{
  const graph=new Map([['src/a.ts',new Set(['src/b.ts'])],['src/b.ts',new Set(['src/a.ts','src/c.ts'])],
    ['tests/near.test.mjs',new Set(['src/c.ts'])],['tests/far.test.mjs',new Set(['src/a.ts'])],['tests/all.test.mjs',new Set(['src/'])],['tests/none.test.mjs',new Set(['src/d.ts'])]])
  assert.deepEqual([...select(['src/c.ts'],graph).steps].sort(),[['tests/all.test.mjs',1],['tests/far.test.mjs',3],['tests/near.test.mjs',1]])
})
test('browser tests wait unless they changed themselves, and a file without a quick test is named',()=>{
  const graph=new Map([['tests/quick.test.mjs',new Set(['src/a.ts'])],['tests/page.test.mjs',new Set(['src/b.ts',CHROME])]]),all=()=>'file'
  assert.deepEqual(plan(['src/a.ts','src/b.ts','README.md'],graph,all),{run:['tests/quick.test.mjs'],browser:['tests/page.test.mjs'],slow:[],uncovered:['src/b.ts']})
  assert.deepEqual(plan(['tests/page.test.mjs'],graph,all).run,['tests/page.test.mjs'])
  // The lockfile can change any result.
  assert.deepEqual(plan(['package-lock.json'],graph,all).uncovered,['package-lock.json'])
  assert.deepEqual(plan(['src/gone.ts'],graph,()=>undefined).uncovered,[])
})
test('a slow test runs only for what it is about',()=>{
  const graph=new Map([['tests/rain.test.mjs',new Set(['src/rain.ts','src/passageLayout.ts'])]]),all=()=>'file'
  assert.deepEqual(plan(['src/passageLayout.ts'],graph,all).slow,['tests/rain.test.mjs'])
  assert.deepEqual(plan(['src/rain.ts'],graph,all).run,['tests/rain.test.mjs'])
})
test('in this repository every test leads somewhere, and a small change stays small',()=>{
  const graph=read(),tests=[...graph.keys()].filter(f=>/^tests\/.*\.test\.mjs$/.test(f))
  assert.ok(tests.length>200)
  assert.ok(plan(['src/rain.ts'],graph).run.includes('tests/rain.test.mjs'))
  assert.ok(plan(['tools/tests.mjs'],graph).run.includes('tests/qa_36.test.mjs'))
  assert.ok(plan(['packages/gen-core/src/identity.ts'],graph).run.length>5)
  assert.ok(plan(['src/gradualDraws.ts'],graph).run.length<tests.length/2)
})
