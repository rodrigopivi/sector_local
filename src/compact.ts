// CORE_35. Colours and normals leave the builders as 32-bit numbers. Sixteen
// bits show the same picture and take two thirds of the memory. Call this once
// a geometry is finished and before it is first drawn: code that reads or
// changes either afterwards would meet the packed numbers.
//
// Three r180 widens 16-bit whole numbers to 32 bits for WebGPU unless they are
// marked as normalized. That is meant for shader inputs, but it doubles every
// triangle list as well. The mark has no other effect on an index, and lists of
// triangles need no restart value, which is the other reason for the widening.
import {BufferAttribute,DynamicDrawUsage,type BufferGeometry,type Object3D} from 'three/webgpu'

/** Chrome 135 and Safari 18.2 have it. Elsewhere these colours stay as they are. */
const Half=(globalThis as {Float16Array?:new(length:number)=>Float32Array}).Float16Array

const plain=(a:unknown):a is BufferAttribute=>a instanceof BufferAttribute&&
  a.array instanceof Float32Array&&a.itemSize===3&&a.usage!==DynamicDrawUsage&&!(a as {isInstancedBufferAttribute?:boolean}).isInstancedBufferAttribute
/** Normals lie within ±1. */
function packedNormal({array,count}:BufferAttribute){
  const to=new Int16Array(count*4)
  for(let i=0;i<count;i++)for(let k=0;k<3;k++){
    const v=array[3*i+k]!
    if(!(v>=-1.0001&&v<=1.0001))return
    to[4*i+k]=Math.round(Math.max(-1,Math.min(1,v))*32767)
  }
  return new BufferAttribute(to,4,true)
}
/** Dyed cloth is brighter than one, because it multiplies a dark picture. It takes half floats. */
function packedColour({array,count}:BufferAttribute){
  let most=0
  for(let i=0;i<array.length;i++){
    const v=array[i]!
    if(!(v>=0&&v<1000))return
    if(v>most)most=v
  }
  if(most<=1){
    const to=new Uint16Array(count*4)
    for(let i=0;i<count;i++){
      for(let k=0;k<3;k++)to[4*i+k]=Math.round(array[3*i+k]!*65535)
      to[4*i+3]=65535
    }
    return new BufferAttribute(to,4,true)
  }
  if(!Half)return
  const to=new Half(count*4)
  for(let i=0;i<count;i++){
    for(let k=0;k<3;k++)to[4*i+k]=array[3*i+k]!
    to[4*i+3]=1
  }
  return new BufferAttribute(to,4)
}
/** `done` keeps an attribute that several geometries share shared. */
export function compactGeometry(g:BufferGeometry,done=new Map<BufferAttribute,BufferAttribute>()){
  if(g.index?.array instanceof Uint16Array)g.index.normalized=true
  if(Object.keys(g.morphAttributes).length)return
  for(const [name,pack] of [['normal',packedNormal],['color',packedColour]] as const){
    const from=g.getAttribute(name)
    if(!plain(from))continue
    let to=done.get(from)
    if(!to){
      to=pack(from)??from
      to.name=from.name
      done.set(from,to)
    }
    g.setAttribute(name,to)
  }
}
export function compact(root:Object3D){
  const done=new Map<BufferAttribute,BufferAttribute>(),seen=new Set<BufferGeometry>()
  root.traverse(o=>{
    const g=(o as Object3D&{geometry?:BufferGeometry}).geometry
    // A line strip would need the restart value.
    if(g?.isBufferGeometry&&!(o as {isLine?:boolean}).isLine&&!seen.has(g)){seen.add(g);compactGeometry(g,done)}
  })
}
