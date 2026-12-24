// ENV_81 • What stands along Zela west, Simón Bolívar and Villalba to Zela.
//
// The houses are invented with the rules of GEO_07 and GEO_12 on mapped lines.
// Behind the convent's wall only the outlines are mapped, so its buildings
// there are plain blocks.
import type {MeshStandardMaterial} from 'three/webgpu'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {design} from '../northPilot/build'
import {house} from '../casaMoral/house'
import {church as sanAgustin} from '../sanAgustin/church'
import {openedAgustin,openedBolognesi,openedCruzVerde,openedMarina,openedMoralWest,openedUgarteWest} from './mode'
import {cells} from '../chili/build'
import {brush} from '../chili/park'
import {near,widths} from '../chili/layout'
import {climbLamps,climbWalks,drawClimb,own} from '../marina/climbs'
import {along} from '../marina/plan'
import {behind,casa,climbing,church,closures,convent,courtLevel,inCourt,lot,mouth,wing,fromRoad,gardenWall,height,inside,railed,street,walls,type Wall} from './layout'

const plain=(w:Wall)=>convent(w)||casa(w)||church(w)||mouth(w)||lot(w)||railed(w)
export const houses=plot('bolivar',walls,()=>undefined,plain)
// ENV_86. This key keeps equal shop signs at least 25 m apart from Bolognesi to San Agustín.
const last=houses.slice(0,0)
for(const [i,h] of houses.entries())if(openedBolognesi&&/^(bolognesi|sucre-2|cruzverde-2|(ugarte|moral|agustin)-marina)/.test(h.street)){
  last.push(houses[i]={...h,...design(h.id+'k',h.wall.width,42,h.plan.floors,last.slice(-2),h.plan.floors)})
}
const [south,villalba]=closures
/** Moral goes on down to the river. */
const down:readonly End[]=[[-269,-195.7,0,1,34,6],[-269,-185.7,0,-1,34,9]]
/** San Agustín too. */
const reach=openedCruzVerde?-10:0
const toRiver:readonly End[]=[[-269+reach,-73.6,0,1,34,3],[-269+reach,-63.7,0,-1,34,7],[-287+reach,-68.6,1,0,13,11]]
const ends:readonly End[]=[[south.lo,south.at+17,1,0,34,5],...(openedUgarteWest?[[south.hi,south.at+17,-1,0,34,8]] as const:[]),[(south.lo+south.hi)/2,south.at+35,0,-1,14,13]]
const past:readonly End[]=[[villalba.lo,villalba.at+17,1,0,34,7],[villalba.hi,villalba.at+17,-1,0,34,4],[(villalba.lo+villalba.hi)/2,villalba.at+35,0,-1,12,11]]
/** Bolognesi goes on to its bridge. */
const toBridge:readonly End[]=[[-304,49,0,1,34,6],[-304,58,0,-1,34,4],[-322,53.5,1,0,12,10]]
/** Buildings of the convent on the map behind Bolívar and Ugarte. */
const back=[[-160.2,-394.5,19,9],[-158,-381.5,11,15],[-166,-365,6,13],[-155.5,-368.5,8,6],[-154,-360.5,11,6],[-151,-343.5,16,9],[-157,-328,14,8],[-153,-309,17,16],[-162.5,-307,4,18],[-126,-297.8,30,3.6]] as const
/** Buildings of the convent on the map: middle, width and depth. */
const inner=[[-163.8,-473.8,6,3.6],[-135.5,-459.5,4.4,11.4],[-127.8,-469.2,5,8],[-112.7,-459.4,10.6,10],[-101.6,-465,4.7,9.8],[-123.3,-469.7,2,5]] as const

type Batch=Parameters<NonNullable<Parameters<typeof drawStreets>[4][number]['extra']>>[0]
/** The convent's wall in short pieces, so its top follows the ground. */
function enclose(m:Batch,has:(w:Wall)=>boolean,down=0){
  for(const w of walls)if((convent(w)||lot(w))&&has(w)){
    const n=openedUgarteWest?Math.ceil(w.length/(/-marina$/.test(w.street)?3.6:12)):1,size=w.length/n
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=w.a.x+(w.b.x-w.a.x)*t,z=w.a.z+(w.b.z-w.a.z)*t,y=street(x,z)-down
      m.box(x-.4*w.nx,y+2.1,z-.4*w.nz,w.nx,w.nz,size+.04,4.5,.8,0xc9bfae,'ashlar')
      m.box(x-.4*w.nx,y+4.42,z-.4*w.nz,w.nx,w.nz,size+(n>1?.02:.1),.2,1,0xb9ae9b,'ashlar')
      m.box(x-.39*w.nx,y+down+.3,z-.39*w.nz,w.nx,w.nz,size+.05,.8,.86,0x998b7a,'plinth')
    }
  }
}
/** ENV_87. The last houses of a street look down on La Marina with a front of their own. */
function lookouts(which:string):End[]{
  return (['left','right'] as const).flatMap((side,i):End[]=>{
    const w=walls.filter(w=>w.street===which&&w.side===side&&w.length>1.5&&!gardenWall(w)).reduce((a,b)=>Math.min(b.a.x,b.b.x)<Math.min(a.a.x,a.b.x)?b:a),e=w.a.x<w.b.x?w.a:w.b,o=e===w.a?w.b:w.a
    const nx=(e.x-o.x)/w.length,nz=(e.z-o.z)/w.length
    return [[e.x-4.1*w.nx-.06*nx,e.z-4.1*w.nz-.06*nz,nx,nz,8,3+i*4+which.length%3]]
  })
}
/** ENV_87. On a slope the house goes on below its doorstep, so its low side does not hang over the hill. */
function footings(m:Batch,which:string){
  for(const {street:s,wall:{x,z,nx,nz,width},left,right} of houses)if(s===which){
    const deep=which==='bolognesi-3'&&x<-462?7:3.4,l=left?1.6:0,e=right?1.6:0,shift=(l-e)/2
    m.box(x-4*nx+nz*shift,street(x,z)-deep/2,z-4*nz-nx*shift,nx,nz,width-l-e-.04,deep,5.96,0xa39788,'ashlar')
  }
}
function blocks(m:Batch,list:readonly (readonly [number,number,number,number])[]){
  for(const [x,z,w,d] of list){const y=street(x,z);m.box(x,y+2.6,z,0,1,w,5.6,d,0xcdc3b2,'ashlar');m.box(x,y+5.45,z,0,1,w+.3,.18,d+.3,0xb3a793,'ashlar')}
}

/** A plain two-storey wing with an outer stair over a dark arch, as in the photographs of the forecourt (references/san-agustin/corner.jpg). */
function convento(m:Batch){
  const {x,near,far,top,stair,wall}=wing,y=courtLevel,mid=(near+far)/2,side=x-stair.width,steps=14
  m.box(x+.4,y+top/2-.3,mid,-1,0,far-near,top+.6,.8,0xd8d3c9,'ashlar')
  m.box(x+.4,y+top+.08,mid,-1,0,far-near+.1,.18,1,0xd6d2ca,'ashlar')
  m.box(x-.01,y+stair.rise+1.05,-49.2,-1,0,1,2.1,.08,0x7a3a28)
  m.box(x-.01,y+stair.rise+1.35,-53.4,-1,0,1,1.3,.06,0x2a2522)
  for(let i=0;i<steps;i++){
    const h=stair.rise*(i+1)/steps,run=(stair.landing-stair.from)/steps,z=stair.from+run*(i+.5)
    m.box(x-stair.width/2,y+h/2-.1,z,0,-1,stair.width,h+.2,run+.01,0xf4f1ea,'ashlar')
    // The parapet climbs with the steps.
    m.box(side+.09,y+h+.42,z,-1,0,run+.01,.86,.2,0xfffdf6,'ashlar')
    m.box(side+.09,y+h+.88,z,-1,0,run+.03,.09,.28,0xb9b2a6)
  }
  const flat=(stair.landing+far)/2,long=far-stair.landing
  m.box(x-stair.width/2,y+stair.rise/2-.1,flat,0,-1,stair.width,stair.rise+.2,long,0xf4f1ea,'ashlar')
  m.box(side+.09,y+stair.rise+.42,flat,-1,0,long,.86,.2,0xfffdf6,'ashlar')
  m.box(side+.09,y+stair.rise+.88,flat,-1,0,long+.03,.09,.28,0xb9b2a6)
  // The arch under the landing, as a dark opening.
  for(let i=0;i<7;i++){
    const a=i/7,b=(i+1)/7,w=2.5*Math.sqrt(1-((a+b)/2)**2)
    m.box(side-.012,y+1.25+(a+b)/2*1.25,flat,-1,0,w,1.25/7+.005,.05,0x171310)
  }
  m.box(side-.012,y+.6,flat,-1,0,2.5,1.3,.05,0x171310)
  m.box((wall.from+x)/2,y+wall.top/2-.2,wall.z,0,-1,x-wall.from,wall.top+.4,.5,0xe4e0d9,'ashlar')
  m.box((wall.from+x)/2,y+wall.top+.05,wall.z,0,-1,x-wall.from+.1,.14,.66,0xd2cdc4,'ashlar')
}

export function bolivarBuildings(source:MeshStandardMaterial){
  const paint={ugarte:brush(),moral:brush(),agustin:brush()}
  const drawn=drawStreets(source,'Calle Simón Bolívar',houses,walls,[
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
      {title:'Bolívar a Moral',has:(s:string)=>s==='bolivar-3',...(openedAgustin?{}:{ends})},
      {title:'Villalba a Moral',has:(s:string)=>s==='villalba-4',...(openedAgustin?{}:{ends:past})},
      {title:'Moral oeste',has:(s:string)=>s==='moral-casa'||s==='moral-villalba',...(openedMarina?{}:{ends:down})},
    ]:[]),
    ...(openedAgustin?[
      {title:'Bolívar a San Agustín',has:(s:string)=>s==='bolivar-4'},
      {title:'Villalba a San Agustín',has:(s:string)=>s==='villalba-5',...(openedCruzVerde?{}:{ends:past}),extra:(m:Batch)=>enclose(m,w=>lot(w)&&w.street==='villalba-5',1.6)},
      {title:'Calle San Agustín',has:(s:string)=>s==='agustin'},
      // These do not show from the square.
      {title:'San Agustín y Sucre',has:(s:string)=>s==='agustin-villalba'||s==='sucre',ends:[...(openedMarina?[]:toRiver),...(openedBolognesi?[]:ends)],extra:convento},
    ]:[]),
    ...(openedCruzVerde?[{title:'Cruz Verde',has:(s:string)=>s==='cruzverde',...(openedBolognesi?{}:{ends:past})}]:[]),
    ...(openedBolognesi?[
      {title:'Bolognesi a Sucre',has:(s:string)=>s==='bolognesi'},
      {title:'Sucre a Bolognesi',has:(s:string)=>s==='sucre-2',ends},
      {title:'Bolognesi a Cruz Verde',has:(s:string)=>s==='bolognesi-2'||s==='cruzverde-2',ends:[...past,...(openedMarina?[]:toBridge)]},
    ]:[]),
    ...(openedMarina?[
      {title:'Ugarte a La Marina',has:(s:string)=>s==='ugarte-marina',extra:(m:Batch)=>drawClimb(m,paint.ugarte,'ugarte')},
      {title:'Moral a La Marina',has:(s:string)=>s==='moral-marina',extra:(m:Batch)=>drawClimb(m,paint.moral,'moral')},
      {title:'San Agustín a La Marina',has:(s:string)=>s==='agustin-marina',extra:(m:Batch)=>drawClimb(m,paint.agustin,'agustin')},
      {title:'Bolognesi a su puente',has:(s:string)=>s==='bolognesi-3',ends:lookouts('bolognesi-3'),extra:(m:Batch)=>footings(m,'bolognesi-3')},
    ]:[]),
  ],(x,z)=>inside(x,z)?height(x,z):street(x,z),(z,x)=>street(x,z),plain)
  // ENV_88. Lamp posts of the climbs and the lamps under the canopy.
  // Named like the glass of the other streets, so the same drawing rule covers it.
  if(openedMarina)for(const [way,title] of [['ugarte','Ugarte'],['moral','Moral'],['agustin','San Agustín']] as const)drawn.group.add(paint[way].mesh(`${title} a La Marina glass`,true))
  return openedMarina?{...drawn,lights:[...drawn.lights,...climbLamps()]}:drawn
}
export const casaDelMoral=(source:MeshStandardMaterial)=>openedMoralWest?house(source,height):undefined
export const churchOfSanAgustin=(source:MeshStandardMaterial)=>openedAgustin?sanAgustin(source,{height:(x,z)=>inCourt(x,z)?courtLevel:height(x,z)}):undefined

/** One-metre squares cut along the kerbs and the fronts. The city's own cobbles reach X −150. */
export function bolivarPaving(){
  const s=surface(height),road=surface(street),lift=.006
  // Four corners in one square, the rest as a square with two corners in one place.
  const fan=(to:typeof s,ring:readonly (readonly [number,number])[],h=0)=>{
    for(let i=2;i<ring.length;i+=2)to.quad([ring[0]!,ring[i-1]!,ring[i+1]??ring[i]!,ring[i]!].map(p=>[p[0],p[1]]) as [number,number][],h)
  }
  // The paving of the bridge ends at its railing, and that of the streets where La Marina's own begins.
  const edge=(x:number,z:number)=>openedMarina&&x<-344?Math.max(behind(x,z)-(x<-476.3&&z>0?-.04:.35),z<0?widths.park-.04-near('east',x,z).d:-9):Math.max(behind(x,z)-.35,openedAgustin&&z>-100?x+66:x+77)
  /** ENV_88. The climbs have ground of their own from 8 m past Villalba on. */
  const taken=(x:number,z:number)=>{
    if(!openedMarina||x>-249||z>-37||z<-325)return -9
    const way=z<-280?'ugarte':z<-150&&z>-215?'moral':z>-98?'agustin':undefined
    if(!way)return -9
    const {d,s}=along(way,x,z)
    return own(x,z,s,d,way)
  }
  const limit=(x:number,z:number)=>Math.max(edge(x,z),taken(x,z))
  const done=new Set<number>(),tried=new Set<number>(),big=2
  /** Four squares in one where neither a kerb nor a front comes near. The ground is almost flat over 2 m. */
  const whole=(x:number,z:number)=>{
    const X=Math.floor(x/big)*big,Z=Math.floor(z/big)*big,k=X*4096+Z
    if(tried.has(k))return
    tried.add(k)
    const walk=fromRoad(X,Z)>0
    for(let i=0;i<=big;i++)for(let j=0;j<=big;j++){
      const d=fromRoad(X+i,Z+j)
      if(d>0!==walk||Math.abs(d)<.3||limit(X+i,Z+j)>=0)return
    }
    for(let i=0;i<big;i++)for(let j=0;j<big;j++)done.add((X+i)*4096+Z+j)
    const ring=[[X,Z],[X+big,Z],[X+big,Z+big],[X,Z+big]] as const
    if(walk)fan(s,ring,lift)
    // On a slope, large squares beside small ones leave hairlines. A slightly wider base just below closes them.
    if(openedMarina&&x< -250)fan(road,[[X-.12,Z-.12],[X+big+.12,Z-.12],[X+big+.12,Z+big+.12],[X-.12,Z+big+.12]],-.02)
    if(walk)return
    if(x< -149||openedAgustin&&z>-100)fan(road,ring)
  }
  for(const {a,b} of walls)for(let x=Math.floor(Math.min(a.x,b.x))-8;x<Math.max(a.x,b.x)+8;x++)for(let z=Math.floor(Math.min(a.z,b.z))-8;z<Math.max(a.z,b.z)+8;z++){
    const k=x*4096+z
    whole(x,z)
    if(done.has(k))continue
    done.add(k)
    if(limit(x+.5,z+.5)<1)cells(x,x+1,z,z+1,fromRoad,limit,(ring,part)=>{
      if(part===0||part===3){if(x< -149||openedAgustin&&z>-100)fan(road,ring,part?-.015:0)}
      if(part===1||part===2)fan(s,ring,lift)
    })
  }
  if(openedAgustin)s.quad([[-173.9,-61.8],[-150.5,-61.8],[-173.9,-47.2],[-150.5,-47.2]],courtLevel-height(-162,-62.3)+lift)
  for(const c of closures)if(c.axis==='x')road.quad([[c.at-36,c.lo],[c.at+.1,c.lo],[c.at-36,c.hi],[c.at+.1,c.hi]],-.02)
  else road.quad([[c.lo,c.at-.1],[c.hi,c.at-.1],[c.lo,c.at+36],[c.hi,c.at+36]],-.02)
  return {walks:s.geometry(),road:road.geometry(),climbs:openedMarina?climbWalks():undefined}
}
