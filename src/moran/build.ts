// ENV_74 • The visible part of General Morán and San Juan de Dios.
//
// The fronts stand on mapped lines where the map has any. Everything drawn on
// them is invented with the GEO_07 rules until Rodrigo's photographs arrive.
// La Compañía and its cloister wall follow open photographs (REF_16).
import type {MeshStandardMaterial} from 'three/webgpu'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {compania} from '../compania/church'
import {streetLevel} from '../passageLayout'
import type {Broadleaf} from '../broadleaf'
import {cells,fan} from '../paving/cells'
import {opened} from '../dataStreets/layout'
import {closures,curbRun,fromRoad,height,inside,kerbs,outline,planters,start,street,wallAt,walls,yard} from './layout'

type Wall=typeof walls[number]
/** Walls that already have a model of their own. */
const modelled=(w:Wall)=>w.street==='portal'||w.street==='yard'
const middle=(w:Wall,k:'x'|'z')=>(w.a[k]+w.b[k])/2
// Two buildings with three and five floors on the map stand at the crossing. Both get three.
const tall=(w:Wall)=>middle(w,'z')>3.5&&middle(w,'z')<59&&middle(w,'x')>177.1?3:undefined
export const houses=plot('moran',walls,tall,modelled)
const [east,south]=closures
const ends:readonly End[]=[...opened(east)?[]:[[225,58.1,0,1,34,6],[225,64.35,0,-1,34,11],[242,61.2,-1,0,14,16]] as const,...opened(south)?[]:[[178.87,93,1,0,34,3],[186.37,93,-1,0,34,8],[182.6,110,0,-1,14,13]] as const]
/** Past the rail on Álvarez Thomas, beside the church. */
const beside:readonly End[]=[[70,117,0,-1,30,6],[56,111,1,0,14,9]]

export function moranBuildings(source:MeshStandardMaterial,plantTrees?:Broadleaf){
  const {group,lights}=drawStreets(source,'Calle General Morán',houses,walls,[
    {title:'General Morán',has:s=>s==='moran'||s==='yard'||s==='portal',ends:beside,extra:m=>{
      // The nave goes on beside Álvarez Thomas. No photograph shows this wall.
      m.box(90.3,5.8,106.5,-1,0,22,11.6,13,0xf6eee0,'ashlar')
      for(const {x,z,width,depth} of planters){
        const y=height(x,z)
        for(const i of [0,1,2,3])m.box(x,y+.12+.16*i,z,0,-1,width,.145,depth,0x67402c)
        m.box(x,y+.6,z,0,-1,width-.12,.06,depth-.12,0x30231f)
      }
    }},
    {title:'San Juan de Dios',has:s=>s!=='moran'&&s!=='yard'&&s!=='portal',ends},
  ],(x,z)=>inside(x,z)?height(x,z):street(),street,modelled)
  group.add(...compania(source))
  plantTrees?.(group,planters.map(({x,z},i)=>({x,y:height(x,z)+.5,z,yaw:i*2.4,size:.4+.05*(i%3)})))
  return {group,lights}
}

const span=(from:number,to:number,step:number)=>{
  const n=Math.ceil(Math.abs(to-from)/step)
  return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
}
const breaks=(axis:0|1,from:number,to:number,step:number)=>
  [...new Set([...span(from,to,step),...outline.map(p=>p[axis]).filter(t=>t>from&&t<to)])].sort((a,b)=>a-b)
/** Where the straight sidewalks end and the crossing begins. */
const mouth={x:174,z:50}
/** Sidewalks and road. The plaza's cobbles already cover the ground up to X 150. */
export function moranPaving(){
  const walks=surface(height),road=surface(height)
  for(const side of ['north','south'] as const){
    const s=side==='north'?-1:1
    walks.strip(breaks(0,side==='north'?start.x:yard.x,mouth.x,2).map(x=>{
      const k=kerbs[side](x),w=wallAt(side,x)
      return [[x,k],[x,k+s*curbRun],[x,w],[x,w+s*.5]]
    }),.004)
  }
  const zs=breaks(1,start.z,mouth.z,2)
  for(const side of ['west','east'] as const){
    const s=side==='west'?-1:1
    walks.strip(zs.map(z=>{
      const k=kerbs[side](z),w=wallAt(side,z)
      return [[k,z],[k+s*curbRun,z],[w,z],[w+s*.5,z]]
    }),.004)
  }
  road.strip(breaks(0,150,mouth.x,2).map(x=>[[x,kerbs.north(x)],[x,kerbs.south(x)]]),.004)
  // Mercaderes' flat apron lies below the first metres. Stay just above it.
  road.strip(zs.map(z=>[[kerbs.west(z),z],[kerbs.east(z),z]]),.004)
  // The crossing and both closed arms, cut along the kerbs.
  function cell(x:number,z:number){
    if(![[0,0],[1,0],[0,1],[1,1],[.5,.5]].some(([i,j])=>inside(x+i!,z+j!)))return
    cells(x,x+1,z,z+1,fromRoad,()=>-1,(ring,part)=>fan(part===0||part===3?road:walks,ring,part===3?-.011:.004),false,curbRun)
  }
  for(let x=mouth.x;x<208.4;x++)for(let z=mouth.z;z<76.4;z++)cell(x,z)
  // The yard behind the railing, level with the sidewalk.
  const yardFloor=surface(()=>streetLevel+.13)
  yardFloor.quad([[yard.x+.2,yard.z+.4],[97.2,62.9],[yard.x+.2,76],[97.6,76.5]])
  // Ground under the views past the rails.
  if(!opened(east))road.quad([[207,57],[246,57],[207,66],[246,66]],-.012)
  if(!opened(south))road.quad([[178,75],[188,75],[178,114],[188,114]],-.012)
  return {walks:[walks.geometry(),yardFloor.geometry()],road:road.geometry()}
}
