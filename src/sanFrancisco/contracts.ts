import {openedGrau,mouthEast} from '../grau/mode'
import {atriumGrade,atriumInset,atriumLift,zelaRise} from '../elevations'
import type {Broadleaf} from '../broadleaf'
import type {GardenKit} from '../gardens'
import type { Group, MeshStandardMaterial } from 'three/webgpu'
import { sanFranciscoLayout, type SanFranciscoLayout, type XZ } from './layout'

// Shared by rendering, movement, weather and the four district builders.
// Full dimensions in metres, yaw in radians around +Y. Grounded boxes.
export type Solid=XZ & {width:number,depth:number,yaw:number,top:number}
// garden: the main plaza's textured garden kit (ENV_44). Absent in geometry-only tools.
export type BuilderInput={layout:SanFranciscoLayout,stone:MeshStandardMaterial,plantTrees?:Broadleaf,garden?:GardenKit}
export type BuilderOutput={
  group:Group,solids:Solid[],cameraBlockers?:Solid[],
  height?:(x:number,z:number)=>number|undefined,
  seats?:(XZ & {y:number,yaw:number})[],lights?:(XZ & {y:number})[],
  /** Open shop windows at street level, outward normal and width (ENV_46). */
  displays?:(XZ & {nx:number,nz:number,w:number})[]
}
export type DistrictBuilder=(input:BuilderInput)=>BuilderOutput
export const district=sanFranciscoLayout({
  grade:{'passage-moral':.003,'moral-ugarte':.0035,'ugarte-zela':.004},
})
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

export const gardenLevel=district.section(south).street+.004
export const churchLevel=gardenLevel+atriumLift
/**
 * West face of the nave on the garden side (ENV_45): the mapped footprint
 * runs from X 62.6 at the tower to 62.9 at its north end. The platform and
 * flight continue between the garden edge (divide) and this wall.
 */
export const naveX=62.7
/** North face of the tower and front block, where the nave wall begins. */
export const naveStart=-466.07
// Render the underlying Zela walk separately, including the parts buried
// under the steps. The player and footwear select the highest surface.
export function routeBase(x:number,z:number){
  if(z>profile.blendStart)return
  if(z<south && x>=west && x<=east && z>=(x<naveX?north:front))return gardenLevel
  const open=district.height(x,z)
  if(open===undefined)return
  // The street ends here, so Zela's north sidewalk runs straight across it (ENV_89).
  const end=(south+profile.cross.Zela.walk-z)/profile.curbRun
  const h=end>0?Math.max(open,district.section(z).street+profile.curbHeight*Math.min(1,end)):open
  if(z>=south+.8)return h
  return gardenLevel+(h-gardenLevel)*(z-south)/.8
}
export function districtFloor(x:number,z:number){
  const h=routeBase(x,z)
  if(h===undefined||x<west||z<north||z>south+4.4)return h
  const walk=z>=south&&x>=east-13?Math.max(h,gardenLevel+zelaRise(east-x,z-south)):h
  if(x>east)return walk
  const rise=atriumGrade(divide-x,south-z)
  // Zela's rising walk buries the lowest courses toward the east end.
  const buried=z<south && z>=south-atriumInset && x>=east-13?gardenLevel+zelaRise(east-x,0):-Infinity
  return Math.max(walk,buried,rise>0?gardenLevel+rise:-Infinity)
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
      .9,Math.hypot(a.x-b.x,a.z-b.z)+.035,f.roof+district.section((a.z+b.z)/2).street+.01,yaw)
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
// San Francisco goes on past the park's west edge (ENV_75).
across(openedGrau?mouthEast:west-1,naveX+1,north-.5,7)
across(divide,east,front-.5,14)
box(west-.5,(north+south)/2,1,south-north,6)
box(east+.5,(front+south)/2,1,south-front,8)
// The nave's west wall stands on the platform beside the garden (ENV_45).
box(naveX+.5,(north+naveStart)/2,1,naveStart-north,12)
/** The atrium's edge along Zela, at the top of the flight (ENV_42). */
export const atriumEdge=south-atriumInset
export const rails=[ [divide,church.fence.x-church.fence.width/2],
  [church.fence.x+church.fence.width/2,east] ] as const
for(const [a,b] of rails)box((a+b)/2,atriumEdge,b-a,.15,1.65+churchLevel)

// The rail runs the top of the garden flight the whole side (ENV_45),
// leaving the park link open at the Zela corner and a gate opposite the
// side chapel's portal.
const railStart=atriumEdge-3.5
export const chapelZ=-474.6
const rail=(a:number,b:number)=>({x:divide,z:(a+b)/2,width:.15,depth:a-b,top:churchLevel+1.65,yaw:0})
export const gardenRails=[rail(railStart,chapelZ+1.8),rail(chapelZ-1.8,north+.1)]
export const gardenRail=gardenRails[0]!
walls.push(...gardenRails)
export const groves=[14,33].flatMap(x=>[-449,-462,-475].map(z=>({x,z})))
export const marker=park.memorial
export const props:Solid[]=[...groves.map(p=>({...p,width:.6,depth:.6,top:5+gardenLevel,yaw:0})),
  {...marker,width:1.8,depth:1.8,top:4+gardenLevel,yaw:0}]
