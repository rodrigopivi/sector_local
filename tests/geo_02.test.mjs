import {test} from 'node:test'
import assert from 'node:assert/strict'
import {toGround,toLatLon,toY,fitPlan} from '../tools/geo/coordinates/frame.mjs'

function near(actual,expected){
  assert.ok(Math.hypot(...actual.map((v,i)=>v-expected[i]))<.001)
}
test('fountain origin, handedness and unrounded inverse across the pilot',()=>{
  near(toGround([-16.398827,-71.536964],'WGS84'),[0,0])
  near(toGround([-16.397827,-71.536964],'WGS84'),[-37.848,-103.986])
  near(toGround([-16.398827,-71.535964],'WGS84'),[100.387,-36.538])
  for(const point of [[58,-120.75],[-57.2,-431.4],[68.8,-431.7],[0,0]])
    near(toGround(toLatLon(point),'WGS84'),point)
})
test('reject swapped axes, unspecified datums and uncalibrated heights',()=>{
  assert.throws(()=>toGround([-71.536964,-16.398827],'WGS84'))
  assert.throws(()=>toGround([-16.398827,-71.536964]))
  const origin={metres:100,datum:'fixture'}
  assert.equal(toY({...origin,metres:99},origin),-1)
  assert.throws(()=>toY({metres:99},origin))
  assert.throws(()=>toY({metres:99,datum:'other'},origin))
})
test('fit a rotated and translated synthetic block and predict the unused corner',()=>{
  const {project,scale}=fitPlan([[10,20,5,3],[11,20,5,1],[10,21,3,3]])
  near(project([11,21]),[3,1])
  assert.ok(Math.abs(scale-2)<1e-10)
  assert.throws(()=>fitPlan(Array(3).fill([0,0,0,0])))
})
