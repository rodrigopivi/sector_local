// What a user of gen-core 0.0.0 may rely on. Prints one line of JSON.
import {readFileSync} from 'node:fs'
import {PackError,advance,hash32,identity,parseDocument,resume,streams} from 'gen-core'
import {play,read} from './ferry.mjs'

const text=readFileSync(new URL('ferry.json',import.meta.url),'utf8'),{streamKey,stream}=streams('old/1')
const keys=[{generatorVersion:1,worldSeed:7,packId:'town',recordId:'house.3',feature:'door'},{generatorVersion:2,worldSeed:4294967295,packId:'town',recordId:'house.3',feature:'door',seed:0},{generatorVersion:1,worldSeed:0,packId:'küste',recordId:'möwe',feature:'ruf'}]
const draws=keys.map(k=>{const s=stream(k);return {key:streamKey(k),next:[s.next(),s.next(),s.next()],float:s.float(),range:s.range(-2,5),int:s.int(100),pick:s.pick(['a','b','c'])}})
// Written down by 0.0.0, opened by the version of today.
const stages=JSON.parse(text).records.find(r=>r.id==='crossing').stages
const saved=JSON.parse('{"at":"cross","done":[{"id":"ask","event":"yes"},{"id":"gather","event":"take"}],"targets":[],"retries":{}}')
const back=advance(stages,resume(stages,saved),'sink')
const mistake=f=>{try{f();return null}catch(e){return [e instanceof PackError,e.code,e.at]}}
const wrong=change=>{const p=JSON.parse(text);change(p.records);return mistake(()=>read(JSON.stringify(p)))}
console.log(JSON.stringify({
  draws,hash:['','a','küste'].map(hash32),identity:identity(['town','shops'],3,'baker'),
  records:read(text),played:await play(text),back,
  mistakes:[mistake(()=>parseDocument('{"a":1,"a":2}',99)),mistake(()=>parseDocument('{',99)),wrong(r=>{r[1].in='red'}),wrong(r=>{r[0].sails=2}),wrong(r=>{r[2].stages[2].retry.to='nowhere'})],
}))
