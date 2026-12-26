// GEN_04: per-ID random streams.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},logLevel:'silent'})
const load=path=>server.ssrLoadModule(path)
const {streamKey,streamSeed,stream,hash32,STREAM_VERSION}=await load('/src/generative/identity.ts')
await server.close()

const vectors=JSON.parse(readFileSync('content/fixtures/gen04/vectors.json','utf8'))

test('streams reproduce the published vectors, also in an independent Python implementation',()=>{
  assert.equal(vectors.streamVersion,STREAM_VERSION)
  for(const [text,h] of Object.entries(vectors.hash32))assert.equal(hash32(text),h)
  for(const v of vectors.vectors){
    assert.equal(streamKey(v.key).replaceAll('\0','\\0'),v.text)
    assert.equal(streamSeed(v.key),v.seed)
    const s=stream(v.key)
    assert.deepEqual([s.next(),s.next(),s.next(),s.next()],v.next)
    assert.equal(stream(v.key).float(),v.float)
    assert.equal(stream(v.key).int(10),v.int10)
  }
  const python=spawnSync('python3',['tasks/evidence/GEN_04/crosscheck.py'],{encoding:'utf8'})
  if(python.error)return // No Python on this host: the Node vectors above still hold.
  assert.equal(python.status,0,python.stderr)
  assert.match(python.stdout,/12 vectors, 3 hashes match/)
})

test('stream keys distinguish absent and zero seeds and depend only on their own fields',()=>{
  const key={generatorVersion:1,worldSeed:33,packId:'pilot.mercaderes',recordId:'bike.pilot',feature:'wear'}
  assert.notEqual(streamSeed(key),streamSeed({...key,seed:0}))
  assert.notEqual(streamSeed(key),streamSeed({...key,generatorVersion:2}))
  // An ID is opaque: a dot is part of it, never a separator.
  assert.notEqual(streamSeed({...key,recordId:'bike.pilot'}),streamSeed({...key,packId:'pilot.mercaderes.bike',recordId:'pilot'}))
  // Streams are private: interleaving does not perturb either one.
  const a=stream(key),b=stream({...key,feature:'paint'})
  const alone=[stream(key).next(),stream(key).next()]
  const solo=stream(key),pair=[solo.next(),solo.next()]
  const mixed=[a.next(),(b.next(),b.next(),a.next())]
  assert.deepEqual(mixed,pair)
  assert.equal(alone[0],pair[0])
  for(const bad of [{...key,worldSeed:-1},{...key,seed:2**32},{...key,seed:1.5},{...key,recordId:''},{...key,generatorVersion:0}])
    assert.throws(()=>streamSeed(bad),/Invalid/)
  const s=stream(key)
  for(let i=0;i<2000;i++){const f=s.float();assert.ok(f>=0 && f<1);const n=s.int(7);assert.ok(Number.isInteger(n)&&n>=0&&n<7)}
})
