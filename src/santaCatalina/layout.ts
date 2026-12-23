// REF_07, plaza metres. Retain station depths and the existing passage width.
import {district} from '../sanFrancisco/contracts'
import {openedGrau} from '../grau/mode'
import {openedBolivar,openedMoralWest,openedUgarteWest} from '../bolivar/mode'
import {laneOffset,clamp01} from '../elevations'
import {approaches} from '../passageLayout'

export const start=district.profile.blendStart,end=-501,half=5.5,arm=14
export const portal=-304.9
const {outer:west,inner:east}=approaches[0]
// Provisional visitor court behind the existing portal. The passage is roofed.
export const court={mouth:west,near:west-6,far:west-21,half:7.5,throat:1.76}
export const flowerbed={x:west-13,z:portal+2.7,width:3.4,depth:2.4}

function sidesForSeats(){
  return [-153,-207,-244,-282,-351,-407,-467].map((z,i)=>{
    const sign=i%2?1:-1
    return {x:sign>0?east-2.11:west+2.11,z,sign}
  })
}
export function courtClearance(x:number,z:number){
  return Math.min(x-court.far,court.near-x,court.half-Math.abs(z-portal))
}
export const crossings=[
  {name:'Calle Moral',z:-185.2,side:0},
  {name:'Calle Ugarte',z:-288.4,side:-1},
  {name:'Calle Ugarte',z:-308.7,side:1},
  {name:'Calle Zela',z:-431.4,side:1},
  {name:'Calle Zela',z:-489.6,side:-1},
]
export const sides=[-1,1].map(sign=>{
  const x=sign<0?west:east
  const gaps=crossings.filter(c=>!c.side||c.side===sign)
  const runs=[start,...gaps.map(c=>c.z-half)].map((south,i)=>({
    south,north:gaps[i]?gaps[i]!.z+half:end,
  }))
  return {x,sign,runs,gaps,limit:x+sign*arm}
})
// REF_07 moral.jpg. The diagonal entrance faces southwest across Moral.
export const chamfer={x:east,z:sides[1]!.runs[1]!.south,cut:2.6}
export function cornerRise(u:number,v:number){
  return district.profile.curbHeight*clamp01(u/1.8+v/1.6)+.01*clamp01(v/1.6)
}
export const closures=[
  ...sides.filter(s=>s.sign<0).flatMap(s=>s.gaps.map(({z},i)=>({id:i===0?'moral-catalina':'outer',axis:'x' as const,at:s.limit,lo:z-half,hi:z+half})).filter((_,i)=>!(openedBolivar&&i===2)&&!(openedUgarteWest&&i===1)&&!(openedMoralWest&&i===0))),
  // Santa Catalina goes on to Puente Grau (ENV_75).
  ...(openedGrau?[]:[{axis:'z' as const,at:end,lo:west,hi:east}]),
]
export const planters=Array.from({length:6},(_,i)=>({x:west+3.8,z:-135-i*7.6}))
export const lamps=sides.flatMap(s=>s.runs.flatMap(({north,south})=>{
  const count=Math.ceil((south-north)/31)
  return Array.from({length:count},(_,i)=>({x:s.x-s.sign*2.12,z:south-(i+.5)*(south-north)/count,sign:s.sign}))
}))
export const seats=sidesForSeats().map(s=>lamps.some(l=>Math.abs(s.z-l.z)<2&&s.sign===l.sign)?{...s,z:s.z-3}:s)
export function clearance(x:number,z:number){
  let d=Math.min(x-west,east-x)
  for(const s of sides)for(const c of s.gaps)
    d=Math.max(d,Math.min((s.limit-x)*s.sign,(x-s.x)*s.sign+east-west,half-Math.abs(z-c.z)))
  const u=x-chamfer.x,v=chamfer.z-z
  d=Math.max(d,Math.min(half*2+v,u+east-west,(chamfer.cut-u-v)*Math.SQRT1_2))
  return openedGrau?(z<end?-1:d):Math.min(d,z-end)
}
export function catalinaName(x:number,z:number){
  if(x> -20||z>start)return
  if((x<=west&&courtClearance(x,z)>=0)||(Math.abs(z-portal)<7&&x< -58))return 'Monasterio de Santa Catalina'
  return crossings.find(c=>Math.abs(z-c.z)<=half)?.name??'Calle Santa Catalina'
}
export const roadY=(z:number)=>district.section(z).street+laneOffset(west)
export const curb=2.65,bevel=.26,ramp=1.6
export function rise(distance:number,along:number){
  return .105*Math.min(clamp01((curb-distance)/bevel),clamp01(along/ramp))
}
export function catalinaFloor(x:number,z:number){
  if(courtClearance(x,z)>=0 || (x>=court.near&&x<=west&&Math.abs(z-portal)<=court.throat))
    return roadY(z)+.105
  if(x> -20||z>start||clearance(x,z)<0)return
  const y=roadY(z)
  if(x>=chamfer.x && z<=chamfer.z && x-chamfer.x+chamfer.z-z<=chamfer.cut)
    return y+cornerRise(x-chamfer.x,chamfer.z-z)
  for(const s of sides){
    const d=(s.x-x)*s.sign
    if(d>=0&&d<curb)for(const r of s.runs)
      if(z<=r.south&&z>=r.north)return y+rise(d,Math.min(r.south-z,z-r.north))
  }
  return y
}
