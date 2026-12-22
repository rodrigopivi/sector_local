import test from 'node:test'
import assert from 'node:assert/strict'
import {heldPointer} from '../src/heldPointer.ts'

function setup({capture=true,accept=()=>true}={}){
  const control=new EventTarget(),host=new EventTarget(),log=[]
  control.setPointerCapture=()=>{if(!capture)throw new DOMException('gone','NotFoundError')}
  const fire=(target,type,props)=>target.dispatchEvent(Object.assign(new Event(type),{pointerType:'touch',button:0,buttons:1,...props}))
  const held=heldPointer(control,{accept,start:e=>log.push('start '+e.pointerId),move:e=>log.push('move '+e.pointerId),end:()=>log.push('end')},host)
  return {held,log,take:()=>log.splice(0),
    down:(pointerId,more)=>fire(control,'pointerdown',{pointerId,...more}),move:(pointerId,more)=>fire(host,'pointermove',{pointerId,...more}),
    up:pointerId=>fire(host,'pointerup',{pointerId}),cancel:pointerId=>fire(host,'pointercancel',{pointerId}),lost:pointerId=>fire(control,'lostpointercapture',{pointerId}),
    touches:(type,own,others=0)=>fire(host,type,{touches:[...Array(own).fill({target:control}),...Array(others).fill({target:host})]})}
}

test('one finger leads until it lifts, and ends once',()=>{
  const g=setup()
  g.down(1);g.touches('touchstart',1);g.move(1);g.move(9);g.up(1);g.lost(1);g.touches('touchend',0);g.move(1)
  assert.deepEqual(g.take(),['start 1','move 1','end'])
})

test('a new finger leads although the old one never ended',()=>{
  const g=setup()
  g.down(1);g.touches('touchstart',1);g.move(1)
  g.down(2);g.touches('touchstart',1);g.move(2);g.up(2);g.move(1)
  assert.deepEqual(g.take(),['start 1','move 1','end','start 2','move 2','end'])
})

test('a lost finger lets go at the next touch anywhere',()=>{
  for(const type of ['touchstart','touchend','touchcancel']){
    const g=setup()
    g.down(1);g.touches('touchstart',1)
    g.touches(type,0,1)
    assert.deepEqual(g.take(),['start 1','end'],type)
  }
})

test('a finger that stays down leads again when it moves, but only if accepted',()=>{
  let open=true
  const g=setup({accept:()=>open})
  g.down(1);g.held.release();g.held.release();open=false;g.move(1);open=true;g.move(1);g.move(1);g.up(1)
  assert.deepEqual(g.take(),['start 1','end','start 1','move 1','end'])
})

test('when the newer of two fingers lifts, the older leads from where it moves next',()=>{
  const g=setup()
  g.down(1);g.touches('touchstart',1);g.down(2);g.touches('touchstart',2);g.move(1);g.up(2);g.touches('touchend',1);g.move(1);g.move(1)
  assert.deepEqual(g.take(),['start 1','end','start 2','end','start 1','move 1'])
})

test('a refused capture, a cancelled touch and a mouse released outside all end cleanly',()=>{
  const g=setup({capture:false})
  g.down(1);g.move(1);g.cancel(1)
  g.down(5,{pointerType:'mouse'});g.move(5,{pointerType:'mouse'});g.move(5,{pointerType:'mouse',buttons:0});g.move(5,{pointerType:'mouse'})
  assert.deepEqual(g.take(),['start 1','move 1','end','start 5','move 5','end'])
})
