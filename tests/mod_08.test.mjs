// MOD_08. gen-core installed from a packed file in an empty project, without this repository.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pack} from '../tools/modules/pack.mjs'
import {play,read} from '../packages/gen-core/example/ferry.mjs'

const text=readFileSync('packages/gen-core/example/ferry.json','utf8')
const expected=['loaded boat and person','yes next','take rope part','take oar next','sink back','take oar part','take rope next','land end','left over 0']
test('the example plays from the sources, and tells where a mistake is',async()=>{
  const {log,scene,ended}=await play(text)
  assert.deepEqual(log,expected);assert.ok(ended);assert.deepEqual(scene.map(r=>r.id),['blue','ferryman']);assert.equal(scene[0].length,4)
  const wrong=(change,code,at)=>{const p=JSON.parse(text);change(p.records);assert.throws(()=>read(JSON.stringify(p)),e=>{assert.deepEqual([e.code,e.at],[code,at],e.message);return true})}
  wrong(r=>{r[1].in='red'},'missing','/records/1/in');wrong(r=>{r[0].colour='green'},'variant','/records/0/colour');wrong(r=>{r[0].sails=2},'schema','/records/0/sails')
  wrong(r=>{r[2].stages[2].retry.to='nowhere'},'missing','/records/2/stages/2/retry/to')
})
test('the packed file works alone, with the same result, in plain Node and for the compiler',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'mod08-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=pack('gen-core',dir),npm=args=>execFileSync('npm',args,{cwd:dir,encoding:'utf8'})
  writeFileSync(join(dir,'package.json'),'{"private":true,"type":"module"}')
  npm(['install','--offline','--ignore-scripts','--no-audit','--no-fund',file])
  const at=join(dir,'node_modules/gen-core')
  assert.deepEqual(readdirSync(join(dir,'node_modules')).filter(f=>!f.startsWith('.')),['gen-core'])
  assert.deepEqual(readdirSync(at).sort(),['CHANGELOG.md','README.md','dist','example','package.json'])
  const all=readdirSync(at,{recursive:true}).filter(f=>/\.(js|ts|json|mjs)$/.test(f)).map(f=>readFileSync(join(at,f),'utf8')).join('\n')
  assert.doesNotMatch(all,/arequipa|aqp|\/Users\/|from ['"]three/i)
  // No page and no network exist here. Any use of them would throw.
  writeFileSync(join(dir,'run.mjs'),`for(const k of ['fetch','navigator','WebSocket','localStorage'])Object.defineProperty(globalThis,k,{get(){throw Error('used '+k)}})
const {play,read}=await import('./node_modules/gen-core/example/ferry.mjs')
const text=(await import('node:fs')).readFileSync('node_modules/gen-core/example/ferry.json','utf8')
console.log(JSON.stringify({...await play(text),records:read(text)}))`)
  const run=spawnSync(process.execPath,['run.mjs'],{cwd:dir,encoding:'utf8'});assert.equal(run.status,0,run.stderr)
  const alone=JSON.parse(run.stdout),here=JSON.parse(JSON.stringify({...await play(text),records:read(text)}));assert.deepEqual(alone,here)
  writeFileSync(join(dir,'use.ts'),`import {advance,begin,streams,type Stage} from 'gen-core'
const stages:readonly Stage[]=[{id:'a',events:['go']}]
const [state,what]=advance(stages,begin(stages),'go')
const at:string|null=state.at,said:'ignored'|'part'|'back'|'next'|'end'=what
export const x:number=streams('x/1').stream({generatorVersion:1,worldSeed:1,packId:'p',recordId:'r',feature:'f'}).float()
export {at,said}
// @ts-expect-error a stage needs events
export const bad:Stage={id:'a'}`)
  const check=spawnSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'--noEmit','--strict','--module','nodenext','--target','es2022','--lib','es2022,dom','use.ts'],{cwd:dir,encoding:'utf8'})
  assert.equal(check.status,0,check.stdout)
})
