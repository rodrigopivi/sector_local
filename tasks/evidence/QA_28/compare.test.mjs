// QA_28 • Regression tests for pilotReview.mjs score(): evidence that is missing,
// short or malformed must give INCOMPLETE, never PASS.
//
//   node --test tasks/evidence/QA_28/compare.test.mjs
//
// Fixtures are copies of the committed pre-fix baseline, edited in a temporary
// directory. A "clean" fixture removes the stalls and the keeper light, so it
// should PASS with keeperLights 0. Each test then breaks one thing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {score,REQUIRED,MIN_SAMPLES} from '../../../tools/generative/pilotReview.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const BASELINE=join(here,'regression','baseline-24a9d01')
const scratch=mkdtempSync(join(tmpdir(),'qa28-score-'))
test.after(()=>rmSync(scratch,{recursive:true,force:true}))

let serial=0
function fixture(edit=()=>{}){
  const dir=join(scratch,String(serial++))
  cpSync(BASELINE,dir,{recursive:true,filter:p=>!p.includes('/views')})
  const r=f=>JSON.parse(readFileSync(join(dir,f+'.json'),'utf8'))
  const w=(f,v)=>writeFileSync(join(dir,f+'.json'),JSON.stringify(v))
  // Clean: no stalls, no keeper light anywhere.
  for(const m of ['gpu','gl']){
    const f=r('firstride-'+m)
    for(const s of f.samples){s.pedalGap=16.8;s.keeperLights=0;s.sceneLights={DirectionalLight:1}}
    w('firstride-'+m,f)
    const j=r('jumplog-'+m)
    for(const x of j.runs)if(x.condition==='pilot')x.worstGap=j.runs.find(c=>c.condition==='control'&&c.run===x.run).worstGap
    w('jumplog-'+m,j)
    const p=r('probe-'+m)
    p.mounted.lights=0
    for(const h of p.handoffs){h.fill=0;h.lightsBefore=0;h.sceneLightsBefore={DirectionalLight:1};h.sceneLightsDuring={DirectionalLight:1}}
    for(const v of p.visits)v.lights=0
    w('probe-'+m,p)
    const fc=r('face-'+m)
    for(const s of fc.samples)s.keeperLights=0
    w('face-'+m,fc)
    for(const o of ['forward','reverse']){
      const c=r('cold-'+m+'-'+o)
      for(const s of c.samples)if(s.name==='mercaderes'||s.name==='portales')s.greetGap=16.8
      w('cold-'+m+'-'+o,c)
    }
  }
  edit({dir,r,w})
  return dir
}
const run=(dir,keeperLights=0)=>score(BASELINE,dir,{keeperLights})

test('the clean fixture passes, so every other result here is caused by its one edit',()=>{
  const v=run(fixture())
  assert.deepEqual(Object.entries(v.checks).filter(([,c])=>c.pass!==true).map(([k,c])=>[k,c.incomplete]),[])
  assert.equal(v.result,'PASS')
})

test('the committed baseline still scores HOLD with its original keeper light',()=>{
  assert.equal(run(BASELINE,1).result,'HOLD')
})

test('each missing fix report gives INCOMPLETE and is named',()=>{
  for(const f of REQUIRED.fix){
    const dir=fixture(({dir})=>rmSync(join(dir,f+'.json')))
    const v=run(dir)
    assert.equal(v.result,'INCOMPLETE',f)
    assert.ok(v.missing.includes('fix/'+f),f)
  }
})

test('a missing control face report gives INCOMPLETE',()=>{
  const dir=fixture()
  const control=join(scratch,'control-without-face')
  cpSync(BASELINE,control,{recursive:true,filter:p=>!p.includes('/views')})
  rmSync(join(control,'face-gl.json'))
  const v=score(control,dir,{keeperLights:0})
  assert.equal(v.result,'INCOMPLETE')
  assert.ok(v.missing.includes('control/face-gl'))
})

test('empty firstride samples give INCOMPLETE, not PASS',()=>{
  for(const m of ['gpu','gl']){
    const v=run(fixture(({r,w})=>{const f=r('firstride-'+m);f.samples=[];w('firstride-'+m,f)}))
    assert.equal(v.checks['firstride-'+m].pass,null)
    assert.equal(v.result,'INCOMPLETE')
  }
})

test('empty cold samples give INCOMPLETE for both greeting and downloads',()=>{
  for(const o of ['forward','reverse'])for(const m of ['gpu','gl']){
    const v=run(fixture(({r,w})=>{const c=r('cold-'+m+'-'+o);c.samples=[];w('cold-'+m+'-'+o,c)}))
    assert.equal(v.checks['greeting-'+m+'-'+o].pass,null,o+m)
    assert.equal(v.checks['downloads-'+m+'-'+o].pass,null,o+m)
    assert.equal(v.result,'INCOMPLETE')
  }
})

test('fewer than the minimum samples gives INCOMPLETE',()=>{
  const short=fixture(({r,w})=>{
    const f=r('firstride-gl')
    const kept=[];const seen={}
    for(const s of f.samples){seen[s.condition]=(seen[s.condition]??0)+1;if(s.condition!=='plain'||seen.plain<MIN_SAMPLES)kept.push(s)}
    f.samples=kept;w('firstride-gl',f)
  })
  assert.equal(run(short).result,'INCOMPLETE')
  const cold=fixture(({r,w})=>{const c=r('cold-gl-reverse');const last=c.samples.findLastIndex(s=>s.name==='portales');c.samples.splice(last,1);w('cold-gl-reverse',c)})
  assert.equal(run(cold).checks['greeting-gl-reverse'].pass,null)
  const jumps=fixture(({r,w})=>{const j=r('jumplog-gpu');j.runs=j.runs.filter(x=>x.condition!=='pilot-warm');w('jumplog-gpu',j)})
  assert.equal(run(jumps).checks['jumps-gpu'].pass,null)
  const pairs=fixture(({r,w})=>{const x=r('matched-gl');x.pairs=x.pairs.slice(0,2);w('matched-gl',x)})
  assert.equal(run(pairs).checks['p95-gl'].pass,null)
  const visits=fixture(({r,w})=>{const p=r('probe-gpu');p.visits=p.visits.slice(0,9);w('probe-gpu',p)})
  assert.equal(run(visits).checks['lifetime-gpu'].pass,null)
  const handoff=fixture(({r,w})=>{const p=r('probe-gl');p.handoffs=p.handoffs.filter(h=>h.how!=='Terminar');w('probe-gl',p)})
  assert.equal(run(handoff).checks['camera-gl'].pass,null)
  const cases=fixture(({r,w})=>{const n=r('negative');delete n.cases[Object.keys(n.cases)[0]];w('negative',n)})
  assert.equal(run(cases).checks.negative.pass,null)
  const steps=fixture(({r,w})=>{const x=r('route-touch');x.steps=x.steps.filter(s=>s.name!=='reload');w('route-touch',x)})
  assert.equal(run(steps).checks['route-touch'].pass,null)
  const phase=fixture(({r,w})=>{const f=r('face-gpu');f.samples=f.samples.filter(s=>s.phase!=='rain');w('face-gpu',f)})
  assert.equal(run(phase).checks['face-gpu'].pass,null)
})

test('null or non-numeric measurements give INCOMPLETE',()=>{
  const v=run(fixture(({r,w})=>{const f=r('firstride-gpu');f.samples.find(s=>s.condition==='greeted').pedalGap=null;w('firstride-gpu',f)}))
  assert.equal(v.checks['firstride-gpu'].pass,null)
  const c=run(fixture(({r,w})=>{const x=r('cold-gl-forward');x.samples.find(s=>s.name==='mercaderes').greetGap='slow';w('cold-gl-forward',x)}))
  assert.equal(c.checks['greeting-gl-forward'].pass,null)
})

test('unreadable reports count as missing',()=>{
  const v=run(fixture(({dir})=>writeFileSync(join(dir,'storage.json'),'{"untouched":tr')))
  assert.equal(v.result,'INCOMPLETE')
  assert.ok(v.missing.includes('fix/storage'))
})

test('unrecorded keeper light counts give INCOMPLETE',()=>{
  const v=run(fixture(({r,w})=>{const f=r('firstride-gl');for(const s of f.samples)delete s.keeperLights;w('firstride-gl',f)}))
  assert.equal(v.checks['firstride-gl'].pass,null)
  const face=run(fixture(({r,w})=>{const f=r('face-gl');for(const s of f.samples)delete s.keeperLights;w('face-gl',f)}))
  assert.equal(face.checks['face-gl'].pass,null)
})

test('a keeper light in the fixed session gives HOLD',()=>{
  const atMount=run(fixture(({r,w})=>{const p=r('probe-gl');p.mounted.lights=1;w('probe-gl',p)}))
  assert.equal(atMount.checks['lifetime-gl'].pass,false)
  assert.equal(atMount.result,'HOLD')
  const during=run(fixture(({r,w})=>{const p=r('probe-gpu');p.handoffs[1].fill=1;w('probe-gpu',p)}))
  assert.equal(during.checks['lifetime-gpu'].pass,false)
  const changedSet=run(fixture(({r,w})=>{const p=r('probe-gpu');p.handoffs[0].sceneLightsDuring={DirectionalLight:1,PointLight:1};w('probe-gpu',p)}))
  assert.equal(changedSet.checks['lifetime-gpu'].pass,false)
  const riding=run(fixture(({r,w})=>{const f=r('firstride-gpu');f.samples.find(s=>s.condition==='plain').keeperLights=1;w('firstride-gpu',f)}))
  assert.equal(riding.checks['firstride-gpu'].pass,false)
  const face=run(fixture(({r,w})=>{const f=r('face-gl');f.samples[1].keeperLights=1;w('face-gl',f)}))
  assert.equal(face.checks['face-gl'].pass,false)
})

test('a pilot-only stall gives HOLD, and one the control shares does not',()=>{
  const stall=run(fixture(({r,w})=>{const f=r('firstride-gl');f.samples.filter(s=>s.condition==='plain').slice(0,2).forEach(s=>s.pedalGap=150);w('firstride-gl',f)}))
  assert.equal(stall.checks['firstride-gl'].pass,false)
  const shared=run(fixture(({r,w})=>{const f=r('firstride-gl');f.samples.filter(s=>s.condition==='plain'||s.condition==='control').forEach(s=>s.pedalGap=150);w('firstride-gl',f)}))
  assert.equal(shared.checks['firstride-gl'].pass,true)
  const exactly=run(fixture(({r,w})=>{const f=r('firstride-gl');f.samples.filter(s=>s.condition==='plain').forEach(s=>s.pedalGap=100);w('firstride-gl',f)}))
  assert.equal(exactly.checks['firstride-gl'].pass,true,'100.0 ms is not above 100 ms')
  const greeting=run(fixture(({r,w})=>{const c=r('cold-gl-reverse');c.samples.filter(s=>s.name==='portales').slice(0,2).forEach(s=>s.greetGap=216.7);w('cold-gl-reverse',c)}))
  assert.equal(greeting.checks['greeting-gl-reverse'].pass,false)
  const jumps=run(fixture(({r,w})=>{const j=r('jumplog-gl');j.runs.filter(x=>x.condition==='pilot').forEach(x=>x.worstGap=483);w('jumplog-gl',j)}))
  assert.equal(jumps.checks['jumps-gl'].pass,false)
})

test('a failure outranks missing evidence',()=>{
  const v=run(fixture(({dir,r,w})=>{
    rmSync(join(dir,'storage.json'))
    const f=r('firstride-gpu');f.samples.filter(s=>s.condition==='greeted').forEach(s=>s.pedalGap=283);w('firstride-gpu',f)
  }))
  assert.equal(v.result,'HOLD')
})

test('the fixture source is the committed baseline',()=>{
  const names=readdirSync(BASELINE).filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5))
  for(const f of [...REQUIRED.fix,...REQUIRED.control])assert.ok(names.includes(f),f)
})
