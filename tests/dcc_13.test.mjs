import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {review} from '../tools/blender/review/check.mjs'
import {schedule} from '../tools/blender/review/plan.mjs'

const read=file=>readFileSync('tasks/evidence/DCC_13/'+file)
const original=JSON.parse(read('report.json'))
const candidate=r=>r.runs.find(run=>run.role==='candidate')

test('fixture report includes every matched pose and never approves a headless run',()=>{
  const result=review(original,read)
  assert.deepEqual(result.issues,[])
  assert.deepEqual(result.differences,[])
  assert.equal(result.status,'recorded')
  assert.ok(result.holds.includes('physical testing pending'))
  assert.ok(!result.holds.includes('manual critique pending'))
  assert.equal(result.summary.length,4)
  for(const run of original.runs){
    assert.deepEqual(run.views.map(v=>v.row),schedule())
    for(const view of run.views){
      assert.ok(view.triangles>=24)
      assert.ok(view.drawCalls>=2)
    }
  }
})
for(const [name,breakIt] of Object.entries({
  'missing view':run=>run.views.splice(1,1),
  'different camera':run=>run.views[0].matrix[12]+=.1,
  'different lighting':run=>run.views[2].row.lighting='overcast',
  'truncated timing':run=>run.views[0].gaps.pop(),
  'silent backend fallback':run=>run.activation.backend='gl',
  'missing teardown':run=>run.teardown.pop(),
  'blank scene':run=>run.views[0].drawCalls=0,
  'wrong image':run=>run.views[1].image=run.views[0].image
})){
  test(name+' invalidates evidence',()=>{
    const report=structuredClone(original)
    breakIt(candidate(report))
    assert.equal(review(report,read).status,'incomplete')
  })
}
test('missing critique, persistent resources and repeat stalls prevent promotion',()=>{
  const report=structuredClone(original)
  report.manualCritique=''
  for(const run of report.runs.filter(r=>r.role==='candidate')){
    run.views[0].gaps.fill(150)
    run.teardown[2].geometries++
  }
  const {holds}=review(report,read)
  for(const reason of ['teardown drift','repeated gap','p95 regression','manual critique pending'])
    assert.ok(holds.some(h=>h.includes(reason)))
})
