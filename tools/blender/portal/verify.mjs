import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {frameStats} from '../../cathedralLoop.mjs'

const [matrix,walking]=process.argv.slice(2)
const load=dir=>JSON.parse(readFileSync(join(dir,'report.json'))).runs
const rows=load(matrix),walks=load(walking)
assert.equal(rows.length,16)
assert.equal(walks.length,10)
const asset=JSON.parse(readFileSync('content/assets/sanFrancisco/portal.json'))
for(const api of ['gpu','gl']){
  for(const touch of [true,false])for(const quality of ['high','low']){
    const pair=['control','study'].map(role=>{
      const run=rows.find(r=>r.api===api&&r.touch===touch&&r.quality===quality&&r.role===role)
      assert.equal(run.backend,api==='gpu'?'WebGPU':'WebGL 2')
      assert.deepEqual(run.errors,[])
      assert.ok(run.bytesAtReady<30000000)
      assert.deepEqual(run.requests.filter(r=>r.path.endsWith('.glb')&&r.path.includes('portal-')).map(r=>r.hash),
        role==='control'?[]:[asset.sha256])
      for(const phase of [0,4])for(const id of ['forecourt','threshold','zela','approach','moral']){
        const key=phase+'-'+id
        const view=run.views[key]
        assert.equal(view.quality,quality)
        assert.equal(view.frames.length,31)
        assert.deepEqual(frameStats(view.frames),view.stats)
        assert.equal(view.meshes.length,1)
        if(role==='control'||id==='moral')assert.equal(view.level,'control')
        if(role==='study'&&id==='threshold')assert.equal(view.level,'near')
        const name=[api,quality,touch?'touch':'desktop',role,key].join('-')+'.jpg'
        const image=readFileSync(join(matrix,name))
        assert.equal(image.readUInt16BE(0),0xffd8)
        assert.equal(image.readUInt16BE(image.length-2),0xffd9)
      }
      return run
    })
    const [base,study]=pair
    for(const [key,view] of Object.entries(base.views)){
      assert.deepEqual(study.views[key].matrix,view.matrix)
      assert.deepEqual(study.views[key].projection,view.projection)
    }
    assert.deepEqual(study.rehearsal.transitions.map(t=>t[2]),['control','middle','near','middle','control'])
    assert.equal(study.rehearsal.visits.length,20)
    for(const [i,[name,count]] of study.rehearsal.visits.entries()){
      assert.equal(name,i%2?'SanFranciscoDoor':'SanFranciscoPortal-near')
      assert.equal(count,5)
    }
  }
  for(const fault of ['','bad','missing','cancel','default']){
    const run=walks.find(r=>r.api===api&&r.fault===fault)
    assert.deepEqual(run.errors,[])
    if(fault==='default'){
      assert.ok(!run.requests.some(r=>/portalStudy-|portal-.*glb/.test(r.path)))
      continue
    }
    assert.equal(run.state,fault==='cancel'?'control':fault?'fallback':'near')
    assert.deepEqual(run.stop,[69,2.62325,-453.33])
    assert.equal(run.rises.length,5)
  }
}
console.log('80 pairs, 8 sweeps, 80 rollbacks and 10 walk launches verified')
