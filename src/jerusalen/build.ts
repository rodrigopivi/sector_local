// ENV_69 • The visible part of the first Jerusalén opening.
//
// The fronts stand on mapped lines. Everything drawn on them is invented with
// the GEO_07 rules until the REF_15 photographs exist: no door, colour, floor
// count or sign here is evidence.
import type {MeshStandardMaterial} from 'three/webgpu'
import {district} from '../sanFrancisco/contracts'
import {drawStreets,plot,surface,type End} from './street'
import {openedNorth,openedZela} from './mode'
import {openedEast} from '../grau/mode'
import {cycle,fromRoad,height,inside,kerbs,outline,start,street,ugarteStart,wallAt,walls,zelaStart,type BlockNumber} from './layout'

export const houses=plot('jerusalen',walls)

const sanJose:readonly End[]=[[225,-177.59,0,-1,34,5],[225,-188.07,0,1,34,10],[242,-182.8,-1,0,14,15]]
const beyond:Readonly<Record<number,readonly End[]>>=openedNorth?{0:sanJose,2:[
  ...(openedZela?[]:[[185.6,-341,1,0,34,3],[194.57,-341,-1,0,34,8],[190,-358,0,1,14,13]] as const),
  [225,-300.24,0,-1,34,6],[225,-311.59,0,1,34,11],[242,-306,-1,0,14,16],
],4:openedZela?[
  ...(openedEast?[]:[[188.5,-462,1,0,34,3],[198.12,-462,-1,0,34,8],[193.3,-479,0,1,14,13]] as const),
  [225,-422.1,0,-1,34,6],[225,-435.57,0,1,34,11],[242,-428.8,-1,0,16,16],
]:[]}:{0:[[184.57,-219,1,0,34,3],[189.99,-219,-1,0,34,8],[187.3,-236,0,1,12,13],...sanJose]}

export function jerusalenBuildings(source:MeshStandardMaterial){
  const sections=openedNorth?['Jerusalén','Moral','Jerusalén norte','Ugarte este',...(openedZela?['Jerusalén a Zela','Zela este']:[])]:['Jerusalén','Moral']
  const section=(s:typeof walls[number]['street'])=>openedZela&&(s==='jerusalen-3'||s==='jerusalen-4'||s==='melgar')?4:s==='zela'?5:s==='moral'?1:s==='ugarte'?3:openedNorth&&s!=='jerusalen'&&s!=='san-jose'?2:0
  return drawStreets(source,'Calle Jerusalén',houses,walls,sections.map((title,index)=>({title,has:s=>section(s)===index,ends:beyond[index]??[],
    ...(index?{}:{extra:m=>{
      for(let z=start.z-1;z>-174;z-=1.5)for(const side of [-1,1])
        m.box(cycle.x(z)+side*cycle.width/2,street(z)+.004,z,0,1,.075,.024,.88,0xede2c3)
    }})})),(x,z)=>inside(x,z)?height(x,z):street(z),street)
}

/** Where the two straight sidewalks end and the crossing begins. */
const mouth={x:180.5,z:-174}
/** The straight part of Jerusalén between Moral and Ugarte. */
const gap={near:-196,far:-296}
/** The same between Ugarte and Zela. */
const gap2={near:-325,far:-417}
const {curbRun}=district.profile
const span=(from:number,to:number,step:number)=>{
  const n=Math.ceil(Math.abs(to-from)/step)
  return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
}
/** Sidewalks and road. The original cobbles already cover Moral up to X 150. */
export function jerusalenPaving(){
  const walks=surface(height),road=surface(height)
  const breaks=(axis:0|1,from:number,to:number,step:number)=>
    [...new Set([...span(from,to,step),...outline.map(p=>p[axis]).filter(t=>t>Math.min(from,to)&&t<Math.max(from,to))])].sort((a,b)=>a-b)
  const zs=breaks(1,start.z,mouth.z,2),xs=breaks(0,start.x,mouth.x,2)
  for(const side of ['west','east'] as const){
    const s=side==='west'?-1:1
    walks.strip(zs.map(z=>{
      const k=kerbs[side](z),w=wallAt(side,z)
      return [[k,z],[k+s*curbRun,z],[w,z],[w+s*.5,z]]
    }))
  }
  for(const side of ['far','plaza'] as const){
    const s=side==='far'?-1:1
    walks.strip(xs.map(x=>{
      const k=(side==='far'?kerbs.north:kerbs.south)(x),w=wallAt(side,x)
      return [[x,k],[x,k+s*curbRun],[x,w],[x,w+s*.5]]
    }))
  }
  // Mercaderes' flat apron lies below the first metres. Stay just above it.
  road.strip(zs.map(z=>[[kerbs.west(z),z],[kerbs.east(z),z]]),.004)
  road.strip(xs.filter(x=>x>=150).concat(150).sort((a,b)=>a-b).map(x=>[[x,kerbs.north(x)],[x,kerbs.south(x)]]))
  // The crossing and both closed arms. Refine only where a kerb passes.
  function cell(x:number,z:number,size:number){
    const mid=fromRoad(x+size/2,z+size/2)
    if(size>.13&&Math.abs(mid)<size*.75+curbRun){
      for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]] as const)cell(x+i*size/2,z+j*size/2,size/2)
      return
    }
    const near=[[0,0],[1,0],[0,1],[1,1],[.5,.5]].some(([i,j])=>inside(x+i!*size,z+j!*size))
    if(!near)return
    ;(mid>0?walks:road).quad([[x,z],[x+size,z],[x,z+size],[x+size,z+size]])
  }
  for(let x=mouth.x;x<208.4;x++)for(let z=openedNorth?gap.near:-203;z<mouth.z;z++)cell(x,z,1)
  /** The same again for a later block: two straight streets. */
  function block(number:BlockNumber,zs:number[],xs:number[],far:(x:number)=>number,plaza:(x:number)=>number){
    for(const side of ['west','east'] as const){
      const s=side==='west'?-1:1
      walks.strip(zs.map(z=>{
        const k=kerbs[side](z),w=wallAt(side,z,number)
        return [[k,z],[k+s*curbRun,z],[w,z],[w+s*.5,z]]
      }))
    }
    for(const side of ['far','plaza'] as const){
      const s=side==='far'?-1:1
      walks.strip(xs.map(x=>{
        const k=(side==='far'?far:plaza)(x),w=wallAt(side,x,number)
        return [[x,k],[x,k+s*curbRun],[x,w],[x,w+s*.5]]
      }))
    }
    road.strip(zs.map(z=>[[kerbs.west(z),z],[kerbs.east(z),z]]))
    road.strip(xs.filter(x=>x>=150).concat(150).sort((a,b)=>a-b).map(x=>[[x,far(x)],[x,plaza(x)]]))
  }
  if(openedNorth){
    // ENV_72. Each block ends in one crossing.
    block(1,breaks(1,gap.near,gap.far,2),breaks(0,ugarteStart,mouth.x+2,2),kerbs.north2,kerbs.south2)
    for(let x=mouth.x+2;x<208.4;x++)for(let z=-325;z<gap.far;z++)cell(x,z,1)
  }
  if(openedZela){
    // ENV_73. Jerusalén stands 5 m further east at Zela.
    block(2,breaks(1,gap2.near,gap2.far,2),breaks(0,zelaStart,mouth.x+5,2),kerbs.north3,kerbs.south3)
    for(let x=mouth.x+5;x<208.4;x++)for(let z=-446;z<gap2.far;z++)cell(x,z,1)
  }
  // Ground under the views past the rails.
  const flat=(l:number,r:number,f:number,n:number)=>road.quad([[l,f],[r,f],[l,n],[r,n]],-.012)
  if(openedZela){if(!openedEast)flat(187,200,-483,-444);flat(207,246,-437,-420);flat(207,246,-313,-298)}
  else if(openedNorth){flat(184,196,-362,-323);flat(207,246,-313,-298)}
  else flat(183,192,-240,-201)
  flat(207,246,-190,-175)
  return {walks:walks.geometry(),road:road.geometry()}
}
