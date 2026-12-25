// CORE_50 • The shapes of the Cathedral in one compact file.
import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createServer} from 'vite'
import {pack} from '../tools/blender/cathedral/pack.mjs'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
after(()=>vite.close())
const {unpack,loadShapes}=await vite.ssrLoadModule('/src/cathedralModel/packed.ts')
const stored=readFileSync('src/cathedralModel/cathedral.bin'),definition=readFileSync('src/cathedralModel/cathedral.json','utf8'),{parts:named,places}=JSON.parse(definition)
const buffer=b=>Uint8Array.from(b).buffer
/** The form that the recipe writes. */
const recipe=(parts,places)=>({places,parts:Object.fromEntries(Object.entries(parts).map(([name,p])=>[name,{material:p.material,smooth:false,position:[...p.position],index:[...p.index],...p.open&&{open:String.fromCharCode(...p.open.map(v=>v+40))}}]))})

test('the numbers are those of the last JSON file',()=>{
  const parts=unpack(named,buffer(gunzipSync(stored))),hash=createHash('sha256')
  for(const [name,p] of Object.entries(parts))hash.update(JSON.stringify([name,p.material,[...p.position],[...p.index],p.open?[...p.open]:null]))
  assert.equal(hash.digest('hex'),'2d5042b15f43527370c7d06ec35b0fc43a402a78868cb10531e7c9d2601e28c5')
})
test('the export writes the packaged files again',()=>{
  const again=pack(recipe(unpack(named,buffer(gunzipSync(stored))),places))
  assert.equal(again.definition,definition)
  assert.ok(again.raw.equals(gunzipSync(stored)))
  assert.ok(gunzipSync(again.file).equals(again.raw))
})
test('large steps, both signs and the ends of the range survive',()=>{
  const part={material:'a',position:Int32Array.of(0,-1,63,64,-64,-65,1e9,-1e9,8191,-1e9,1e9,-8192),index:Uint32Array.of(3,0,2,1,1,3)},{definition,raw}=pack(recipe({part,small:{material:'b',position:Int32Array.of(5,6,7),index:Uint32Array.of(0,0,0),open:Int32Array.of(50)}},[]))
  const back=unpack(JSON.parse(definition).parts,buffer(raw))
  assert.deepEqual(back.part,part)
  assert.deepEqual(back.small.open,Int32Array.of(50))
  assert.throws(()=>pack(recipe({part:{...part,position:[.5,0,0]}},[])),/whole number/)
})
test('a cut or damaged file is refused',async()=>{
  const raw=gunzipSync(stored)
  for(const n of [0,1,1000,raw.length-1])assert.throws(()=>unpack(named,buffer(raw.subarray(0,n))),/cut or damaged/)
  assert.throws(()=>unpack(named,buffer([...raw,0])),/does not fit/)
  assert.throws(()=>unpack(named,buffer(raw.map(()=>255))),/cut or damaged/)
  assert.throws(()=>unpack({a:{material:'a',corners:1,triangles:1}},buffer([0,0,0,0,0,2])),/damaged in a/)
  const url=(bytes,type='application/octet-stream')=>`data:${type};base64,`+Buffer.from(bytes).toString('base64')
  assert.equal(Object.keys(await loadShapes(named,url(stored))).length,Object.keys(named).length)
  await assert.rejects(loadShapes(named,url(stored.subarray(0,20000))),/cut or damaged/)
  const wrong=Buffer.from(stored);wrong[20000]^=1
  await assert.rejects(loadShapes(named,url(wrong)),/cut or damaged/)
})
