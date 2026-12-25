// ENG_02, ENG_08. Cuts ground beside the page. Its address carries the switches of the page.
import {cutAvenue,type AvenuePaint} from '../chili/avenue'
import {serve,type JobContext} from '../engine/jobs/serve'
import {cutGround} from './ground'

function handing({transfer}:JobContext){
  const own=<A extends Float32Array<ArrayBuffer>|Uint32Array<ArrayBuffer>>(a:A)=>{transfer(a.buffer);return a}
  return {floats:(a:ArrayLike<number>)=>own(Float32Array.from(a)),whole:(a:ArrayLike<number>)=>own(Uint32Array.from(a))}
}
serve({post:(m,t)=>postMessage(m,{transfer:[...t]}),listen:f=>{addEventListener('message',e=>f(e.data))}},{
  ground(_:never,context){
    const {walks,road}=cutGround(),{floats,whole}=handing(context)
    return {walks:{pos:floats(walks.pos),indices:whole(walks.indices)},road:{pos:floats(road.pos),indices:whole(road.indices)}}
  },
  avenue(paint:AvenuePaint,context){
    const {pos,color,index}=cutAvenue(paint),{floats,whole}=handing(context)
    return {pos:floats(pos),color:floats(color),index:whole(index)}
  },
})
