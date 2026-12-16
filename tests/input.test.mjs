import test from 'node:test'
import assert from 'node:assert/strict'
import {actionState,bindings} from '../src/input.ts'

test('each device binding emits a single press and release, including future actions',()=>{
  const events=[]
  const state=actionState((action,pressed)=>events.push([action,pressed]))
  const expected={KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',ShiftLeft:'sprint',ShiftRight:'sprint',
    KeyE:'interact',KeyH:'hint',KeyF:'flashlight',KeyR:'reload',Mouse0:'shoot',Mouse2:'aim',KeyC:'center',Space:'jump'}
  assert.deepEqual(bindings,expected)
  for(const [key,action] of Object.entries(expected)){
    state.press(key,bindings[key])
    state.press(key,bindings[key])
    assert.equal(state.down(action),true)
    state.clear()
    state.release(key)
    assert.deepEqual(events.splice(0),[[action,true],[action,false]])
  }
})
test('lifting a thumb does not release a held keyboard action',()=>{
  const events=[]
  const state=actionState((action,pressed)=>events.push([action,pressed]))
  state.press('pad','sprint')
  state.press('ShiftLeft','sprint')
  state.release('pad')
  assert.equal(state.down('sprint'),true)
  state.clear()
  assert.deepEqual(events,[['sprint',true],['sprint',false]])
})
