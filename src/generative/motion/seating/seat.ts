import type {GroundSampler} from '../../../footPlant'

// GEN_44 seats. Pure data and arithmetic: no three.js, clock or random state.
// Everything a sitter needs comes from one seat transform: where to stand, how
// to get there, which way to face, where the pelvis goes. The seat is only
// ever held through one reservation, which releases once.

/** World metres. x and z are the point under the seated pelvis, y is the seat's top. yaw 0 faces −Z, like a resident. */
export interface Seat {
  readonly id:string,readonly x:number,readonly y:number,readonly z:number,readonly yaw:number
  /** Metres from that point to the seat's front edge. */
  readonly front:number
}
export interface Build {
  /** Leg length, hip to ankle, and overall height in metres. */
  readonly leg:number,readonly stature:number
}
export interface Spot {readonly x:number,readonly y:number,readonly z:number}
export interface Plan {
  readonly seat:Seat
  /** Where the root stands throughout, on valid ground in front of the seat. */
  readonly stand:Spot
  readonly yaw:number
  /** Point under the seated pelvis. A body too short for the seat perches nearer its edge. */
  readonly pelvis:{readonly x:number,readonly z:number}
  /** Clear ways in, best first. from is on open ground. */
  readonly ways:readonly {readonly from:Spot,readonly yaw:number}[]
}
export interface Surroundings {
  readonly ground:GroundSampler
  /** Metres from a point to the nearest obstacle or person, ignoring the named seat's own furniture. */
  readonly clear:(x:number,z:number,seat:string)=>number
}
export type Resolved={readonly plan:Plan,readonly reason:null}|{readonly plan:null,readonly reason:string}

/** Metres: gap behind the ankle, length of the way in, half a body's width, and the most the ground may step along it. */
export const SPACE={calf:.075,way:1,body:.24,step:.2}
/** Seat heights a body can use, as shares of its leg length. */
export const HEIGHT={low:.4,high:.82}
/** Seat heights, in leg lengths, over which a sitter moves from the seat's middle to its edge. Then metres kept behind the edge and how far ahead the feet stand, in leg lengths. */
const PERCH={from:.55,to:.66,edge:.07,reach:.46}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
/** Ways in, as radians to the side of the seat's facing. Straight at the seat comes last: it needs half a turn. */
const WAYS=[Math.PI/2.4,-Math.PI/2.4,Math.PI/4,-Math.PI/4,0]

export function resolveSeat(seat:Seat,build:Build,{ground,clear}:Surroundings):Resolved {
  const no=(reason:string):Resolved=>({plan:null,reason})
  if(![seat.x,seat.y,seat.z,seat.yaw,seat.front].every(Number.isFinite) || seat.front<0)return no('The seat transform is not usable')
  const ahead=(yaw:number,d:number,x=seat.x,z=seat.z)=>({x:x-Math.sin(yaw)*d,z:z-Math.cos(yaw)*d})
  // How far forward to sit and stand depend on the seat's height above the ground stood on, which on a slope depends on both.
  const close=seat.front+SPACE.calf*build.stature/1.75
  let perch=0,at=ahead(seat.yaw,close),y=ground(at)
  for(let i=0;i<3 && y!==undefined;i++){
    const share=clamp(((seat.y-y)/build.leg-PERCH.from)/(PERCH.to-PERCH.from),0,1)
    perch=Math.max(0,seat.front-PERCH.edge)*share
    at=ahead(seat.yaw,close+Math.max(0,perch+PERCH.reach*build.leg-close)*share)
    y=ground(at)
  }
  if(y===undefined)return no('There is no ground in front of the seat')
  const height=(seat.y-y)/build.leg
  if(height<HEIGHT.low || height>HEIGHT.high)return no(`The seat is too ${height<HEIGHT.low?'low':'high'} for this body`)
  if(clear(at.x,at.z,seat.id)<SPACE.body)return no('Something stands in front of the seat')
  const ways=WAYS.flatMap(side=>{
    let last=y
    for(let i=1;i<=5;i++){
      const p=ahead(seat.yaw+side,SPACE.way*i/5,at.x,at.z),g=ground(p)
      if(g===undefined || Math.abs(g-last)>SPACE.step || clear(p.x,p.z,seat.id)<SPACE.body)return []
      last=g
    }
    return [Object.freeze({from:Object.freeze({...ahead(seat.yaw+side,SPACE.way,at.x,at.z),y:last}),yaw:seat.yaw+side+Math.PI})]
  })
  if(!ways.length)return no('Every way to the seat is blocked')
  return {reason:null,plan:Object.freeze({seat,stand:Object.freeze({...at,y}),yaw:seat.yaw,pelvis:Object.freeze(ahead(seat.yaw,perch)),ways:Object.freeze(ways)})}
}

export interface Reservation {
  readonly seat:Seat,readonly who:string
  /** False once released, or once the seat has gone. */
  readonly valid:boolean
  /** Safe to call twice. */
  release():void
}
export interface Seats {
  /** Null when the seat is unknown, removed or held by anyone. */
  reserve(id:string,who:string):Reservation|null
  /** The seat has gone. Its holder's reservation stops being valid. */
  remove(id:string):void
  holder(id:string):string|null
  /** Releases so far, for checks. */
  readonly released:number
}
export function createSeats(list:readonly Seat[]):Seats {
  const seats=new Map(list.map(s=>[s.id,Object.freeze({...s})])),held=new Map<string,string>()
  if(seats.size!==list.length)throw Error('Seat IDs must be unique')
  let released=0
  return {
    reserve(id,who) {
      const seat=seats.get(id)
      if(!seat || held.has(id))return null
      held.set(id,who)
      let open=true
      return {seat,who,get valid(){return open && seats.has(id)},release(){
        if(!open)return
        open=false;released++
        held.delete(id)
      }}
    },
    remove(id){seats.delete(id)},
    holder:id=>held.get(id)??null,
    get released(){return released},
  }
}
