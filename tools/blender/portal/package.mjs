import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {hash,size,split} from '../export/glb.mjs'
import assert from 'node:assert/strict'

const validator=createRequire(resolve('qa-output/DCC_03/check.cjs'))('gltf-validator')
const recipe='assets-source/blender/architecture/sanFrancisco/portal.py'
const dir='content/assets/sanFrancisco'
const file=readFileSync('qa-output/DCC_08/portal.glb')
const {doc}=split(file)
const result=await validator.validateBytes(file)
assert.equal(result.issues.numErrors,0,JSON.stringify(result.issues.messages.slice(0,4)))
assert.equal(result.issues.numWarnings,0)
assert.equal(doc.buffers.length,1)
assert.ok(!doc.buffers[0].uri&&!doc.images&&!doc.extensionsUsed)
assert.equal(doc.nodes.length,27)
assert.ok(file.length<1500000)
const manifest={id:'arequipa.san-francisco.portal',variant:'closed',version:1,
  license:'LicenseRef-Project-Original',recipe,source:hash(readFileSync(recipe)),
  tool:'Blender 4.5.18',units:'metres',origin:'threshold',forward:[0,0,1],
  sockets:Object.fromEntries(doc.nodes.filter(n=>n.mesh===undefined).map(n=>[n.name,n.translation??[0,0,0]])),
  levels:['near','middle'],...size(file),sha256:hash(file)}
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/portal.glb',file)
writeFileSync(dir+'/portal.json',JSON.stringify(manifest,null,2)+'\n')
