// ENV_75 • The visible part of the loop by Puente Grau.
//
// The fronts stand on mapped lines where the map has any. Everything drawn on
// them is invented with the GEO_07 rules until there are photographs. The
// number of floors follows the map where it gives one.
import type {MeshStandardMaterial} from 'three/webgpu'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {curbRun,fromRoad,height,inside,kerbs,mouth,outline,start,street,tejada,wallAt,walls} from './layout'
import {openedEast} from './mode'
import {openedChili} from '../chili/mode'

type Wall=typeof walls[number]
/** A plain wall round the church's grounds. */
const plain=(w:Wall)=>w.street==='convent'
const tall=(w:Wall)=>{
  const x=(w.a.x+w.b.x)/2
  if(w.street==='grau'&&w.side==='north'&&x>-52)return x<-32?2:1
  if(w.street==='grau-2'&&w.side==='north')return x>113&&x<127?3:(x>74&&x<84)||x>146.4?1:2
  if(w.street==='tejada')return 2
  return undefined
}
export const houses=plot('grau',walls,tall,plain)
const ends:readonly End[]=[...(openedChili?[]:[[-99,-560.45,0,1,34,6],[-99,-550.9,0,-1,34,11],[-116,-555.7,1,0,14,16]] as const),...(openedEast?[]:[[41,-559.16,0,1,34,4],[41,-550.8,0,-1,34,9],[58,-555,-1,0,14,13]] as const)]
const beyond:readonly End[]=[[-64.2,-591,1,0,34,3],[-51.8,-591,-1,0,34,8],[-58,-608,0,1,16,12]]
const lane:readonly End[]=[[55.1,-583,1,0,34,3],[62.5,-583,-1,0,34,8],[58.8,-600.5,0,1,10,12]]
const past:readonly End[]=[[192.84,-589,1,0,34,5],[203.9,-589,-1,0,34,10],[198.4,-606.5,0,1,14,13],[229,-563,0,1,34,6],[229,-551.82,0,-1,34,11],[246.5,-557.4,-1,0,14,15]]

export function grauBuildings(source:MeshStandardMaterial){
  return drawStreets(source,'Calle Puente Grau',houses,walls,[
    {title:'San Francisco norte',has:s=>s==='lane'||s==='convent',extra:m=>{
      for(const w of walls)if(plain(w)){
        const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2,y=street(x,z)
        m.box(x-.4*w.nx,y+2.15,z-.4*w.nz,w.nx,w.nz,w.length+.04,4.5,.8,0xd9ccb5,'ashlar')
        m.box(x-.4*w.nx,y+4.48,z-.4*w.nz,w.nx,w.nz,w.length+.12,.22,1,0xc9bca6,'ashlar')
        m.box(x-.39*w.nx,y+.35,z-.39*w.nz,w.nx,w.nz,w.length+.05,.8,.86,0x998b7a,'plinth')
      }
    }},
    {title:'Puente Grau',has:s=>s==='grau',ends},
    {title:'Santa Catalina norte',has:s=>s==='catalina'||s==='catalina-2',ends:beyond},
    ...(openedEast?[{title:'Puente Grau este',has:(s:Wall['street'])=>s==='grau-2'||s==='tejada',ends:lane},
      {title:'Jerusalén a Puente Grau',has:(s:Wall['street'])=>s==='jerusalen'||s==='jerusalen-2'||s==='ayacucho',ends:past}]:[]),
  ],(x,z)=>inside(x,z)?height(x,z):street(x,z),(z,x)=>street(x,z),plain)
}

const span=(from:number,to:number,step:number)=>{
  const n=Math.ceil(Math.abs(to-from)/step)
  return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
}
const breaks=(axis:0|1,from:number,to:number,step:number,more:number[]=[])=>
  [...new Set([...span(from,to,step),...[...outline.map(p=>p[axis]),...more].filter(t=>t>from&&t<to)])].sort((a,b)=>a-b)
/** The ground falls between these two lines. */
const folds=[-36,-2]
/** Up to X 150 the road is the cobbled ground of the city. Only the sidewalks and the lane are new there. */
export function grauPaving(){
  const s=surface(height),road=surface(street),lift=.006
  const crossing={x0:-70,x1:-49,z0:-566,z1:-545}
  // Lines a hair inside each front, so that every jog keeps its own width.
  const rows=(axis:0|1,from:number,to:number,more:number[]=[])=>breaks(axis,from,to,2,more)
  for(const [from,to,side] of [[-82,crossing.x0,'north'],[-82,crossing.x0,'south'],[crossing.x1,openedEast?55.73:24,'north'],[crossing.x1,3.13,'south'],[10,openedEast?187:24,'south'],...(openedEast?[[62.55,187,'north']] as const:[])] as const){
    const d=side==='north'?-1:1
    s.strip(rows(0,from,to,folds).map(x=>{const k=kerbs[side](x),w=wallAt(side,x);return [[x,k],[x,k+d*curbRun],[x,w],[x,w+d*.5]]}),lift)
  }
  for(const [from,to] of [[-574,crossing.z0],[crossing.z1,start.catalina]] as const)for(const side of ['west','east'] as const){
    const d=side==='west'?-1:1
    s.strip(rows(1,from,to,[start.catalina-1.6]).map(z=>{const k=kerbs[side](z),w=wallAt(side,z);return [[k,z],[k+d*curbRun,z],[w,z],[w+d*.5,z]]}),lift)
  }
  // The lane, then the sidewalk of Puente Grau across its mouth.
  const low=[mouth.x-mouth.low,mouth.x+mouth.low] as const
  s.strip(rows(1,mouth.line,start.park,[mouth.from,mouth.to]).map(z=>{
    const w=wallAt('west',z,true),e=wallAt('east',z,true)
    return [[w-.5,z],[w,z],[Math.max(w+.05,low[0]),z],[low[1],z],[e,z],[e+.5,z]]
  }),lift)
  s.strip(rows(0,3.13,10,[...low]).map(x=>{const k=kerbs.south(x);return [[x,k],[x,k+curbRun],[x,mouth.line]]}),lift)
  // The four corners of the crossing. Refine only where a kerb passes.
  const under=.25
  function cell(x:number,z:number,size:number,cobbled=false){
    const mid=fromRoad(x+size/2,z+size/2),corners=[[0,0],[1,0],[0,1],[1,1]] as const
    if(size>.13&&Math.abs(mid)<size*.75+curbRun){
      for(const [i,j] of corners)cell(x+i*size/2,z+j*size/2,size/2,cobbled)
      return
    }
    const near=[[0,0],[1,0],[0,1],[1,1],[.5,.5]].some(([i,j])=>inside(x+i!*size,z+j!*size))
    if(!near)return
    if(cobbled&&corners.some(([i,j])=>fromRoad(x+i*size,z+j*size)<=under))road.quad([[x,z],[x+size,z],[x,z+size],[x+size,z+size]])
    // The kerb begins in the middle of a cell. Keep every cell it touches.
    if(corners.every(([i,j])=>fromRoad(x+i*size,z+j*size)<=0))return
    s.quad([[x,z],[x+size,z],[x,z+size],[x+size,z+size]],lift)
  }
  for(let x=crossing.x0;x<crossing.x1;x++)for(let z=crossing.z0;z<crossing.z1;z++)cell(x,z,1)
  if(!openedEast)return {walks:s.geometry(),road:undefined}
  // The sidewalk across Tejada, and Tejada itself, level like the lane.
  const low2=[tejada.x-tejada.low,tejada.x+tejada.low],edges=[tejada.x-tejada.high,tejada.x+tejada.high]
  s.strip(rows(0,55.73,62.55,[...low2,...edges]).map(x=>{const k=kerbs.north(x);return [[x,k],[x,k-curbRun],[x,tejada.line]]}),lift)
  s.strip(rows(1,-566,tejada.line,[tejada.from,tejada.to]).map(z=>[55.2,edges[0]!,low2[0]!,low2[1]!,edges[1]!,62.9].map(x=>[x,z] as const)),lift)
  // Jerusalén up to the crossing. The city's cobbles end at X 150.
  const zs=rows(1,-532,-444.9,[-448])
  for(const side of ['west','east'] as const){
    const d=side==='west'?-1:1,kerb=side==='west'?kerbs.west2:kerbs.east2
    s.strip(zs.map(z=>{const k=kerb(z),w=wallAt(side,Math.min(z,start.jerusalen),'jerusalen');return [[k,z],[k+d*curbRun,z],[w,z],[w+d*.5,z]]}),lift)
  }
  // The road runs on a little under each kerb, so no gap shows between them.
  road.strip(zs.map(z=>[[kerbs.west2(z)-under,z],[kerbs.east2(z)+under,z]]))
  road.strip(rows(0,150,187).map(x=>[[x,kerbs.north(x)-under],[x,kerbs.south(x)+under]]))
  for(let x=187;x<212.4;x++)for(let z=-573;z<-532;z++)cell(x,z,1,true)
  const flat=(l:number,r:number,f:number,n:number)=>road.quad([[l,f],[r,f],[l,n],[r,n]],-.012)
  flat(191,206,-610,-571);flat(211,250,-565,-549)
  return {walks:s.geometry(),road:road.geometry()}
}
