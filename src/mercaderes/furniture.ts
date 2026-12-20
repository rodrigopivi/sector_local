import {BoxGeometry,Group,InstancedMesh,MeshStandardMaterial,Object3D} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart,type Broadleaf} from '../broadleaf'
import type {GardenKit} from '../gardens'
import {lamps,seats,tubs} from './route'

// Plaza ironwork and tree canopies share the existing materials and textures.
export function furnish(group:Group,kit:GardenKit,plant:Broadleaf){
  kit.bench(seats.map(p=>[p.x,p.z,p.yaw]),seats[0]!.y,group)
  kit.lamp(lamps.map(p=>[p.x,p.z,p.yaw]),lamps[0]!.y,group)
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number)=>
    tintedPart(new BoxGeometry(w,h,d),x,y,z,tint)
  // Recessed plinth, pale stone edging and slotted iron tree guards.
  const parts=[box(0,.07,0,1.21,.14,.85,0x50433c),box(0,.32,0,1.29,.36,.93,0xb29b80),
    box(0,.502,0,1.14,.02,.78,0x483226)]
  for(const s of [-1,1]){
    parts.push(box(0,.56,s*.438,1.34,.12,.104,0xe3cfb0),
      box(s*.618,.56,0,.104,.12,.77,0xdac4a3))
    for(let i=-4;i<=4;i++)parts.push(box(s*.368,.526,i*.083,.38,.026,.044,0x34302c))
  }
  const mesh=new InstancedMesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true,roughness:.9}),tubs.length)
  const matrix=new Object3D()
  tubs.forEach((p,i)=>{
    matrix.position.set(p.x,p.y,p.z)
    matrix.updateMatrix()
    mesh.setMatrixAt(i,matrix.matrix)
  })
  mesh.name='Jardineras de Mercaderes'
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
  plant(group,tubs.map(({x,y,z},i)=>({x,y:y+.51,z,yaw:i*2.4,size:i%4===1?.19:.36+.06*Math.sin(i*4)})))
}
