import { Object3D, Vector3 } from 'three/webgpu'
import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,cascade,alignHorn,veilPoint,streams,dropPosition,splashPosition,splashDuration} from '../src/fountainModel.ts'

test('each stream clears its rim and lands in the next basin',()=>{
  for(let i=1;i<levels.length;i++){
    const {point,duration}=cascade(i)
    assert.deepEqual(point(0),[levels[i].radius,levels[i].height])
    const [radius,y]=point(1)
    assert.ok(radius>levels[i].radius && radius<levels[i-1].radius-.05)
    assert.ok(Math.abs(y-levels[i-1].height)<1e-8)
    assert.ok(Math.abs(levels[i].height-y-4.905*duration**2)<1e-8)
  }
})

test('projected horn axis follows positive Three.js rotation about Y',()=>{
  const figure=new Object3D(),marker=new Object3D()
  for(const yaw of [0,-.52,Math.PI/2,Math.PI,-Math.PI/2]){
    alignHorn(figure,marker,yaw)
    const {x,z}=marker.position
    const direction=figure.getWorldDirection(new Vector3())
    assert.ok(direction.distanceTo(new Vector3(x,0,z).normalize())<1e-8)
    assert.ok(Math.abs(Math.hypot(x,z)-13)<1e-8)
    assert.ok(Math.abs(x*Math.sin(yaw)+z*Math.cos(yaw)-13)<1e-8)
  }
})

test('all jets, ripples and splash arcs stay inside their receiving lips',()=>{
  const p=new Vector3()
  let count=0
  for(let index=1;index<levels.length;index++){
    const jets=streams(index),to=levels[index-1]
    assert.ok(new Set(jets.map(s=>s.land.toFixed(3))).size>10)
    for(const s of jets){
      assert.ok(s.spread>0 && s.land+s.spread<=to.radius-.055+1e-8)
      for(let k=0;k<35;k++){
        const seed=count*37+k
        const splash=k>=28
        const duration=splash?splashDuration(s,seed):s.duration
        for(let n=0;n<=20;n++){
          const t=n/20
          if(splash)splashPosition(s,t,seed,p)
          else dropPosition(s,t,seed,p)
          const expected=splash?to.height+4.905*duration**2*t*(1-t):s.height-4.905*(duration*t)**2
          assert.ok(Math.abs(p.y-expected)<1e-8)
          assert.ok(Math.hypot(p.x,p.z)+s.width*1.12<to.radius-.05)
        }
        assert.ok(Math.abs(p.y-to.height)<1e-8)
      }
      count++
    }
  }
  assert.equal(count,116)
})

test('both edges of the water sheets follow each drop into the receiving bowl',()=>{
  for(let i=1;i<levels.length;i++){
    for(const s of streams(i)){
      for(const side of [-1,1]){
        for(let step=0;step<=16;step++){
          const t=step/16
          const [x,y,z]=veilPoint(s,t,side)
          assert.ok(Math.hypot(x,z)<levels[i-1].radius-.05)
          assert.ok(Math.abs(y-(s.height-4.905*(t*s.duration)**2))<1e-8)
          assert.ok(Math.abs(x*s.x+z*s.z-s.radius-s.travel*t)<1e-8)
        }
      }
    }
  }
})
