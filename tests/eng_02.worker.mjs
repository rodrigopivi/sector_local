// The worker of tests/eng_02.test.mjs, as a thread of Node.
import {parentPort} from 'node:worker_threads'
import {serve} from '../src/engine/jobs/serve.ts'
const spin=ms=>{const end=performance.now()+ms;while(performance.now()<end);}
let calls=0
const post=(m,t)=>parentPort.postMessage(m,t)
serve({post,listen:f=>parentPort.on('message',f)},{
  double:({n})=>{calls++;return n*2},
  calls:()=>calls,
  squares:({count},{transfer})=>{const out=Float32Array.from({length:count},(_,i)=>i*i);transfer(out.buffer);return out},
  sum:({list})=>list.reduce((a,b)=>a+b,0),
  fail:()=>{throw new RangeError('no')},
  // Asks between its parts whether it may go on.
  polite:async({parts},c)=>{for(let i=0;i<parts;i++){spin(2);await c.pause()}return parts},
  stubborn:({ms})=>{spin(ms);return 'late'},
  crash:()=>{setTimeout(()=>{throw new Error('broken')},0);return new Promise(()=>{})},
  leave:()=>process.exit(3),
  // Answers twice, and once for a job nobody asked for.
  chatty:async(_,c)=>{post({job:999999,value:'ghost'});post({job:c.signal?calls:0,value:'x'});return 'once'},
})
