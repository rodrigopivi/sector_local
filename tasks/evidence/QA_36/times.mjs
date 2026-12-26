// Seconds of each test file, slowest first. For the list SLOW in tools/tests.mjs.
//   node --test --test-concurrency=8 --test-reporter=./tasks/evidence/QA_36/times.mjs tests/NAME.test.mjs ...
import {basename} from 'node:path'
export default async function*(events){
  const files=[]
  for await(const {type,data} of events){
    if(type==='test:fail' && data.nesting===0)yield `FAILED ${data.name}\n`
    if(type==='test:summary' && data.file)files.push([data.duration_ms/1000,basename(data.file)])
  }
  for(const [seconds,name] of files.sort((a,b)=>b[0]-a[0]))yield `${seconds.toFixed(1)} ${name}\n`
}
