import {Mesh,RedFormat,TextureLoader,type BufferGeometry,type MeshStandardMaterial,type MeshStandardNodeMaterial} from 'three/webgpu'
import {cameraViewMatrix,materialNormal,texture,uniform,uv,vec2,vec3,vec4} from 'three/tsl'
import {coursedStone} from '../streetFacade'
import picture from './relief.jpg?url'

// DCC_17. The carving of the front, from a photograph by Unukorno (CC BY 3.0, see the project README).
// relief.py makes the picture. Grey is height, and middle grey is plain stone.
const left=-7,low=1.4,span=14
/** Where a point of the church lies on the picture. Faces that look sideways, and the side door in the yard, get a plain spot. */
export const reliefAt=(x:number,y:number,facing:number):[number,number]=>
  facing>.7&&Math.abs(x)<=span/2&&y>=low?[(x-left)/span,(y-low)/span]:[.5,.02]

/** Plain until the picture arrives, and for good if it does not. */
export function carved(geometry:BufferGeometry,plain:MeshStandardNodeMaterial,stone:MeshStandardMaterial,yaw:number){
  const mesh=new Mesh(geometry,plain)
  mesh.name='Talla de La Compañía'
  mesh.castShadow=mesh.receiveShadow=true
  if(typeof document==='undefined')return mesh
  new TextureLoader().load(picture,map=>{
    map.format=RedFormat
    map.anisotropy=4
    const material=coursedStone(stone),step=1.5/2048
    const at=(x:number,y:number)=>texture(map,uv(1).add(vec2(x,y))).r
    const height=at(0,0)
    // Metres of rise per metre. The deepest cuts are about 9 cm.
    const scale=uniform(.09/(2*step*span))
    const slope=vec2(at(step,0).sub(at(-step,0)),at(0,step).sub(at(0,-step))).mul(scale)
    const turn=(x:number,y:number,z:number)=>cameraViewMatrix.mul(vec4(x,y,z,0)).xyz
    material.normalNode=materialNormal.sub(turn(Math.cos(yaw),0,-Math.sin(yaw)).mul(slope.x)).sub(turn(0,1,0).mul(slope.y)).normalize()
    // The ground between the ridges sees less sky.
    material.colorNode=vec3(material.colorNode as never).mul(height.smoothstep(.1,.72).mul(.78).add(.36))
    mesh.material=material
  },undefined,()=>console.warn('La talla de La Compañía no cargó'))
  return mesh
}
