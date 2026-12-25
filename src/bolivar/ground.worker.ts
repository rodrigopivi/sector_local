// ENG_02. Cuts ground beside the page. Its address carries the switches of the page.
import {serve} from '../engine/jobs/serve'
import {cutGround} from './ground'

serve({post:(m,t)=>postMessage(m,{transfer:[...t]}),listen:f=>{addEventListener('message',e=>f(e.data))}},{
  ground(_:never,{transfer}){
    const plain=({pos,indices}:{pos:ArrayLike<number>,indices:ArrayLike<number>})=>{
      const g={pos:Float32Array.from(pos),indices:Uint32Array.from(indices)}
      transfer(g.pos.buffer,g.indices.buffer)
      return g
    }
    const {walks,road}=cutGround()
    return {walks:plain(walks),road:plain(road)}
  },
})
