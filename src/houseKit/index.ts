// DCC_06 • Parts of the seven house types, modelled in Blender after open photographs.
//
// fronts.ts places them on the generated houses as shared copies: one geometry
// per part, moved, turned, stretched and tinted by each copy (DCC_26).
// Local metres: x along the wall, y up, z out of the wall. z=0 is the wall face.
// Rebuild with tools/blender/kit/build.mjs. Photographs: references/house-parts.
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Uint16BufferAttribute} from 'three/webgpu'
import packed from './parts.json'
import {parts,type PartName} from './parts'

export {parts,repeat,slots,type HousePart,type PartName,type Slot} from './parts'
export type Level='near'|'far'
type Packed={vertices:number,triangles:number,position:string,normal:string,shade:string,index:string}
const data=packed as Readonly<Record<string,Packed>>
/** Positions are whole fifths of a millimetre. */
const step=1/5000

function numbers<T>(text:string,view:new(b:ArrayBuffer)=>T){
  const raw=atob(text),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return new view(bytes.buffer)
}
const entry=(name:PartName,level:Level)=>data[level==='far'?name+'/far':name]!
export const names=Object.keys(parts) as PartName[]
/** Triangles of one copy, without building it. */
export const triangles=(name:PartName,level:Level='near')=>entry(name,level).triangles

/**
 * A new geometry with position, normal, uv, color and index. Keep it and share it.
 * color is a grey shade of 0 to 235, so a tint multiplies it. uv is in units of 3 m, as in streetFacade.
 */
export function partGeometry(name:PartName,level:Level='near'){
  const p=entry(name,level),n=p.vertices
  const at=numbers(p.position,Int16Array),facing=numbers(p.normal,Int8Array),shade=numbers(p.shade,Uint8Array)
  const position=new Float32Array(3*n),normal=new Float32Array(3*n),uv=new Float32Array(2*n),color=new Uint8Array(4*n)
  for(let i=0;i<n;i++){
    const x=at[3*i]!*step,y=at[3*i+1]!*step,z=at[3*i+2]!*step
    const a=facing[3*i]!,b=facing[3*i+1]!,c=facing[3*i+2]!,length=Math.hypot(a,b,c)
    position.set([x,y,z],3*i)
    normal.set([a/length,b/length,c/length],3*i)
    uv.set([(Math.abs(a)>Math.abs(c)?z:x)/3,(Math.abs(b)>.8*length?z:y)/3],2*i)
    const s=shade[i]!
    color.set([s,s,s,255],4*i)
  }
  const g=new BufferGeometry()
  g.name=level==='far'?name+'/far':name
  g.setAttribute('position',new Float32BufferAttribute(position,3))
  g.setAttribute('normal',new Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Uint8BufferAttribute(color,4,true))
  g.setIndex(new Uint16BufferAttribute(numbers(p.index,Uint16Array),1))
  return g
}
