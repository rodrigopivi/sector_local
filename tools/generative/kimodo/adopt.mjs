// Write approved takes as pose sources for the GEN_41 library.
//   node tools/generative/kimodo/adopt.mjs TAKES walk-3 sit-2 [--check]
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {FIXTURES} from '../rigs/export.mjs'
import {readRigMap,serialize} from '../rigs/rigmap.mjs'
import {rigBody} from '../rigs/retarget.mjs'
import {HOME} from '../clips/compile.mjs'
import {readTake} from './import.mjs'
import {finish} from './finish.mjs'

const [dir,...rest]=process.argv.slice(2),check=rest.includes('--check'),takes=rest.filter(t=>t!=='--check')
if(!takes.length){console.error('usage: adopt.mjs TAKES take... [--check]');process.exit(2)}
const map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference')
for(const take of takes){
  const name=take.split('-')[0],{frames,metres}=finish(rig,name,readTake(join(dir,take+'.bvh'),rig)),file=join(HOME,'sources',`kimodo-${name}.json`)
  // Navigation owns heading and travel, so only the pose is kept.
  const text=serialize({schema:1,rig:map.id,rigMapVersion:map.rigMapVersion,body:'reference',fps:30,take,...(metres?{metres:+metres.toFixed(6)}:{}),clips:{[name]:frames.map(f=>({pose:f.pose}))}})
  if(check){if(readFileSync(file,'utf8')!==text){console.error(file+' is stale');process.exit(1)}console.log(take+' matches')}
  else{writeFileSync(file,text);console.log(take,text.length+' bytes',metres??'')}
}
