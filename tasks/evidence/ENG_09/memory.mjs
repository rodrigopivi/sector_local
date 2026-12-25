// Memory of one person's seams or graph, in kB: node --expose-gc tasks/evidence/ENG_09/memory.mjs carry (or graph)
import {PLAYER,JOINTS} from './player.mjs'
import {createCarry} from './carry.mjs'
import {createGraph} from './graph.mjs'
const plays={foot:(p,t)=>t,ride:(p,t)=>t,struck:(p,t)=>t},steps={hands(){},feet(){}},N=4000
const kinds={carry:()=>createCarry(JOINTS.length),graph:()=>{const g=createGraph(PLAYER,JOINTS,plays,steps);g.update(1/60,{});return g}}
const settle=async()=>{for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,20))}const m=process.memoryUsage();return m.heapUsed+m.external}
const name=process.argv[2],keep=[];Array.from({length:50},kinds[name])
const before=await settle();for(let i=0;i<N;i++)keep.push(kinds[name]())
console.log(name,((await settle()-before)/keep.length/1024).toFixed(2))
