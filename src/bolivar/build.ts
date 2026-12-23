// ENV_81 • What stands along Zela west, Simón Bolívar and Villalba to Zela.
//
// The houses are invented with the rules of GEO_07 and GEO_12 on mapped lines.
// Behind the convent's wall only the outlines are mapped, so its buildings
// there are plain blocks.
import type {MeshStandardMaterial} from 'three/webgpu'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {closures,convent,curbRun,fromRoad,height,inside,street,walls,type Wall} from './layout'

const plain=convent
export const houses=plot('bolivar',walls,()=>undefined,plain)
const [south,villalba]=closures
const ends:readonly End[]=[[south.lo,south.at+17,1,0,34,5],[(south.lo+south.hi)/2,south.at+35,0,-1,14,13]]
const past:readonly End[]=[[villalba.lo,villalba.at+17,1,0,34,7],[villalba.hi,villalba.at+17,-1,0,34,4],[(villalba.lo+villalba.hi)/2,villalba.at+35,0,-1,12,11]]
/** Buildings of the convent on the map: middle, width and depth. */
const inner=[[-163.8,-473.8,6,3.6],[-135.5,-459.5,4.4,11.4],[-127.8,-469.2,5,8],[-112.7,-459.4,10.6,10],[-101.6,-465,4.7,9.8],[-123.3,-469.7,2,5]] as const

export function bolivarBuildings(source:MeshStandardMaterial){
  return drawStreets(source,'Calle Simón Bolívar',houses,walls,[
    {title:'Zela oeste',has:s=>s==='zela-convento',extra:m=>{
      for(const w of walls)if(plain(w)){
        const x=(w.a.x+w.b.x)/2,z=(w.a.z+w.b.z)/2,y=street(x,z)
        m.box(x-.4*w.nx,y+2.1,z-.4*w.nz,w.nx,w.nz,w.length+.04,4.5,.8,0xc9bfae,'ashlar')
        m.box(x-.4*w.nx,y+4.42,z-.4*w.nz,w.nx,w.nz,w.length+.1,.2,1,0xb9ae9b,'ashlar')
        m.box(x-.39*w.nx,y+.3,z-.39*w.nz,w.nx,w.nz,w.length+.05,.8,.86,0x998b7a,'plinth')
      }
      m.box(south.hi+.4,street(south.hi,south.at)+2.1,south.at+18,-1,0,36,4.5,.8,0xc9bfae,'ashlar')
      for(const [x,z,w,d] of inner){const y=street(x,z);m.box(x,y+2.6,z,0,1,w,5.6,d,0xcdc3b2,'ashlar');m.box(x,y+5.45,z,0,1,w+.3,.18,d+.3,0xb3a793,'ashlar')}
    }},
    {title:'Simón Bolívar',has:s=>s==='bolivar',ends},
    {title:'Zela a Villalba',has:s=>s==='zela-villalba'||s==='villalba-2',ends:past},
  ],(x,z)=>inside(x,z)?height(x,z):street(x,z),(z,x)=>street(x,z),plain)
}

/** Squares over the streets, small only where a kerb passes. The city's own cobbles reach X −150. */
export function bolivarPaving(){
  const s=surface(height),road=surface(street),lift=.006
  const corners=[[0,0],[1,0],[0,1],[1,1]] as const,also=[[.5,0],[0,.5],[1,.5],[.5,1],[.5,.5]] as const
  function cell(x:number,z:number,size:number){
    const mid=fromRoad(x+size/2,z+size/2)
    if(size>.13&&(Math.abs(mid)<size*.75+curbRun||x>-81&&size>.6)){
      for(const [i,j] of corners)cell(x+i*size/2,z+j*size/2,size/2)
      return
    }
    if(![...corners,...also].some(([i,j])=>inside(x+i*size,z+j*size)))return
    const quad=[[x,z],[x+size,z],[x,z+size],[x+size,z+size]] as [number,number][]
    if(corners.some(([i,j])=>fromRoad(x+i*size,z+j*size)>0))s.quad(quad,lift)
  }
  const boxes=new Set<string>()
  for(const {a,b} of walls)for(let x=Math.floor(Math.min(a.x,b.x))-12;x<Math.max(a.x,b.x)+12;x++)for(let z=Math.floor(Math.min(a.z,b.z))-12;z<Math.max(a.z,b.z)+12;z++)boxes.add(x+','+z)
  for(const k of boxes){const [x,z]=k.split(',').map(Number) as [number,number];if(x>= -77)continue
    cell(x,z,1)
    // Whole squares of road, also a little way under the sidewalks.
    if(x< -149&&fromRoad(x+.5,z+.5)<.8&&corners.some(([i,j])=>inside(x+i,z+j)))road.quad([[x,z],[x+1,z],[x,z+1],[x+1,z+1]])
  }
  for(const c of closures)road.quad([[c.lo,c.at-.1],[c.hi,c.at-.1],[c.lo,c.at+36],[c.hi,c.at+36]],-.02)
  return {walks:s.geometry(),road:road.geometry()}
}
