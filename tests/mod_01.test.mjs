// MOD_01. The module map on a small made-up project.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {mapProject,summary} from '../tools/modules/map.mjs'

const root=mkdtempSync(join(tmpdir(),'mod01-'))
test.after(()=>rmSync(root,{recursive:true,force:true}))
const project={
  'index.html':'<script type="module" src="./src/main.ts"></script>',
  'package.json':'{"dependencies":{"three":"1"},"scripts":{}}',
  'src/main.ts':`import {a} from './a'
import {Mesh} from 'three/webgpu'
import type {Shape} from './shape'
import {Size} from './size'
import wood from '../assets/wood.png?url'
const size:Size=1
a(new Mesh(),wood,size)
if(location.hash)import('./late').then(m=>m.late())
if(import.meta.env.DEV)import('./dev')
fetch('./packs/'+size+'/pack.json')
new Worker(new URL('./worker.ts',import.meta.url))`,
  // a and b need each other. shape and main only share a type.
  'src/a.ts':`import {b} from './b'
export const a=(...all:unknown[])=>b(all)
export const forgotten=()=>1
export const inside=2
export const checked=()=>inside
export const loaded=()=>3`,
  'src/b.ts':`import {a} from './a'
export const b=(x:unknown)=>x?a:0`,
  'src/shape.ts':`import {Size} from './size'
import type {} from './main'
export type Shape={size:Size}`,
  'src/size.ts':`import type {Shape} from './shape'
export type Size=number
export const of=(s:Shape)=>s.size`,
  'src/late.ts':`export const late=(location:string)=>location`,
  'src/dev.ts':`window.document.title=localStorage.name`,
  'src/worker.ts':'export {}',
  'src/orphan.ts':`export {loaded as again} from './a'`,
  'public/packs/1/pack.json':'{}',
  'public/lost.txt':'x',
  'assets/wood.png':'x','assets/source.png':'x',
  'tools/make.mjs':`readFile('assets/source.png')`,
  'tests/a.test.mjs':`import {checked} from '../src/a.ts'
// forgotten is only a word in this comment
const load=name=>vite.ssrLoadModule('/src/'+name+'.ts')
const {loaded}=await load('a')`,
}
for(const [path,text] of Object.entries(project)){
  mkdirSync(dirname(join(root,path)),{recursive:true})
  writeFileSync(join(root,path),text)
}
const map=mapProject(root)
const paths=list=>list.map(x=>x.path)
const uses=file=>Object.fromEntries((map.files[file].uses??[]).map(u=>[u.to,u.kind+(u.type?' type':'')+(u.dev?' dev':'')]))

test('a ring of values is a cycle, a ring that needs types is told apart',()=>{
  assert.deepEqual(map.cycles.value,[{files:['src/a.ts','src/b.ts'],ring:['src/a.ts','src/b.ts','src/a.ts']}])
  assert.deepEqual(map.cycles.withDynamicImports,[])
  assert.ok(map.cycles.withTypes.some(c=>c.files.includes('src/shape.ts')&&c.files.includes('src/size.ts')))
})
test('imports of every kind are followed',()=>{
  assert.deepEqual(uses('src/main.ts'),{'assets/wood.png':'asset','public/packs/1/pack.json':'folder','src/a.ts':'static',
    'src/dev.ts':'dynamic dev','src/late.ts':'dynamic','src/shape.ts':'static type','src/size.ts':'static type','src/worker.ts':'worker'})
  assert.equal(uses('tests/a.test.mjs')['src/a.ts'],'static')
  assert.deepEqual(map.missing,[])
})
test('files the page cannot reach, and files it reaches in development or as types only',()=>{
  assert.deepEqual(paths(map.unreachable),['src/orphan.ts'])
  assert.deepEqual(paths(map.developmentOnly),['src/dev.ts'])
  assert.deepEqual(paths(map.typesOnly),['src/shape.ts','src/size.ts'])
})
test('exports nobody uses, and exports only tests use',()=>{
  const {unused,testOnly}=map.exports,name=x=>x.path+' '+x.name+(x.usedInside?' inside':'')
  assert.deepEqual(unused.map(name),['src/a.ts forgotten','src/a.ts inside inside','src/orphan.ts again','src/size.ts of'])
  assert.deepEqual(testOnly.map(name),['src/a.ts checked','src/a.ts loaded'])
  assert.deepEqual(testOnly[0].by,['tests/a.test.mjs'])
  // The comment is no use, but the count tells a reader to look.
  assert.equal(unused[0].wordElsewhere,1)
})
test('browser globals and Three.js, not names that only look the same',()=>{
  assert.deepEqual(map.files['src/main.ts'].globals,{Worker:1,fetch:1,location:1})
  assert.equal(map.files['src/late.ts'].globals,undefined)
  assert.deepEqual(map.files['src/dev.ts'].globals,{document:1,localStorage:1,window:1})
  assert.equal(map.files['src/main.ts'].three,'values')
})
test('public files and assets nothing names, or only tools',()=>{
  assert.deepEqual(paths(map.assets.unreferenced),['public/lost.txt'])
  assert.deepEqual(paths(map.assets.notInGame),['assets/source.png'])
})
test('the result is the same twice and has a summary',()=>{
  assert.equal(JSON.stringify(mapProject(root)),JSON.stringify(map))
  assert.match(summary(map),/Import cycles: 1 between values/)
})
