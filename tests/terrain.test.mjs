import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3, PerspectiveCamera} from 'three/webgpu'
import {terrainGeometry} from '../src/terrainGeometry.ts'

const {peaks}=JSON.parse(readFileSync('assets/terrain/peaks.json','utf8'))
const {root,g}=terrainGeometry(peaks)
const positions=g.getAttribute('position')
const vertex=i=>new Vector3().fromBufferAttribute(positions,i)
test('horizon closes at both elevations and wraps exactly once',()=>{
  for(const i of [0,1])assert.ok(vertex(i).distanceTo(vertex(positions.count-2+i))<.001)
  const u=g.getAttribute('uv')
  assert.equal(u.getX(0),0)
  assert.equal(u.getX(u.count-1),1)
  for(let i=2;i<u.count;i+=2)assert.ok(u.getX(i)>u.getX(i-2))
})
test('fixed skyline vertices and eruption anchor match the surveyed bearings',()=>{
  const camera=new PerspectiveCamera()
  for(const [name,p] of Object.entries(peaks)){
    const local=(Math.atan2(p.x,-p.z)*180/Math.PI+380)%360
    assert.ok(Math.abs(local-p.bearing)<.01)
    let closest=Infinity
    for(let i=0;i<positions.count;i+=2){
      const v=vertex(i)
      closest=Math.min(closest,Math.hypot(v.x-p.x,v.z-p.z))
    }
    assert.ok(closest<.005)
  }
  const misti=root.getObjectByName('Misti eruption origin')
  for(const [x,z,between] of [[0,54,false],[-54,32,true],[61,-40,false]]){
    camera.position.set(x,1.65,z)
    camera.lookAt(0,0,0)
    const top=misti.getWorldPosition(new Vector3())
    assert.deepEqual(top.toArray(),[peaks.Misti.x,peaks.Misti.y,peaks.Misti.z])
    const hit=x+(-72-z)*(top.x-x)/(top.z-z)
    assert.equal(hit>-20 && hit<32,between)
  }
})
