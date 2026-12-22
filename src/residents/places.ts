import {benches} from '../gardenLayout'
import {createSeats,type Seat,type Seats} from '../generative/motion/seating/seat'

// GEN_51 • One record of who sits where. The crowd and any other resident
// reserve here, so a place never has two holders.

/** Metres between two sitters' middles. Closer places cannot both be held. */
export const APART=.6
/** Bench seat top above the paving and metres from the sitter to its edge (GEN_44). */
const TOP=.511,EDGE=.235
interface Spot {readonly x:number,readonly z:number,readonly yaw:number,readonly seat:number}
/** A crowd spot as a place. */
export const placeAt=(id:string,s:Spot):Seat=>({id,x:s.x,y:s.seat,z:s.z,yaw:s.yaw,front:EDGE})
/** Two places on every plaza bench, facing its open side. */
export const gardenPlaces:readonly Seat[]=Object.freeze(benches.flatMap(([x,z,yaw=0],bench)=>[-.45,.45].map((u,side)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return Object.freeze({id:`garden.${bench}.${side}`,x:x+c*u+s*.02,y:.055+TOP,z:z-s*u+c*.02,yaw:yaw+Math.PI,front:EDGE})
})))
/** Seats where a place is also refused while someone sits too close to it. */
export function createPlaces(list:readonly Seat[]):Seats {
  const seats=createSeats(list)
  const close=new Map(list.map(a=>[a.id,list.filter(b=>b!==a && Math.hypot(a.x-b.x,a.z-b.z)<APART && Math.abs(a.y-b.y)<1).map(b=>b.id)]))
  return {
    reserve:(id,who)=>close.get(id)?.some(other=>seats.holder(other)!==null)?null:seats.reserve(id,who),
    remove:seats.remove,holder:seats.holder,
    get released(){return seats.released},
  }
}
