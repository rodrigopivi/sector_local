import {BufferAttribute,BufferGeometry,Color,Matrix4,Mesh,Uint8BufferAttribute,Float32BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coursedStone} from '../streetFacade'
import data from './church.json'
import street from './cloister.json'
import {stand,cloister} from './stand'

// DCC_16. The outside of La Compañía, built in Blender after open photographs.
// Flat fields stand where the church is carved.
export type Finish='wall'|'dressed'|'field'|'wood'|'iron'|'dark'|'bell'
type Part={material:string,smooth:boolean,position:number[],index:number[]}

export {stand}

/** One mesh per finish, in the church's own metres. Place them with `stand`. */
export function church(from:{parts:unknown,places:unknown[]}=data){
  const lists=new Map<Finish,BufferGeometry[]>(),spots=new Map<string,Matrix4[]>()
  for(const [name,x,y,z,a,b,c] of from.places as [string,number,number,number,number,number,number][]){
    const list=spots.get(name)??[];spots.set(name,list)
    list.push(new Matrix4().makeScale(a,b,c).setPosition(x,y,z))
  }
  for(const [name,part] of Object.entries(from.parts as Record<string,Part>)){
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

// Tints for the game's stone, and the byte that tells it stone from joinery.
const tints:Record<Finish,readonly [number,number,number]>={
  wall:[0xf6eee0,112,255],dressed:[0xfff8ea,0,255],field:[0xe2d4bc,0,255],wood:[0x67402c,0,128],iron:[0x292929,0,192],bell:[0x3a4438,0,192],dark:[0x14120f,0,255],
}
/** ENV_74. Church and cloister wall in the street's stone, one draw each. */
export function compania(source:MeshStandardMaterial){
  const stone=source.clone()
  stone.vertexColors=true
  const material=coursedStone(stone)
  return ([['La Compañía',data,stand],['Claustros de La Compañía',street,cloister]] as const).map(([name,from,at])=>{
    const parts=[...church(from)].map(([finish,g])=>{
      const [tint,joints,cut]=tints[finish],p=g.getAttribute('position'),n=g.getAttribute('normal'),color=new Color(tint).multiplyScalar(255)
      const rgba=new Uint8Array(p.count*4),info=new Uint8Array(p.count*4),uv=new Float32Array(p.count*2)
      for(let i=0;i<p.count;i++){
        rgba.set([color.r,color.g,color.b,255].map(Math.round),i*4)
        info.set([255,255,joints,cut],i*4)
        const flat=Math.abs(n.getY(i))>.7,side=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
        uv.set([(side&&!flat?p.getZ(i):p.getX(i))/3,(flat?p.getZ(i):p.getY(i))/3],i*2)
      }
      return g.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true)).setAttribute('uv',new Float32BufferAttribute(uv,2))
    })
    const mesh=new Mesh(mergeGeometries(parts)!.applyMatrix4(new Matrix4().makeRotationY(at.yaw).setPosition(at.x,0,at.z)),material)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  })
}
