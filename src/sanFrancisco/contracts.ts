import type {Broadleaf} from '../broadleaf'
import type { Group, MeshStandardMaterial } from 'three/webgpu'
import { sanFranciscoLayout, type SanFranciscoLayout, type XZ } from './layout'

// Shared by rendering, movement, weather and the four district builders.
// Full dimensions in metres, yaw in radians around +Y. Grounded boxes.
export type Solid=XZ & {width:number,depth:number,yaw:number,top:number}
export type BuilderInput={layout:SanFranciscoLayout,stone:MeshStandardMaterial,plantTrees?:Broadleaf}
export type BuilderOutput={
  group:Group,solids:Solid[],cameraBlockers?:Solid[],
  height?:(x:number,z:number)=>number|undefined,
  seats?:(XZ & {y:number,yaw:number})[],lights?:(XZ & {y:number})[]
}
export type DistrictBuilder=(input:BuilderInput)=>BuilderOutput
export const district=sanFranciscoLayout()
const {church,park,profile,crossings}=district
const zela=crossings[2]!
export const precinct={
  west:park.walks[1]!.at(-1)!.x,east:zela.zone.x1+4,
  north:park.walks[0]![0]!.z,south:zela.zone.z0,
  divide:church.tower.x-4,front:church.portal.z
}
const {west,east,north,south,divide,front}=precinct
export function districtName(x:number,z:number){
  if(z>profile.blendStart)return
  if(z<=south)return x<divide?'Plaza San Francisco':'Templo de San Francisco'
  return crossings.find(c=>z>=c.zone.z0&&z<=c.zone.z1)?.name??'Calle San Francisco'
}

// The temporary forecourt and garden meet at grade. Keep the civic space
// open behind the gate so the player can turn west onto the park link.
export function districtFloor(x:number,z:number){
  if(z>profile.blendStart)return
  if(z<south && x>=west && x<=east && z>=(x<divide?north:front))return district.section(south).street+.004
  const h=district.height(x,z)
  // Drop the back of Zela’s sidewalk flush with the open garden apron.
  if(h===undefined || z>=south+.8)return h
  const base=district.section(south).street+.004
  return base+(h-base)*(z-south)/.8
}
export const walls:Solid[]=[]
function box(x:number,z:number,width:number,depth:number,top:number,yaw=0){
  walls.push({x,z,width,depth,top,yaw})
}
// Thin overlapping faces track the measured drift. Their rear edges are
// sealed by the returns, including the long west arm at the garden.
for(const f of district.frontages){
  const side=f.side==='left'?-1:1
  for(let i=1;i<f.line.length;i++){
    const a=f.line[i-1]!,b=f.line[i]!
    const yaw=Math.atan2(a.x-b.x,a.z-b.z)
    box((a.x+b.x)/2+side*.45*Math.cos(yaw),(a.z+b.z)/2-side*.45*Math.sin(yaw),
      .9,Math.hypot(a.x-b.x,a.z-b.z)+.035,f.roof,yaw)
  }
}
export const frontageCount=walls.length
for(const c of crossings){
  for(const k of c.corners){
    if(c===zela&&!k.near)continue
    const end=c.closures[k.side==='left'?0:1]!.at
    box((end+k.building.x)/2,k.building.z+(k.near?.5:-.5),Math.abs(end-k.building.x)+.06,1,6)
  }
}
const [left,right]=zela.closures
function across(a:number,b:number,z:number,h:number){
  box((a+b)/2,z,b-a,1,h)
}
across(left!.at,west,south-.5,6)
across(east,right!.at,south-.5,6)
across(west-1,divide+1,north-.5,7)
across(divide,east,front-.5,14)
box(west-.5,(north+south)/2,1,south-north,6)
box(east+.5,(front+south)/2,1,south-front,8)
box(divide+.5,(north+front)/2,1,front-north,8)
export const rails=[ [divide,church.fence.x-church.fence.width/2],
  [church.fence.x+church.fence.width/2,east] ] as const
for(const [a,b] of rails)box((a+b)/2,south,b-a,.15,1.65)

export const groves=[14,33].flatMap(x=>[-449,-462,-475].map(z=>({x,z})))
export const marker=park.memorial
export const props:Solid[]=[...groves.map(p=>({...p,width:.6,depth:.6,top:5,yaw:0})),
  {...marker,width:1.8,depth:1.8,top:4,yaw:0}]
