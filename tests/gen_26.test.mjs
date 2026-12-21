import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {inspectHead,readHead} from '../tools/generative/heads/verify.mjs'

test('unsupported head manifest and model fail before parsing a mesh', async ()=>{
  await assert.rejects(inspectHead({schema:2}),/manifest version/)
  await assert.rejects(inspectHead({schema:1,model:'GNM Head 3.0'}),/GNM Head 4.0/)
})

// No model download or Python dependency for the normal game test run.
const source = process.env.GNM_INPUT
test('GNM 4 offline compilation, Three.js playback, LOD and damage checks',
  {skip: !source && 'set GNM_INPUT to a local model directory'},async ()=>{
    mkdirSync('qa-output/GEN_26',{recursive:true})
    const out = mkdtempSync('qa-output/GEN_26/check-')
    const model = join(source,'gnm_head.npz'), license = join(source,'upstream/LICENSE')
    const compile = (name,args=[],file=model,notice=license)=>{
      const dir=join(out,name)
      const r=spawnSync(process.env.GNM_PYTHON??'python3.12',
        ['tools/generative/heads/compile.py',file,notice,dir,...args],{encoding:'utf8'})
      if (r.error) throw r.error
      if (file!==model || notice!==license) {
        assert.notEqual(r.status,0)
        assert.match(r.stderr,/wrong upstream license|wrong v4.0 model checksum/)
        assert.ok(!existsSync(dir))
      } else assert.equal(r.status,0,r.stderr)
      return dir
    }
    const a=compile('a',['--seed','42']), b=compile('b',['--seed','42'])
    const light=compile('light',['--mode','light','--seed','42'])
    const bank=compile('bank',['--mode','bank'])
    const neutral=compile('neutral')
    for(const f of ['manifest.json','head.glb','LICENSE'])
      assert.ok(readFileSync(join(a,f)).equals(readFileSync(join(b,f))),f)
    const [full,lite,shared,base]=await Promise.all([a,light,bank,neutral].map(readHead))
    assert.ok(lite.index.count<full.index.count)
    assert.deepEqual(shared.attributes.position.array,base.attributes.position.array)
    assert.ok(full.attributes.position.array.some((x,i)=>x!==base.attributes.position.array[i]))
    const ring=dir=>JSON.parse(readFileSync(join(dir,'manifest.json'))).geometry.neckRing
    const neck=(geo,dir)=>ring(dir).map(i=>geo.attributes.position.array.slice(3*i,3*i+3))
    assert.deepEqual(neck(full,a),neck(lite,light))
    const m=JSON.parse(readFileSync(join(a,'manifest.json')))
    const glb=readFileSync(join(a,'head.glb')), rights=readFileSync(license)
    await assert.rejects(inspectHead(m,glb,Buffer.alloc(0)),/notice checksum/)
    // Recompute the checksum to ensure invalid geometry itself is rejected.
    const length=glb.readUInt32LE(12)
    const doc=JSON.parse(glb.toString('utf8',20,20+length))
    const primitive=doc.meshes[0].primitives[0]
    for (const [index,error] of [[primitive.indices,/index out of bounds/],[primitive.attributes.NORMAL,/non-unit normal/]]) {
      const damaged=Buffer.from(glb)
      const offset=28+length+doc.bufferViews[doc.accessors[index].bufferView].byteOffset
      if (index===primitive.indices) damaged.writeUInt16LE(65535,offset)
      else damaged.writeFloatLE(2,offset)
      const sha256=createHash('sha256').update(damaged).digest('hex')
      await assert.rejects(inspectHead({...m,sha256},damaged,rights),error)
    }
    m.geometry.units='cm'
    await assert.rejects(inspectHead(m,glb,rights),/metadata mismatch/)
    glb[glb.length-1]^=1
    await assert.rejects(inspectHead(m,glb,rights),/asset checksum/)
    compile('badModel',[],license)
    compile('badLicense',[],model,'package.json')
    console.log('GEN_26 outputs',out)
  })
