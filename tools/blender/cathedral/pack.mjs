// CORE_50. Turns what the recipe writes into the two files of the game. src/cathedralModel/packed.ts reads them.
import {gzipSync} from 'node:zlib'

/** Steps from one number to the next, 7 bits in a byte, small ones first. The lowest bit is the sign. */
function row(out,numbers){
  let last=0
  for(const v of numbers){
    if(!Number.isInteger(v))throw Error('Not a whole number: '+v)
    let step=v-last
    last=v
    for(step=step<0?-2*step-1:2*step;step>127;step>>>=7)out.push(step&127|128)
    out.push(step)
  }
}
const lines=(list,[open,close])=>open+'\n'+list.join(',\n')+'\n'+close
/** `raw` holds the numbers, `file` the same with gzip. The bytes of gzip may change with the version of Node, so compare `raw`. */
export function pack({parts,places}){
  const out=[],named=Object.entries(parts).map(([name,{material,position,index,open}])=>{
    for(const axis of [0,1,2])row(out,position.filter((_,i)=>i%3===axis))
    row(out,index)
    if(open)row(out,Array.from(open,c=>c.charCodeAt(0)-40))
    return JSON.stringify(name)+':'+JSON.stringify({material,corners:position.length/3,triangles:index.length/3,...open&&{open:true}})
  })
  const raw=Buffer.from(out)
  return {definition:`{"parts":${lines(named,'{}')},"places":${lines(places.map(p=>JSON.stringify(p)),'[]')}}\n`,raw,file:gzipSync(raw,{level:9})}
}
