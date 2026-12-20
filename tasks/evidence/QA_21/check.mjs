// Replay-independent checks for the six ride recordings.
// Run with node tasks/evidence/QA_21/check.mjs [veh04|results|desktop].
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=name=>readFileSync(new URL(name,import.meta.url))
const routes=JSON.parse(read('routes.json'))
const dir=process.argv[2]??'veh04'
for(const [id,backend] of [['gpu','WebGPU'],['gl','WebGL 2']]){
  if(dir==='desktop' && id!=='gpu')continue
  for(const [route,plan] of Object.entries(routes)){
    const base=dir+'/'+id+'-'+route
    const result=JSON.parse(read(base+'.json'))
    if(dir==='desktop'){
      const device=JSON.parse(read(base+'-device.json'))
      assert.equal(device.renderer,backend)
      assert.equal(device.adapter.fallback,false)
      assert.equal(device.visible,'visible')
      assert.doesNotMatch(device.driver,/SwiftShader|llvmpipe/i)
    }
    assert.equal(result.backend,backend)
    assert.equal(result.route,route)
    assert.equal(result.bike,plan.bike)
    assert.equal(result.finished,true)
    assert.equal(result.dismount,'ok')
    assert.deepEqual(result.errors,[])
    assert.equal(result.offFloorContacts,0)
    assert.equal(result.contactsInColliders,0)
    assert.ok(result.perf.atSpeed.meanMs>0)
    // Draw budgets are checked on both headless rides. Desktop reports
    // the last pass, which can be empty between paced frames.
    if(dir==='desktop'){
      assert.ok(result.perf.atSpeed.cpuMeanMs>0)
      if(!result.perf.atSpeed.drawCalls)console.warn(base+' draw counter unavailable')
    }else assert.ok(result.perf.atSpeed.drawCalls>0)
    assert.ok(result.seconds>0 && result.distance>0)
    assert.ok(Math.abs(result.deepestLean)<=Math.PI/6+.0005)
    const rows=read(base+'-trace.csv').toString().trim().split('\n').slice(1).map(line=>line.split(','))
    const sprint=route==='street'
    const surface=sprint?'cobbles':'paving'
    const target=sprint?11*.85:8
    let reached=false
    for(const [i,row] of rows.entries()){
      const [t,x,z,yaw,v]=row.slice(0,5).map(Number)
      assert.ok([t,x,z,yaw,v].every(Number.isFinite))
      if(i)assert.ok(t>Number(rows[i-1][0]))
      if(row[10]===surface && Math.abs(v-target)<.05)reached=true
    }
    assert.ok(reached,base+' never reached '+target+' m/s on '+surface)
    // The harness uses a 1.5 m finish radius. Allow one 10 Hz trace interval
    // of travel at the recorded top speed when checking the thinned trace.
    const end=plan.path.at(-1)
    const nearest=Math.min(...rows.map(row=>Math.hypot(end.x-row[1],end.z-row[2])))
    assert.ok(nearest<=1.5+.1*result.topSpeed)
    for(const pose of ['mount','speed','lean']){
      const bytes=read(base+'-'+pose+'.jpg')
      assert.equal(bytes.readUInt16BE(),0xffd8)
      assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9)
    }
    console.log(base,result.frames,'frames',result.topSpeed,'m/s',result.stops,result.recoveries,'recoveries')
  }
}
