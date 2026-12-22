import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync,statSync} from 'node:fs'
import {join} from 'node:path'

const script='tools/blender/bootstrap/run.mjs'
const run=(binary,...args)=>spawnSync(process.execPath,[script,...args],{
  encoding:'utf8',env:{...process.env,BLENDER_BIN:binary},timeout:200000
})

test('missing override never falls back to another Blender',()=>{
  const p=run('qa-output/DCC_01/not-installed/blender')
  assert.equal(p.status,1)
  assert.match(p.stderr,/Blender unavailable.*BLENDER_BIN/)
})

test('an executable with the wrong digest is rejected before launch',()=>{
  const p=run(process.execPath)
  assert.equal(p.status,1)
  assert.match(p.stderr,/Blender executable mismatch/)
  assert.equal(p.stdout,'')
})

test('the runner accepts no caller-supplied Python',()=>{
  const p=run(process.execPath,'--python','other.py')
  assert.equal(p.status,1)
  assert.match(p.stderr,/Only --fail-probe/)
})

const binary=process.env.DCC_01_TEST_BIN
test('two separate processes reproduce the asymmetric door in metres',{skip:!binary},()=>{
  const p=run(binary)
  assert.equal(p.status,0,p.stderr)
  const dir=p.stdout.match(/^Run directory (.+)$/m)[1]
  const a=readFileSync(join(dir,'first/report.json'),'utf8')
  assert.equal(a,readFileSync(join(dir,'second/report.json'),'utf8'))
  for(const name of ['first','second'])assert.ok(statSync(join(dir,name,'door.blend')).size>0)
  const scene=JSON.parse(a)
  assert.equal(scene.metresPerUnit,1)
  assert.deepEqual(scene.forward,[0,1,0])
  assert.deepEqual(scene.objects,{
    threshold:[0,0,0],hinge:[-.6,0,1.2],
    leaf:[[-.6,-.04,0],[.6,.04,2.4]],
    handle:[[.42,.04,1.03],[.54,.12,1.07]]
  })
})

test('a Blender Python exception fails the command',{skip:!binary},()=>{
  const p=run(binary,'--fail-probe')
  assert.equal(p.status,1)
  assert.match(p.stderr,/Blender failed \(7\)/)
  assert.match(p.stderr,/Intentional DCC_01 failure/)
  assert.doesNotMatch(p.stdout,/Matched reports/)
})
