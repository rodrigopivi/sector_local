// Compares the pictures of two runs of tools/capture.mjs, which draws the tour with the clock standing still.
//   node tasks/evidence/CORE_49/same.mjs OLD NEW      (folders, from QA_DIR)
import {readdirSync,readFileSync} from 'node:fs';import {compareImages} from '../../../tools/capture.mjs'
const [old,now]=process.argv.slice(2);let n=0,same=0
for(const f of readdirSync(old,{recursive:true}).filter(f=>f.endsWith('.png')&&!f.includes('transient')).sort()){const d=compareImages(readFileSync(old+'/'+f),readFileSync(now+'/'+f));n++;if(d.pixels)console.log(f,JSON.stringify(d));else same++}
console.log(same,'of',n,'pictures are equal')
