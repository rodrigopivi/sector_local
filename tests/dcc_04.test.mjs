import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {sample,materials,maps,digest,root} from '../tools/blender/baking/encode.mjs'

const evidence='tasks/evidence/DCC_04/'
const json=f=>JSON.parse(readFileSync(f))
const meta=json(evidence+'maps.json')
const stats=json(evidence+'report.json')
const names=materials.flatMap(m=>maps.map(k=>m+'-'+k))

test('linear color filters before sRGB encoding, scalar channels remain linear',()=>{
  const data=[0,0,0,1,1,1,0,0,0,1,1,1]
  assert.deepEqual([...sample(data,2,1,'color')],[188,188,188,255])
  assert.deepEqual([...sample([1,.5,.87],1,1,'orm')],[255,128,222,255])
  assert.throws(()=>sample([1,NaN,0],1,1,'orm'),/Invalid/)
})

test('downsampled tangent normals keep positive green and normalize before packing',()=>{
  const data=[0,0,1,0,1,1,0,0,1,0,1,1]
  assert.deepEqual([...sample(data,2,1,'normal')],[128,185,242,255])
  assert.throws(()=>sample([0,0,-1],1,1,'normal'),/Invalid/)
})

test('records use the street coursing, padded periodic relief and signed slope checks',()=>{
  assert.equal(meta.sillar.width/2,.79)
  assert.equal(meta.sillar.height/2,.41)
  for(const material of materials){
    const {n,seed,padding,corr}=meta[material]
    assert.equal(n,512)
    assert.equal(seed,33)
    assert.equal(padding,16)
    assert.ok(corr[0]>.55&&corr[1]>.55)
  }
})

test('both backends have matched tiers, bounded fallback error and complete mips',()=>{
  assert.equal(stats.runs.length,8)
  assert.ok(stats.decoder.every(d=>d.bytes>0))
  for(const api of ['gpu','gl'])for(const size of [256,512]){
    const find=f=>stats.runs.find(r=>r.api===api&&r.size===size&&r.format===f)
    const png=find('png'),ktx=find('ktx2')
    for(const r of [png,ktx]){
      assert.equal(r.shared,3)
      assert.equal(r.wetDelta[0],0,'door beneath lintel changed')
      assert.ok(r.wetDelta[1]>5,'exposed sillar stayed dry')
      assert.deepEqual(r.maps.map(m=>m.key),names)
      const bytes=names.reduce((a,key)=>a+meta[size+'-'+key][r===png?'png':'ktx'],0)
      assert.equal(r.bytes,bytes)
      for(const m of r.maps){
        const entry=meta[size+'-'+m.key]
        assert.equal(entry.transfer,m.key.endsWith('color')?2:1)
        assert.equal(entry.levels,Math.log2(size)+1)
        assert.equal(m.levels,entry.levels)
      }
    }
    for(const view of ['sunrise-near','sunrise-far','night-near','night-far']){
      assert.equal(png[view].calls,ktx[view].calls)
      assert.equal(png[view].triangles,ktx[view].triangles)
      for(const f of ['png','ktx2'])assert.ok(readFileSync(evidence+[api,size,f,view].join('-')+'.jpg').length>1000)
    }
    if(api==='gpu')for(const key of names){
      const {rmse,last}=ktx.fallback[key]
      assert.ok(rmse<6,key)
      if(key.endsWith('normal'))assert.ok(last[2]>235&&Math.abs(last[1]-128)<8)
      if(key.endsWith('orm')){
        assert.ok(last[0]>250)
        assert.ok(Math.abs(last[2]-(key.startsWith('iron')?222:0))<3)
      }
    }
  }
})

test('fresh Cycles bake wraps like an internal seam and compressed inputs match their reports',
  {skip:!process.env.DCC_04_VERIFY},()=>{
    const report=json(join(root,'maps.json'))
    for(const m of materials){
      const {n,corr,padding}=report[m]
      assert.equal(padding,16)
      assert.ok(corr.every(c=>c>.55))
      const buf=readFileSync(join(root,m+'-normal.f32'))
      const normal=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
      function jump(at,vertical){
        let sum=0
        for(let i=0;i<n;i++){
          const index=j=>3*(vertical?j*n+i:i*n+j)
          for(let c=0;c<3;c++)sum+=Math.abs(normal[index(at)+c]-normal[index((at+n-1)%n)+c])
        }
        return sum/(3*n)
      }
      for(const axis of [false,true]){
        const ratio=jump(0,axis)/jump(n/2,axis)
        assert.ok(ratio>.6&&ratio<1.55,m+' seam ratio '+ratio)
      }
      for(const kind of maps)for(const size of [256,512]){
        const key=[size,m,kind].join('-')
        const data=readFileSync(join(root,key+'.ktx2'))
        assert.equal(digest(data),report[key].ktxHash)
        assert.equal(digest(readFileSync(join(root,key+'.png'))),report[key].pngHash)
        assert.equal(data.readUInt32LE(40),Math.log2(size)+1)
        assert.equal(data[data.readUInt32LE(48)+14],kind==='color'?2:1)
      }
    }
  })
