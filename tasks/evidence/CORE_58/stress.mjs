import {Worker} from 'node:worker_threads'
import assert from 'node:assert/strict'
import {mounts} from '../ENG_10/mounts.mjs'

// Two busy CPU threads, bounded even if the browser stops responding.
const load=Array.from({length:2},()=>new Worker('const end=Date.now()+1800000;while(Date.now()<end){}',{eval:true}))
try{
  for(let run=1;run<=20;run++){
    const {backend,errors,cases}=await mounts({webgl:true,times:5})
    assert.equal(backend,'WebGL 2')
    assert.deepEqual(errors,[])
    assert.equal(Object.keys(cases).length,7)
    assert.equal(cases['residents, all four'].copied,40)
    assert.ok(cases['M01, shown'].copied>0)
    const changes={}
    for(const [name,{before,grew,shapes}] of Object.entries(cases)){
      if(shapes.raw||Object.keys(grew).length)changes[name]={shapes,grew}
      assert.deepEqual([before['mission state'],before.guests>0],[0,true],name)
      assert.deepEqual(grew,{},JSON.stringify({name,shapes,grew}))
    }
    assert.ok(load.every(w=>w.threadId>0))
    console.log(JSON.stringify({run,cases:7,changes}))
  }
}finally{await Promise.all(load.map(w=>w.terminate()))}
