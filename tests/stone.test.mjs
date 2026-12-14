import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three/webgpu'
import {cutBlock,slabPaving,slabSpan} from '../src/stone.ts'

test('chamfers preserve the masonry envelope and threshold height',()=>{
  for(const [w,h,d,horizontal] of [[1.43,.577,.33,false],[6.6,.139,2.25,true],[.8,.02,.931,true],[.012,.03,.33,false]]){
    const g=cutBlock(w,h,d,.009,horizontal)
    g.computeBoundingBox()
    const size=g.boundingBox.getSize(new Vector3())
    assert.ok(size.distanceTo(new Vector3(w,h,d))<1e-6)
    assert.ok(g.boundingBox.getCenter(new Vector3()).length()<1e-6)
    const pos=g.getAttribute('position')
    const v=i=>new Vector3().fromBufferAttribute(pos,i)
    for(let i=0;i<pos.count;i+=3){
      const normal=v(i+1).sub(v(i)).cross(v(i+2).sub(v(i))).normalize()
      assert.ok(normal.dot(new Vector3().fromBufferAttribute(g.getAttribute('normal'),i))>.999)
    }
  }
})

test('paving has staggered recessed joints, linear roughness and matching mipmaps',()=>{
  const m=slabPaving()
  assert.equal(slabSpan,5.6)
  assert.equal(m.roughnessMap,m.aoMap)
  for(const map of [m.map,m.aoMap,m.normalMap]){
    assert.equal(map.image.width,1024)
    assert.equal(map.image.height,1024)
    assert.equal(map.generateMipmaps,true)
  }
  const channel=(x,y,c)=>m.aoMap.image.data[4*(1024*y+x)+c]
  assert.ok(channel(128,52,0)<channel(192,52,0))
  assert.ok(channel(128,155,0)>channel(192,155,0))
  assert.notEqual(channel(48,52,1),channel(192,52,1))
  assert.equal(channel(48,52,2),0)
})
