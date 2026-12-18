import {BoxGeometry,BufferGeometry,CylinderGeometry,Group,Mesh,MeshStandardMaterial,SphereGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart,type Planting} from '../broadleaf'
import {districtFloor,gardenLevel as y,type DistrictBuilder,type Solid} from './contracts'

// Estimated centre lines on the existing terrace. Leave the mapped east
// access, the ramp behind the monument and both ends of the beds open.
export const parkCircuit=[
  [38,-440],[40,-456],[40,-481],[9,-481],[9,-440],[24,-440],
  [24,-456],[40,-456],[40,-440],[38,-440]
] as const
export const buildPark:DistrictBuilder=({layout,plantTrees})=>{
  const group=new Group(),solids:Solid[]=[],parts:BufferGeometry[]=[],trees:Planting[]=[]
  const seats=[],lights=[],glass:BufferGeometry[]=[]
  const iron=0x213931,stone=0xa49781,bronze=0x35483f
  group.name='Plaza San Francisco'
  function piece(g:BufferGeometry,x:number,h:number,z:number,color:number){
    parts.push(tintedPart(g,x,y+h,z,color))
  }
  function box(x:number,h:number,z:number,w:number,b:number,d:number,c:number){
    piece(new BoxGeometry(w,b,d),x,h,z,c)
  }
  function post(x:number,h:number,z:number,r:number,R:number,b:number,c:number,n=10){
    piece(new CylinderGeometry(r,R,b,n),x,h,z,c)
  }
  function solid(x:number,z:number,width:number,depth:number,h:number){
    solids.push({x,z,width,depth,top:y+h,yaw:0})
  }

  for(const side of [-1,1]){
    const x=side<0?15:34
    for(const [i,z] of [-449,-462,-475].entries()){
      box(x,.067,z,6,.14,8,stone)
      box(x,.14,z,5.8,.065,7.8,0x547833)
      solid(x,z,6,8,.44)
      for(const s of [-1,1]){
        box(x+s*2.68,.294,z,.4,.30,7.75,0x355722)
        box(x,.29,z+s*3.64,5,.29,.46,0x385b27)
        for(let k=0;k<9;k++){
          const a=x+s*(1.85+.28*Math.sin(k*31+i))
          const b=z-2.9+k*.72
          piece(new SphereGeometry(.28,6,4),a,.29,b,k%2?0x638337:0x466e2d)
          if(k%3===i)piece(new SphereGeometry(.09,5,4),a,.563,b,0xc64039)
        }
        trees.push({x:x+.68*Math.sin(i*13+side+s),z:z+s*1.96,y:y+.17,yaw:i+side+s,size:1.18+.12*Math.sin(i+s+side)})
      }
      // Slatted seats face the centre. The seat anchor is at the top face.
      const a=x-side*3.65
      seats.push({x:a,z,y:y+.46,yaw:-side*Math.PI/2})
      solid(a,z,.64,2.1,.94)
      for(let k=-2;k<=2;k++)box(a+k*.106,.43,z,.095,.06,2.1,0x72422a)
      for(let k=0;k<3;k++)box(a+side*.277,.625+k*.124,z,.054,.105,2.1,0x805035)
      for(const s of [-1,1]){
        for(const t of [-1,1])box(a+t*.211,.206,z+s*.87,.065,.41,.07,iron)
        box(a+side*.24,.66,z+s*.87,.047,.54,.064,iron)
        box(a,.382,z+s*.87,.56,.056,.07,iron)
        box(a,.65,z+s*.87,.56,.05,.06,iron)
        box(a-side*.21,.53,z+s*.87,.05,.24,.05,iron)
      }
      const lx=a,lz=z+2.84
      solid(lx,lz,.4,.4,4.25)
      post(lx,.36,lz,.12,.2,.72,iron)
      post(lx,2,lz,.049,.097,2.64,iron)
      box(lx,3.18,lz,.08,.075,1.24,iron)
      lights.push({x:lx,z:lz,y:y+3.7})
      for(const s of [-1,0,1]){
        const h=s?3.5:3.88,b=lz+s*.56
        post(lx,h-.24,b,.13,.057,.18,iron)
        glass.push(new CylinderGeometry(.204,.124,.36,6).translate(lx,y+h,b))
        post(lx,h+.25,b,.028,.25,.15,iron,6)
        post(lx,h+.36,b,.006,.041,.12,iron)
      }
    }
  }
  plantTrees?.(group,trees)
  // Low octagonal basin in the square, separate from the mapped memorial.
  post(27,.21,-462,1.44,1.52,.43,stone,8)
  post(27,.47,-462,1.61,1.55,.12,0x655b51,8)
  post(27,.536,-462,1.36,1.36,.015,0x456462,8)
  post(27,.78,-462,.09,.29,.5,stone)
  solid(27,-462,3,3,1.03)

  const {x,z}=layout.park.memorial
  const base=districtFloor(x,z)!-y
  solid(x,z,1.82,1.82,base+5.56)
  box(x,base,z,1.82,.48,1.82,0x675e58)
  box(x,base+1.44,z,1.32,2.4,1.32,stone)
  for(const h of [.32,.56,2.42,2.7])box(x,base+h,z,1.58,.16,1.58,0x776f60)
  box(x,base+1.55,z+.674,.85,.64,.045,bronze)
  post(x,base+3.72,z,.31,.53,1.88,bronze,16)
  post(x,base+4.06,z,.33,.37,.088,0x242e27)
  piece(new SphereGeometry(.238,12,8).scale(.88,1.25,.95),x,base+4.91,z,bronze)
  for(const s of [-1,1]){
    piece(new CylinderGeometry(.108,.21,1.08,10).rotateZ(-s*1.05),x+s*.677,base+4.73,z,bronze)
    piece(new SphereGeometry(.117,8,6),x+s*1.16,base+5.04,z,bronze)
  }
  const mesh=new Mesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true,roughness:.85}))
  mesh.castShadow=mesh.receiveShadow=true
  const bulbs=new Mesh(mergeGeometries(glass),new MeshStandardMaterial({emissive:0xffcb78,color:0xdec497}))
  group.add(mesh,bulbs)
  // Extend camera clearance up through the trunks inside each bed.
  const cameraBlockers=solids.map(b=>b.width===6?{...b,top:y+5}:b)
  return {group,solids,cameraBlockers,seats,lights,height:districtFloor}
}
