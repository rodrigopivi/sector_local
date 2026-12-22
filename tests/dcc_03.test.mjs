import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync} from 'node:fs'
import {join as path} from 'node:path'
import {hash,join,preflight,split} from '../tools/blender/export/glb.mjs'
import {dependencies,publish,run,scratch} from '../tools/blender/export/run.mjs'

test('strict GLB framing rejects shortened, badly sized and extra chunks',()=>{
  const file=join({asset:{version:'2.0'}},Buffer.alloc(4))
  assert.equal(split(file).bin.length,4)
  assert.throws(()=>split(file.subarray(0,-1)),/header/)
  const bad=Buffer.from(file)
  bad.writeUInt32LE(0,12)
  assert.throws(()=>split(bad),/chunk/)
  const extra=Buffer.concat([file,Buffer.alloc(8)])
  extra.writeUInt32LE(extra.length,8)
  assert.throws(()=>split(extra),/chunk/)
})

test('external data and unknown extensions cannot reach Three.js',()=>{
  for(const uri of ['texture.png','https://example.org/a','data:application/octet-stream;base64,AAAA'])
    assert.throws(()=>preflight({buffers:[{uri}]},false),/external/)
  assert.throws(()=>preflight({extensionsUsed:['KHR_draco_mesh_compression']},false),/extension/)
  assert.throws(()=>preflight({nodes:[{extensions:{unknown:{}}}]},false),/extension/)
  assert.throws(()=>preflight({extensionsRequired:['EXT_meshopt_compression']},false),/extension/)
})

test('approved door revision names the tested exporter and has no source in the payload',()=>{
  const doc=JSON.parse(readFileSync('tools/blender/export/door.v2.json'))
  assert.equal(doc.author.sha256,hash(readFileSync('tools/blender/export/export.py')))
  assert.equal(doc.version,2)
  assert.deepEqual(doc.files.map(f=>f.path),['door.glb'])
  assert.ok(doc.files[0].bytes<=doc.budget.bytes)
})

const binary=process.env.DCC_03_TEST_BIN
test('two native exports validate, match and survive failed replacement',{skip:!binary},async t=>{
  const tools=await dependencies()
  const dir=mkdtempSync(path(scratch,'test-'))
  const {work,report}=await run(binary,dir)
  const good=()=>readFileSync(path(dir,'door.glb'))
  const plain=good(),meshopt=readFileSync(path(work,'first/door.meshopt.glb'))
  assert.equal(report.maxDelta,0)
  assert.equal(report.plain.triangles,24)
  assert.ok(report.plain.maxError<1e-6)
  assert.ok(report.decoder.gzip>0)
  assert.equal(report.meshopt.decodedIssues.includes('UNSUPPORTED_EXTENSION'),false)
  for(const name of ['first','second'])assert.deepEqual(readFileSync(path(work,name,'door.glb')),plain)
  const change=fn=>{
    const {doc,bin}=split(Buffer.from(plain))
    fn(doc,bin)
    return join(doc,bin)
  }
  const broken=[
    ['bad index',(d,b)=>b.writeUInt16LE(65535,d.bufferViews[2].byteOffset),/ACCESSOR_INDEX_OOB/],
    ['wrong winding',(d,b)=>{const i=d.bufferViews[2].byteOffset,v=b.readUInt16LE(i);b.writeUInt16LE(b.readUInt16LE(i+2),i);b.writeUInt16LE(v,i+2)},/winding/],
    ['wrong normal',(d,b)=>{const i=d.bufferViews[1].byteOffset;for(let j=i;j<i+12;j+=4)b.writeFloatLE(-b.readFloatLE(j),j)},/normal/],
    ['wrong hinge',d=>d.nodes.find(n=>n.name==='hinge').translation[0]=.6,/socket/],
    ['unbaked location',d=>d.nodes[0].translation=[0,.1,0],/mesh origin/],
    ['wrong dimensions',(d,b)=>{
      const i=d.bufferViews[0].byteOffset
      for(let j=i;j<i+288;j+=12)b.writeFloatLE(b.readFloatLE(j)*2,j)
      d.accessors[0].min[0]*=2
      d.accessors[0].max[0]*=2
    },/min leaf/],
    ['wrong material',d=>d.materials[0].name='plastic',/material/],
    ['extra helper',d=>d.nodes.push({name:'helper'}),/contents/],
    ['scale',d=>d.nodes[0].scale=[-1,1,1],/transform/],
    ['unknown extension',d=>d.extensionsUsed=['VENDOR_unknown'],/extension/],
    ['external buffer',d=>d.buffers[0].uri='outside.bin',/external/],
    ['unexplained metadata drift',d=>d.asset.generator='same shape',/drift/]
  ]
  for(const [name,edit,reason] of broken)await t.test(name,async()=>{
    const pair={plain:change(edit),meshopt}
    await assert.rejects(publish(pair,pair,tools,dir),reason)
    assert.deepEqual(good(),plain)
  })
  const changed={plain:change(d=>d.asset.generator='different'),meshopt}
  await assert.rejects(publish({plain,meshopt},changed,tools,dir),/differ/)
  const corrupt=Buffer.from(meshopt)
  split(corrupt).bin.fill(0)
  const damaged={plain,meshopt:corrupt}
  await assert.rejects(publish(damaged,damaged,tools,dir))
  assert.deepEqual(good(),plain)
})
