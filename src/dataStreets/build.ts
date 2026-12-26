// GEN_59 • What stands along the streets of content/streets. world-builder decides lot, type, colour, height and door of
// each house. The game's own drawing decides its windows, so single openings of the data do not show.
import {hash32} from 'gen-core'
import type {CutLot,PlacedHouse,World,XYZ} from 'world-builder'
import type {MeshStandardMaterial} from 'three/webgpu'
import {drawStreets,groundGeometry,type End,type House} from '../jerusalen/street'
import {layoutOf,styles,type Style} from '../northPilot/houses'
import {cells,fan} from '../paving/cells'
import {quads} from '../paving/quads'
import {behind,closures,ends,fromRoad,height,inside,level,streets,walls,districts} from './layout'

const flat=(a:XYZ,b:XYZ)=>Math.hypot(a[0]-b[0],a[2]-b[2])
/** A house of world-builder in the words of the game's drawing, along a front seen from the street from left to right. */
function dressed(h:PlacedHouse,street:string,a:XYZ,b:XYZ,left:boolean,right:boolean,flank=''):House{
  const {design}=h,style=design.style as Style
  if(!styles.includes(style))throw Error(`${h.id}: the game cannot draw ${style}`)
  const width=flat(a,b),dx=(b[0]-a[0])/width,dz=(b[2]-a[2])/width,wall={x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,nx:-dz,nz:dx,width}
  const {bays,at}=layoutOf(style,width),[w,,bay]=design.entry.split('/').map(Number) as [number,number,number],own=design.walls[w]!
  // The door keeps its place as closely as the bays of the drawing allow.
  const wanted=flank?width/2:design.walls.slice(0,w).reduce((s,q)=>s+q.width,0)+(bay+.5)*own.width/own.bays
  const entry=Array.from({length:bays},(_,i)=>i).reduce((best,i)=>Math.abs(at(i)-wanted)<Math.abs(at(best)-wanted)?i:best,0),id=h.id+flank
  return {id,street,wall,left,right,style,family:'house',seed:hash32(id)%10000,wash:Number.parseInt(design.wall.slice(1),16),height:design.height,
    door:at(entry)-width/2,plan:{id,floors:design.floors as 1|2,bays,entry,gallery:style==='iron'||style==='timber',lampInset:.8,shop:{door:2.2,pier:.6}}}
}
/** Every house, and the second front of each corner house along the other street. */
export function housesOf({plan,lots,houses}:World):House[]{
  const placed=new Map(houses.map(h=>[h.id,h])),corners=plan.crossings.flatMap(c=>c.corners)
  return plan.edges.flatMap(edge=>{
    // From the left as seen from the street, like the walls of a lot.
    const row=lots.filter(l=>l.side===edge.id).sort((a,b)=>a.from-b.from)
    const face=(l:CutLot)=>{const w=placed.get(l.id)!.walls;return [w[0]!.left,w.at(-1)!.right] as const}
    const out:House[]=[]
    /** The corner lot of the other street reaches along this one. Its front here ends where the first house begins. */
    const flank=(first:boolean)=>{
      const tip=edge.points.at((edge.side==='left')===first?0:-1)!,back=edge.points.at((edge.side==='left')===first?-1:0)!
      // Without a house of its own the whole piece belongs to the corner house.
      const near=!row.length?back:first?face(row[0]!)[0]:face(row.at(-1)!)[1],c=corners.filter(c=>[c.leaves,c.arrives].some(e=>e.edge===edge.id)).sort((p,q)=>flat(p.at,tip)-flat(q.at,tip))[0]
      if(!c||flat(c.at,tip)>12||flat(c.at,near)<1||flat(c.at,near)>16)return undefined
      const other=c.leaves.edge===edge.id?c.arrives.edge:c.leaves.edge,owner=lots.find(l=>l.side===other&&l.front.some(p=>flat(p,c.at)<.05)),h=owner&&placed.get(owner.id)
      return h&&dressed(h,edge.street,first?c.at:near,first?near:c.at,first,!first,'/flank')
    }
    const before=flank(true),after=flank(false)
    if(before)out.push(before)
    row.forEach((l,i)=>out.push(dressed(placed.get(l.id)!,edge.street,...face(l),i===0&&!before,i===row.length-1&&!after)))
    if(after)out.push(after)
    return out
  })
}
export const houses=districts.flatMap(d=>housesOf(d.world))
/** Behind a rail the street goes on between plain fronts. */
const views=(street:string)=>closures.filter(c=>c.id===street+'-start'||c.id===street+'-end').flatMap((c,k):End[]=>{
  const e=ends.find(e=>`${e.street}-${e.end?'end':'start'}`===c.id)!,{x,z}=e.to,on=(far:number,side:number)=>[e.x+x*far+z*side,e.z+z*far-x*side] as const
  const l=e.end?e.left:e.right,r=e.end?e.right:e.left,n=hash32(c.id)
  return [[...on(17,l),-z,x,34,3+n%5],[...on(17,-r),z,-x,34,8+(n+k)%5],[...on(35,(l-r)/2),-x,-z,l+r+5,11+n%3]]
})
export function dataBuildings(source:MeshStandardMaterial){
  return drawStreets<string>(source,'Calles de datos',houses,[],streets.map(s=>({title:'Datos '+s.id,has:(id:string)=>id===s.id,ends:views(s.id)})),(x,z)=>inside(x,z)?height(x,z):level(x,z),(z,x)=>level(x,z))
}
/** Paving in squares cut along the kerbs and the fronts, like that of the older streets. */
export function dataPaving(){
  const walks=quads(height),road=quads(level),lift=.006,joints=ends.filter(e=>e.joins)
  // The older paving goes a little past its end.
  const begins=(x:number,z:number)=>Math.max(-9,...joints.map(e=>{const dx=x-e.x,dz=z-e.z,past=-(dx*e.to.x+dz*e.to.z);return Math.abs(dx*e.to.z-dz*e.to.x)<14&&Math.abs(past)<4?e.paved-past:-9}))
  const limit=(x:number,z:number)=>Math.max(behind(x,z)-.35,begins(x,z)),done=new Set<number>()
  for(const {a,b} of walls)for(let x=Math.floor(Math.min(a.x,b.x))-8;x<Math.max(a.x,b.x)+8;x++)for(let z=Math.floor(Math.min(a.z,b.z))-8;z<Math.max(a.z,b.z)+8;z++){
    const k=x*4096+z
    if(done.has(k))continue
    done.add(k)
    if(limit(x+.5,z+.5)<1)cells(x,x+1,z,z+1,fromRoad,limit,(ring,part)=>part===0||part===3?fan(road,ring,part?-.015:0):fan(walks,ring,lift))
  }
  for(const e of ends)if(!e.joins){
    const p=(far:number,side:number):[number,number]=>[e.x+e.to.x*far+e.to.z*side,e.z+e.to.z*far-e.to.x*side],l=e.end?e.left:e.right,r=e.end?e.right:e.left
    road.quad([p(-.1,l),p(36,l),p(-.1,-r),p(36,-r)],-.02)
  }
  return {walks:groundGeometry(walks),road:groundGeometry(road)}
}
