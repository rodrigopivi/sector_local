// MOD_04. Identities and seeded streams in their own package.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
test.after(()=>server.close())
const core=await server.ssrLoadModule('gen-core'),game=await server.ssrLoadModule('/src/generative/identity.ts')
const {vectors}=JSON.parse(readFileSync('content/fixtures/gen04/vectors.json','utf8'))
const key={generatorVersion:1,worldSeed:7,packId:'town',recordId:'house.3',feature:'door'}

test('the package shows only what it promises',()=>assert.deepEqual(Object.keys(core).sort(),['IdentityError','PackError','ResourceLoadError','ResourceRegistry','SceneSession','advance','begin','canonical','checkOverride','checkShape','checkStages','collect','fail','familyTable','freeze','hash32','identity','isRecordId','layer','parseDocument','pointer','readPack','references','resume','streams']))
test('with the label of the game the package gives the published numbers',()=>{
  const ours=core.streams('aqp-stream/1')
  assert.ok(vectors.length)
  for(const v of vectors){
    assert.equal(ours.streamSeed(v.key),v.seed);assert.equal(game.streamSeed(v.key),v.seed)
    for(const s of [ours.stream(v.key),game.stream(v.key)])assert.deepEqual(v.next.map(()=>s.next()),v.next)
  }
})
test('another label is another world, and each stream is its own',()=>{
  const a=core.streams('a/1'),b=core.streams('b/1'),ten=s=>Array.from({length:10},()=>s.next())
  assert.notDeepEqual(ten(a.stream(key)),ten(b.stream(key)))
  const ids=['x','y','z'],draw=list=>Object.fromEntries(list.map(recordId=>[recordId,ten(a.stream({...key,recordId}))]))
  assert.deepEqual(draw(ids),draw(['new',...ids].reverse().filter(i=>i!=='new')))
  assert.throws(()=>core.streams(''),core.IdentityError);assert.throws(()=>core.streams('a\0b'),core.IdentityError)
})
test('an identity keeps its text',()=>{
  const pack={cityId:'town',id:'shops',contentVersion:3}
  assert.deepEqual(game.identity(pack,'baker'),{stable:'["town","shops","baker"]',revision:'["town","shops",3,"baker"]'})
  assert.deepEqual(core.identity(['town','shops'],3,'baker'),game.identity(pack,'baker'))
  assert.throws(()=>core.identity([],1,'baker'),core.IdentityError);assert.throws(()=>core.identity(['town'],0,'baker'),core.IdentityError)
})
