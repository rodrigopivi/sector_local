// ENV_81 • What stands along Zela west, Simón Bolívar and Villalba to Zela.
//
// The houses are invented with the rules of GEO_07 and GEO_12 on mapped lines.
// Behind the convent's wall only the outlines are mapped, so its buildings
// there are plain blocks.
import type {MeshStandardMaterial} from 'three/webgpu'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {house} from '../casaMoral/house'
import {openedMoralWest,openedUgarteWest} from './mode'
import {cells} from '../chili/build'
import {behind,casa,closures,convent,fromRoad,height,inside,street,walls,type Wall} from './layout'

const plain=(w:Wall)=>convent(w)||casa(w)
export const houses=plot('bolivar',walls,()=>undefined,plain)
const [south,villalba]=closures
/** Moral goes on down to the river. */
const down:readonly End[]=[[-269,-195.7,0,1,34,6],[-269,-185.7,0,-1,34,9]]
const ends:readonly End[]=[[south.lo,south.at+17,1,0,34,5],...(openedUgarteWest?[[south.hi,south.at+17,-1,0,34,8]] as const:[]),[(south.lo+south.hi)/2,south.at+35,0,-1,14,13]]
const past:readonly End[]=[[villalba.lo,villalba.at+17,1,0,34,7],[villalba.hi,villalba.at+17,-1,0,34,4],[(villalba.lo+villalba.hi)/2,villalba.at+35,0,-1,12,11]]
/** Buildings of the convent on the map behind Bolívar and Ugarte. */
const back=[[-160.2,-394.5,19,9],[-158,-381.5,11,15],[-166,-365,6,13],[-155.5,-368.5,8,6],[-154,-360.5,11,6],[-151,-343.5,16,9],[-157,-328,14,8],[-153,-309,17,16],[-162.5,-307,4,18],[-126,-297.8,30,3.6]] as const
/** Buildings of the convent on the map: middle, width and depth. */
const inner=[[-163.8,-473.8,6,3.6],[-135.5,-459.5,4.4,11.4],[-127.8,-469.2,5,8],[-112.7,-459.4,10.6,10],[-101.6,-465,4.7,9.8],[-123.3,-469.7,2,5]] as const

type Batch=Parameters<NonNullable<Parameters<typeof drawStreets>[4][number]['extra']>>[0]
/** The convent's wall in short pieces, so its top follows the ground. */
function enclose(m:Batch,has:(w:Wall)=>boolean){
  for(const w of walls)if(convent(w)&&has(w)){
    const n=openedUgarteWest?Math.ceil(w.length/12):1,size=w.length/n
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=w.a.x+(w.b.x-w.a.x)*t,z=w.a.z+(w.b.z-w.a.z)*t,y=street(x,z)
      m.box(x-.4*w.nx,y+2.1,z-.4*w.nz,w.nx,w.nz,size+.04,4.5,.8,0xc9bfae,'ashlar')
      m.box(x-.4*w.nx,y+4.42,z-.4*w.nz,w.nx,w.nz,size+(n>1?.02:.1),.2,1,0xb9ae9b,'ashlar')
      m.box(x-.39*w.nx,y+.3,z-.39*w.nz,w.nx,w.nz,size+.05,.8,.86,0x998b7a,'plinth')
    }
  }
}
function blocks(m:Batch,list:readonly (readonly [number,number,number,number])[]){
  for(const [x,z,w,d] of list){const y=street(x,z);m.box(x,y+2.6,z,0,1,w,5.6,d,0xcdc3b2,'ashlar');m.box(x,y+5.45,z,0,1,w+.3,.18,d+.3,0xb3a793,'ashlar')}
}

export function bolivarBuildings(source:MeshStandardMaterial){
  return drawStreets(source,'Calle Simón Bolívar',houses,walls,[
    {title:'Zela oeste',has:s=>s==='zela-convento',extra:m=>{
      enclose(m,w=>w.street==='zela-convento'||w.street==='bolivar')
      if(!openedUgarteWest)m.box(south.hi+.4,street(south.hi,south.at)+2.1,south.at+18,-1,0,36,4.5,.8,0xc9bfae,'ashlar')
      blocks(m,inner)
    }},
    {title:'Simón Bolívar',has:s=>s==='bolivar',...(openedUgarteWest?{}:{ends})},
    {title:'Zela a Villalba',has:s=>s==='zela-villalba'||s==='villalba-2',...(openedUgarteWest?{}:{ends:past})},
    ...(openedUgarteWest?[
      {title:'Bolívar a Ugarte',has:(s:string)=>s==='bolivar-2',...(openedMoralWest?{}:{ends}),extra:(m:Batch)=>{enclose(m,w=>w.street==='bolivar-2');blocks(m,back)}},
      {title:'Villalba a Ugarte',has:(s:string)=>s==='villalba-3',...(openedMoralWest?{}:{ends:past})},
      {title:'Ugarte oeste',has:(s:string)=>s==='ugarte-convento'||s==='ugarte-villalba',extra:(m:Batch)=>enclose(m,w=>w.street==='ugarte-convento')},
    ]:[]),
    ...(openedMoralWest?[
      {title:'Bolívar a Moral',has:(s:string)=>s==='bolivar-3',ends},
      {title:'Villalba a Moral',has:(s:string)=>s==='villalba-4',ends:past},
      {title:'Moral oeste',has:(s:string)=>s==='moral-casa'||s==='moral-villalba',ends:down},
    ]:[]),
  ],(x,z)=>inside(x,z)?height(x,z):street(x,z),(z,x)=>street(x,z),plain)
}
export const casaDelMoral=(source:MeshStandardMaterial)=>openedMoralWest?house(source,height):undefined

/** One-metre squares cut along the kerbs and the fronts. The city's own cobbles reach X −150. */
export function bolivarPaving(){
  const s=surface(height),road=surface(street),lift=.006
  // Four corners in one square, the rest as a square with two corners in one place.
  const fan=(to:typeof s,ring:readonly (readonly [number,number])[],h=0)=>{
    for(let i=2;i<ring.length;i+=2)to.quad([ring[0]!,ring[i-1]!,ring[i+1]??ring[i]!,ring[i]!].map(p=>[p[0],p[1]]) as [number,number][],h)
  }
  const limit=(x:number,z:number)=>Math.max(behind(x,z)-.35,x+77)
  const done=new Set<number>()
  for(const {a,b} of walls)for(let x=Math.floor(Math.min(a.x,b.x))-8;x<Math.max(a.x,b.x)+8;x++)for(let z=Math.floor(Math.min(a.z,b.z))-8;z<Math.max(a.z,b.z)+8;z++){
    const k=x*4096+z
    if(done.has(k))continue
    done.add(k)
    if(limit(x+.5,z+.5)<1)cells(x,x+1,z,z+1,fromRoad,limit,(ring,part)=>{
      if(part===0||part===3){if(x< -149)fan(road,ring,part?-.015:0)}
      if(part===1||part===2)fan(s,ring,lift)
    })
  }
  for(const c of closures)if(c.axis==='x')road.quad([[c.at-36,c.lo],[c.at+.1,c.lo],[c.at-36,c.hi],[c.at+.1,c.hi]],-.02)
  else road.quad([[c.lo,c.at-.1],[c.hi,c.at-.1],[c.lo,c.at+36],[c.hi,c.at+36]],-.02)
  return {walks:s.geometry(),road:road.geometry()}
}
