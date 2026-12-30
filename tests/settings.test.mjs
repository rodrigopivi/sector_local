import assert from 'node:assert/strict'
import test from 'node:test'
import {readSettings} from '../src/settings.ts'

test('walk preferences tolerate unavailable storage and validate fields separately',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const defaults={sensitivity:100,resolution:100,volume:55,voices:90,language:'es',difficulty:'normal'}
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}})
    assert.deepEqual(readSettings(),defaults)
    let raw
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw}})
    for(raw of [undefined,'','null','{','{"resolution":0,"sensitivity":-5}','{"resolution":"60","sensitivity":27}']){
      assert.deepEqual(readSettings(),defaults)
    }
    raw='{"resolution":80,"sensitivity":205}'
    assert.deepEqual(readSettings(),{...defaults,resolution:80})
    raw='{"resolution":60,"sensitivity":25}'
    assert.deepEqual(readSettings(),{...defaults,sensitivity:25,resolution:60})
    raw='{"resolution":200,"sensitivity":200}'
    assert.deepEqual(readSettings(),{...defaults,sensitivity:200})
    raw='{"language":"en","difficulty":"hard","volume":25}'
    assert.deepEqual(readSettings(),{...defaults,language:'en',difficulty:'hard',volume:25})
    for(raw of ['{"language":"fr","difficulty":"constructor"}','{"difficulty":["easy"]}']){
      assert.deepEqual(readSettings(),defaults)
    }
    raw='{"volume":0}'
    assert.equal(readSettings().volume,0)
    raw='{"volume":101}'
    assert.equal(readSettings().volume,55)
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  }
})
