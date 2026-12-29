// Offline acceptance check. Never resolve filenames or URLs from an untrusted pack.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const hash = data => createHash('sha256').update(data).digest('hex')

export async function inspectHead(manifest, bytes, license) {
  assert.equal(manifest.schema, 1, 'manifest version')
  assert.equal(manifest.model, 'GNM Head 4.0')
  assert.equal(manifest.modelSha256, '89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44')
  assert.equal(manifest.source, 'https://github.com/google/GNM/tree/90ba15b0d4ab97c32414a363463f66e8e9215b18')
  assert.equal(manifest.weights, 'https://huggingface.co/google/gnm-v4/blob/e79c193317f634d9d608118cd15035fe7ed69a03/v4_0/gnm_head.npz')
  assert.equal(manifest.license, 'Apache-2.0 AND MIT')
  assert.equal(manifest.notice, 'LICENSE')
  assert.equal(manifest.noticeSha256, 'ba12fffb7f905c67daa3e0d9656e8638d3a0d0eee70862ec17da7db429be19f0')
  assert.equal(hash(license), manifest.noticeSha256, 'notice checksum')
  assert.equal(manifest.asset, 'head.glb')
  assert.equal(bytes.length, manifest.bytes)
  assert.equal(hash(bytes), manifest.sha256, 'asset checksum')
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  assert.equal(doc.buffers.length, 1)
  assert.ok(!doc.buffers[0].uri && !doc.images && !doc.extensionsUsed && !doc.materials)
  const m = manifest.geometry
  assert.ok(isDeepStrictEqual(doc.meshes[0].extras.sectorLocal, m), 'metadata mismatch')
  assert.deepEqual([m.schema,m.units,m.up,m.forward], [1,'m','+Y','-Z'])
  assert.ok(['bank','full','light'].includes(m.mode))
  assert.equal(m.triangles, m.mode === 'light' ? 27844 : 35324)
  let count = 0
  // JSON keys may be sorted independently of buffer order.
  for (const [first,size] of Object.values(m.triangleRanges).sort((a,b)=>a[0]-b[0])) {
    assert.equal(first, count)
    assert.ok(Number.isInteger(size) && size > 0)
    count += size
  }
  assert.equal(count, m.triangles)
  const eyes = m.bindJoints.right_eye[0] - m.bindJoints.left_eye[0]
  assert.ok(eyes > .04 && eyes < .09, 'eye scale or axis')
  const result = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const mesh = result.scene.children[0]
  const g = mesh.geometry
  const {position:p,normal:n,uv} = g.attributes
  assert.equal(p.count,m.vertices)
  assert.equal(g.index.count,m.triangles*3)
  for (const i of g.index.array) assert.ok(i < p.count,'index out of bounds')
  for (const u of uv.array) assert.ok(u >= 0 && u <= 1)
  assert.equal(m.channels.length,m.mode === 'bank' ? 20 : 4)
  assert.deepEqual(Object.keys(mesh.morphTargetDictionary),m.channels)
  assert.equal(m.neckRing.length,110)
  assert.equal(new Set(m.neckRing).size,110)
  for (const i of m.neckRing) assert.ok(i >= 0 && i < p.count && p.getY(i) < .16)
  // UV duplicates can refer to the same physical point at the seam.
  const point = i => [p.getX(i),p.getY(i),p.getZ(i)].join(',')
  const ring = new Map(m.neckRing.map((i,k)=>[point(i),k]))
  assert.equal(ring.size,110)
  const boundary = new Uint8Array(110)
  for (let i=0;i<g.index.count;i+=3) {
    const tri = [0,1,2].map(j=>ring.get(point(g.index.array[i+j])))
    for (let j=0;j<3;j++) {
      const a=tri[j], b=tri[(j+1)%3]
      if ((a+1)%110 === b) boundary[a]++
      if ((b+1)%110 === a) boundary[b]++
    }
  }
  assert.ok(boundary.every(v=>v===1),'missing neck edge')
  const deltas = g.morphAttributes.position
  for (let j = -1; j < deltas.length; j++) {
    const dp = deltas[j]?.array
    const dn = g.morphAttributes.normal[j]?.array
    if (j >= 0) {
      assert.ok(dp.some(x=>x!==0) && dp.every(Number.isFinite))
      assert.equal(dp.length,p.array.length)
      assert.equal(dn.length,n.array.length)
      if (j < 4) for (const i of m.neckRing) {
        assert.ok(dp[3*i]===0 && dp[3*i+1]===0 && dp[3*i+2]===0, 'moving neck')
      }
    }
    for (let i=0; i<n.array.length; i+=3) {
      const x=n.array[i]+(dn?.[i]??0), y=n.array[i+1]+(dn?.[i+1]??0), z=n.array[i+2]+(dn?.[i+2]??0)
      assert.ok(Math.abs(x*x+y*y+z*z-1)<1e-5,'non-unit normal')
    }
  }
  assert.ok(p.array.every(Number.isFinite))
  return g
}

export function readHead(dir) {
  const read = file => readFileSync(join(dir,file))
  return inspectHead(JSON.parse(read('manifest.json')),read('head.glb'),read('LICENSE'))
}
