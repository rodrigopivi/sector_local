// CORE_50. Reads shapes from one compact file. A small definition names the parts in the order of the file and says
// how many corners and triangles each one has. tools/blender/cathedral/pack.mjs writes both.
/** Corners x, y, z in the units of the file, three corners for each triangle, and how open each corner is to the sky. */
export type Part={material:string,position:Int32Array,index:Uint32Array,open?:Int32Array}
export type Parts=Record<string,Part>
export type Named={material:string,corners:number,triangles:number,open?:boolean}

/** Every number is stored as the step from the one before: 7 bits in a byte, small ones first, the lowest bit is the sign. */
export function unpack(named:Record<string,Named>,file:ArrayBuffer):Parts{
  const bytes=new Uint8Array(file),parts:Parts={}
  let at=0
  function row<T extends Int32Array|Uint32Array>(out:T,start=0,every=1){
    for(let i=start,last=0;i<out.length;i+=every){
      let step=0,shift=0,byte
      do{
        if(at===bytes.length||shift>28)throw Error('The file of shapes is cut or damaged')
        byte=bytes[at++]!;step|=(byte&127)<<shift;shift+=7
      }while(byte>127)
      out[i]=last+=step>>>1^-(step&1)
    }
    return out
  }
  for(const [name,{material,corners,triangles,open}] of Object.entries(named)){
    const position=new Int32Array(corners*3)
    for(const axis of [0,1,2])row(position,axis,3)
    const index=row(new Uint32Array(triangles*3))
    if(index.some(i=>i>=corners))throw Error('The file of shapes is damaged in '+name)
    parts[name]={material,position,index,...open&&{open:row(new Int32Array(corners))}}
  }
  if(at!==bytes.length)throw Error('The file of shapes does not fit its definition')
  return parts
}
/** The file is compressed already, because many servers send unknown kinds of files as they are. */
export async function loadShapes(named:Record<string,Named>,url:string){
  const response=await fetch(url)
  if(!response.ok)throw Error(url+' HTTP '+response.status)
  const file=await new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().catch(cause=>{
    throw Error(url+' is cut or damaged',{cause})
  })
  return unpack(named,file)
}
