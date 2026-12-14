import test from 'node:test'
import assert from 'node:assert/strict'
import { framePacer } from '../src/framePacing.ts'

for(const fps of [30,60]){
  test(fps+' fps uses the available refresh slots without rounding drift',()=>{
    for(const hz of [30,50,60,75,90,120,144,240]){
      const pacer=framePacer(fps)
      const times=[]
      for(let i=0;i<=hz*10;i++){
        const ms=Math.round(10000*i/hz)/10
        const dt=pacer.step(ms)
        if(dt===undefined)continue
        assert.equal(dt,(ms-(times.at(-1)??ms))/1000)
        times.push(ms)
      }
      assert.equal(times.length,10*Math.min(fps,hz)+1,'display Hz '+hz)
    }
  })
}

test('no duplicate submissions with a frozen clock or burst after a stall',()=>{
  const pacer=framePacer(60)
  assert.equal(pacer.step(1000),0)
  for(let i=0;i<50;i++)assert.equal(pacer.step(1000),undefined)
  assert.equal(pacer.step(8000),7)
  assert.equal(pacer.step(8001),undefined)
  assert.equal(pacer.step(8016.7)!==undefined,true)
  pacer.reset()
  assert.equal(pacer.step(1000000),0)
  assert.equal(pacer.step(1000000),undefined)
})

test('small refresh-rate offsets do not alternate short and long touch frames',()=>{
  for(const hz of [59.94,60.06]){
    const pacer=framePacer(30)
    for(let i=0;i<3600;i++){
      const dt=pacer.step(Math.round(i*10000/hz)/10)
      if(dt)assert.ok(Math.abs(dt-1/30)<.001,'interval '+dt+' at '+hz+' Hz')
    }
  }
})
