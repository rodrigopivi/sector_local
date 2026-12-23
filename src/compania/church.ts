import {BufferAttribute,BufferGeometry,Matrix4} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import data from './church.json'

// DCC_16. The outside of La Compañía, built in Blender after open photographs.
// Flat fields stand where the church is carved.
export type Finish='wall'|'dressed'|'field'|'wood'|'iron'|'dark'|'bell'
type Part={material:string,smooth:boolean,position:number[],index:number[]}

// The main door on the mapped front line (OpenStreetMap way 402182934).
export const stand={x:87.395,z:75.9,yaw:Math.PI-.0326}

/** One mesh per finish, in the church's own metres. Place them with `stand`. */
export function church(){
  const lists=new Map<Finish,BufferGeometry[]>(),spots=new Map<string,Matrix4[]>()
  for(const [name,x,y,z,a,b,c] of data.places as [string,number,number,number,number,number,number][]){
    const list=spots.get(name)??[];spots.set(name,list)
    list.push(new Matrix4().makeScale(a,b,c).setPosition(x,y,z))
  }
  for(const [name,part] of Object.entries(data.parts as Record<string,Part>)){
    const indexed=new BufferGeometry()
    indexed.setAttribute('position',new BufferAttribute(Float32Array.from(part.position,v=>v/1000),3)).setIndex(part.index)
    if(part.smooth)indexed.computeVertexNormals()
    const flat=indexed.toNonIndexed()
    if(!part.smooth)flat.computeVertexNormals()
    const finish=part.material as Finish,list=lists.get(finish)??[];lists.set(finish,list)
    for(const spot of spots.get(name)??[new Matrix4()])list.push(flat.clone().applyMatrix4(spot))
  }
  return new Map([...lists].map(([finish,list])=>[finish,mergeGeometries(list)!]))
}
