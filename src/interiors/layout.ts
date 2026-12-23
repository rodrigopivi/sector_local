// ENV_59. One plan per interior. Walls, collision, floors, door sweep and
// shelter all derive from it, so they cannot disagree. Pure data and
// arithmetic: no scene objects, and nothing imports it before ENV_60.
//
// Local metres: the origin is the middle of the street door on the facade
// line, U runs along the front, V points out to the street (rooms have
// negative V) and heights count from the street at the door. Seen from
// inside looking out, +U is on the right. A mirrored site flips U.
import {chair,lane} from '../passageLayout'
import type {Block} from '../traversal'

type XZ={x:number,z:number}
/** Same edge names as the passage plans: far is the low V side, near the high one. */
export interface Rect{left:number,right:number,far:number,near:number}
/** Leave out the ceiling where the room is open to the sky. */
export interface Room extends Rect{id:string,floor:number,ceiling?:number}
/**
 * A passage through a wall, from the street or a nearer room to a farther one.
 * Its floor joins both levels in a straight line. Two leaves, if any, hang on
 * the line V = at and swing 90 degrees away from the street.
 */
export interface Opening extends Rect{id:string,from:'street'|string,to:string,head:number,leaves?:{at:number,thick:number}}
/** Solid furniture. The top counts from the street, like every height. */
export interface Fixture extends Rect{id:string,top:number}
/** A place for one person, looking along [U, V]. */
export interface Spot{id:string,kind:'seat'|'service',u:number,v:number,look:readonly [number,number]}
export interface Plan{
  id:string,wall:number
  rooms:readonly Room[],openings:readonly Opening[],fixtures:readonly Fixture[],spots:readonly Spot[]
}
/** Yaw as in collision blocks: the front faces (sin yaw, cos yaw) in X and Z. */
export interface Site{x:number,y:number,z:number,yaw:number,mirror?:boolean}

/** Proposed design limits, not surveyed and not quoted from a building code. */
export const limits={
  /** Half the width of a route a wheelchair or pushchair can use. The player's radius is 0.32. */
  wide:.45,
  headroom:2.1,
  /** Steepest floor, and largest edge at a door. The bicycle counts 3 cm as a step. */
  slope:1/12,lip:.02,
  /** Clear depth outside a street door. Bicycles stop before it. The cafe has 1.04 m to the nearest table. */
  landing:1,
  /** From the middle of a clear aisle to a seat beside it or a place at a counter. */
  reach:.95,
} as const

const eps=1e-6
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
// Shared edges belong to both sides, so rounding leaves no seam between them.
const holds=(r:Rect,u:number,v:number)=>u>r.left-eps && u<r.right+eps && v>r.far-eps && v<r.near+eps
const overlap=(a:Rect,b:Rect)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>eps && Math.min(a.near,b.near)-Math.max(a.far,b.far)>eps
const gap=(r:Rect,u:number,v:number)=>Math.hypot(u-clamp(u,r.left,r.right),v-clamp(v,r.far,r.near))

/** What is left of a rectangle after cutting holes, in rows along U. */
export function carve(rect:Rect,holes:readonly Rect[]):Rect[]{
  const cuts=(lo:number,hi:number,edges:number[])=>[lo,...edges.filter(e=>e>lo+eps && e<hi-eps),hi]
    .sort((a,b)=>a-b).filter((e,i,all)=>!i || e-all[i-1]!>eps)
  const us=cuts(rect.left,rect.right,holes.flatMap(h=>[h.left,h.right]))
  const vs=cuts(rect.far,rect.near,holes.flatMap(h=>[h.far,h.near]))
  const out:Rect[]=[]
  for(let j=1;j<vs.length;j++){
    const far=vs[j-1]!,near=vs[j]!,row:Rect[]=[]
    for(let i=1;i<us.length;i++){
      const left=us[i-1]!,right=us[i]!
      if(holes.some(h=>holds(h,(left+right)/2,(far+near)/2)))continue
      const last=row.at(-1)
      if(last && left-last.right<eps)last.right=right
      else row.push({left,right,far,near})
    }
    // Join a piece to the row before when both have the same sides.
    for(const r of row){
      const above=out.find(o=>Math.abs(o.near-far)<eps && Math.abs(o.left-r.left)<eps && Math.abs(o.right-r.right)<eps)
      if(above)above.near=near
      else out.push(r)
    }
  }
  return out
}

/** Outline of the whole building part, walls included, up to the street face. */
export function outline({wall,rooms,openings}:Plan):Rect{
  const all=[...rooms,...openings]
  return {
    left:Math.min(...all.map(r=>r.left))-wall,right:Math.max(...all.map(r=>r.right))+wall,
    far:Math.min(...all.map(r=>r.far))-wall,
    near:Math.max(...rooms.map(r=>r.near+wall),...openings.map(o=>o.near)),
  }
}
const walls=(plan:Plan)=>carve(outline(plan),[...plan.rooms,...plan.openings])

// Pivots sit half a thickness in from the jambs. Closed leaves meet in the
// middle and open ones lie flat against the sides, with no pocket behind.
function hinges({left,right,leaves}:Opening){
  if(!leaves)return []
  const {at,thick}=leaves
  return [-1,1].map(side=>({side,u:side<0?left+thick/2:right-thick/2,v:at,length:(right-left-thick)/2,thick}))
}
type Hinge=ReturnType<typeof hinges>[number]
// Distance to the quarter circle one leaf sweeps, zero inside.
function sweepGap(h:Hinge,u:number,v:number){
  const a=(h.u-u)*h.side,b=h.v-v
  const d=a<0?Math.hypot(a,b-clamp(b,0,h.length)):b<0?Math.hypot(b,a-clamp(a,0,h.length)):Math.hypot(a,b)-h.length
  return Math.max(0,d-h.thick/2)
}
// The swing is an exact quarter, so clip the rectangle to it and take the nearest corner.
function sweeps(h:Hinge,r:Rect){
  const a=[(h.u-r.left)*h.side,(h.u-r.right)*h.side]
  const nearA=Math.max(0,Math.min(...a)),nearB=Math.max(0,h.v-r.near)
  return Math.max(...a)>eps && h.v-r.far>eps && Math.hypot(nearA,nearB)<h.length-eps
}

const heightAt=(o:Opening,plan:Plan,v:number)=>{
  const level=(id:string)=>plan.rooms.find(r=>r.id===id)?.floor??0
  return level(o.to)+(level(o.from)-level(o.to))*clamp((v-o.far)/(o.near-o.far),0,1)
}

/** Everything wrong with a plan in plain words. An empty list means it can be built. */
export function problems(plan:Plan):string[]{
  const out:string[]=[],{rooms,openings,fixtures,spots}=plan
  const ids=[...rooms,...openings,...fixtures,...spots].map(r=>r.id)
  for(const id of new Set(ids))if(ids.indexOf(id)!==ids.lastIndexOf(id))out.push(`${id}: id used twice`)
  for(const r of [...rooms,...openings,...fixtures])
    if(!(r.right-r.left>eps && r.near-r.far>eps))out.push(`${r.id}: no size`)
  if(!rooms.length)out.push('no rooms')
  if(!openings.some(o=>o.from==='street'))out.push('no exit to the street')
  if(out.length)return out

  rooms.forEach((a,i)=>{
    for(const b of rooms.slice(i+1))if(overlap(a,b))out.push(`${a.id} overlaps ${b.id}`)
    if(a.ceiling!==undefined && a.ceiling-a.floor<limits.headroom)out.push(`${a.id}: ceiling too low`)
  })
  const solids=walls(plan)
  openings.forEach((o,i)=>{
    const to=rooms.find(r=>r.id===o.to),from=rooms.find(r=>r.id===o.from)
    if(!to || !from && o.from!=='street'){out.push(`${o.id}: leads nowhere`);return}
    for(const [room,edge] of [[to,to.near-o.far],[from,from?o.near-from.far:0]] as const){
      if(!room)continue
      if(Math.abs(edge)>eps || o.left<room.left-eps || o.right>room.right+eps)out.push(`${o.id}: does not meet ${room.id}`)
      if(room.ceiling!==undefined && o.head>room.ceiling+eps)out.push(`${o.id}: higher than ${room.id}`)
    }
    for(const r of [...rooms,...openings.slice(i+1)])if(overlap(o,r))out.push(`${o.id} overlaps ${r.id}`)
    // The street face must be the outermost one or the door opens into a wall.
    if(!from && o.near<outline(plan).near-eps)out.push(`${o.id}: behind the street face`)
    if(o.head-Math.max(heightAt(o,plan,o.far),heightAt(o,plan,o.near))<limits.headroom)out.push(`${o.id}: head too low`)
    if(Math.abs(heightAt(o,plan,o.near)-heightAt(o,plan,o.far))/(o.near-o.far)>limits.slope+eps)out.push(`${o.id}: floor too steep`)
    const clear=o.right-o.left-2*(o.leaves?.thick??0)
    if(clear<2*limits.wide-eps)out.push(`${o.id}: too narrow`)
    if(o.leaves && (o.leaves.at+o.leaves.thick/2>o.near+eps || o.leaves.at-o.leaves.thick/2<o.far-eps))out.push(`${o.id}: leaves outside the wall`)
    for(const h of hinges(o))for(const [k,r] of [...solids,...fixtures].entries())
      if(sweeps(h,r))out.push(`${o.id}: leaf hits ${k<solids.length?'a wall':fixtures[k-solids.length]!.id}`)
  })
  fixtures.forEach((f,i)=>{
    if(!rooms.some(r=>f.left>=r.left-eps && f.right<=r.right+eps && f.far>=r.far-eps && f.near<=r.near+eps))out.push(`${f.id}: not inside one room`)
    for(const other of fixtures.slice(i+1))if(overlap(f,other))out.push(`${f.id} overlaps ${other.id}`)
  })
  for(const s of spots)if(!rooms.some(r=>holds(r,s.u,s.v)))out.push(`${s.id}: outside every room`)
  if(out.length)return out

  // From every street door, all rooms and places must be within walking reach,
  // on a route wide enough for a wheelchair or pushchair with the leaves open.
  const obstacles=[...solids,...fixtures,...openings.flatMap(o=>hinges(o).map(h=>(
    {left:h.u-h.thick/2,right:h.u+h.thick/2,far:h.v-h.length,near:h.v+h.thick/2})))]
  const cell=.05
  for(const door of openings.filter(o=>o.from==='street')){
    const b=outline(plan),nu=Math.ceil((b.right-b.left)/cell)
    const middle=(door.left+door.right)/2,first=Math.round((middle-b.left)/cell)
    const seen=new Set<number>(),queue:number[]=[]
    const at=(k:number):[number,number]=>[middle+(k%nu-first)*cell,b.near-Math.floor(k/nu)*cell]
    const visit=(k:number)=>{
      if(k<0 || seen.has(k))return
      const [u,v]=at(k)
      if(v<b.far || obstacles.some(r=>gap(r,u,v)<limits.wide-eps))return
      seen.add(k)
      queue.push(k)
    }
    visit(first)
    for(let k=queue.pop();k!==undefined;k=queue.pop()){
      if(k%nu)visit(k-1)
      if(k%nu<nu-1)visit(k+1)
      visit(k-nu)
      visit(k+nu)
    }
    const free=[...seen].map(at)
    for(const r of rooms)if(!free.some(p=>holds(r,...p)))out.push(`${r.id}: no way out through ${door.id}`)
    for(const s of spots)if(!free.some(([u,v])=>Math.hypot(u-s.u,v-s.v)<=limits.reach))out.push(`${s.id}: no way out through ${door.id}`)
  }
  return out
}

/** A plan set down in the world. Pass the returned blocks straight to the traversal. */
export function interior(plan:Plan,site:Site){
  const faults=problems(plan)
  if(faults.length)throw Error(`Interior ${plan.id}: ${faults.join(', ')}`)
  const m=site.mirror?-1:1,c=Math.cos(site.yaw),s=Math.sin(site.yaw)
  const world=(u:number,v:number):XZ=>({x:site.x+c*u*m+s*v,z:site.z-s*u*m+c*v})
  function local({x,z}:XZ){
    const dx=x-site.x,dz=z-site.z
    return {u:(c*dx-s*dz)*m,v:s*dx+c*dz}
  }
  const block=(r:Rect,top=Infinity):Block=>({
    ...world((r.left+r.right)/2,(r.far+r.near)/2),top:site.y+top,c,s,w:(r.right-r.left)/2,d:(r.near-r.far)/2})
  const bounds=outline(plan),open=plan.rooms.filter(r=>r.ceiling===undefined)
  const doors=new Map(plan.openings.map(o=>[o.id,{...o,hinges:hinges(o)}]))
  function door(id:string){
    const found=doors.get(id)
    if(!found)throw Error(`Interior ${plan.id}: no opening ${id}`)
    return found
  }
  const space=(p:XZ)=>{
    const {u,v}=local(p)
    const opening=plan.openings.find(o=>holds(o,u,v))
    return {v,opening,room:opening?undefined:plan.rooms.find(r=>holds(r,u,v))}
  }
  return {
    plan,site,world,local,block,
    /** Ground the building takes. Cut it out of any older wall block with carve. */
    outline:block(bounds),
    walls:walls(plan).map(r=>block(r)),
    fixtures:plan.fixtures.map(f=>({id:f.id,...block(f,f.top)})),
    /** What is left of an older wall around the building. A wall at another angle may only touch its outer walls. */
    cut(wall:Block):Block[]{
      const {u,v}=local(wall),{left,right,far,near}=bounds
      const cos=Math.abs(wall.c*c+wall.s*s),sin=Math.abs(wall.s*c-wall.c*s),square=sin<1e-9
      const du=wall.w*cos+wall.d*sin,dv=wall.w*sin+wall.d*cos,skin=square?0:plan.wall
      if(u+du<=left+skin || u-du>=right-skin || v+dv<=far+skin || v-dv>=near)return [wall]
      if(!square)throw Error(`Interior ${plan.id}: a wall crosses it at an angle`)
      return carve({left:u-wall.w,right:u+wall.w,far:v-wall.d,near:v+wall.d},[bounds]).map(r=>({...block(r),top:wall.top}))
    },
    /** Covered ground, wall tops included. Everything here stays dry. */
    roofs:carve(bounds,open).map(r=>block(r)),
    spots:plan.spots.map(({id,kind,u,v,look})=>{
      const o=world(0,0),p=world(...look)
      return {id,kind,...world(u,v),dx:p.x-o.x,dz:p.z-o.z}
    }),
    /** Collision of both leaves, from 0 shut to 1 open. */
    leaves(id:string,amount:number):Block[]{
      const o=door(id),turn=clamp(amount,0,1)*Math.PI/2
      return o.hinges.map(h=>{
        const du=-h.side*Math.cos(turn),dv=-Math.sin(turn)
        const yaw=site.yaw+Math.atan2(-dv,du*m)
        return {...world(h.u+du*h.length/2,h.v+dv*h.length/2),top:site.y+o.head,
          c:Math.cos(yaw),s:Math.sin(yaw),w:h.length/2,d:h.thick/2}
      })
    },
    /** Distance from a point to the area the leaves sweep. Hold the door while a person's radius is larger. */
    sweep(id:string,p:XZ){
      const {u,v}=local(p)
      return Math.min(Infinity,...door(id).hinges.map(h=>sweepGap(h,u,v)))
    },
    /** Free strip on the street side of a door. Bicycles are left outside it. */
    landing(id:string){
      const {left,right,near}=door(id)
      return block({left,right,far:near,near:near+limits.landing},0)
    },
    /** Floor height, or undefined outside the rooms and openings. */
    ground(p:XZ){
      const {v,opening,room}=space(p)
      const y=opening?heightAt(opening,plan,v):room?.floor
      return y===undefined?undefined:site.y+y
    },
    /** Lowest thing overhead, for the camera. Infinite under the sky, undefined outside. */
    overhead(p:XZ){
      const {opening,room}=space(p)
      if(!opening && !room)return undefined
      return site.y+(opening?.head??room?.ceiling??Infinity)
    },
    /**
     * Metres inside the open sky as in the rain's clearance: negative under
     * cover. Combine with Math.max, after taking off the eave.
     */
    sky(p:XZ){
      const {u,v}=local(p)
      return Math.max(-Infinity,...open.map(r=>Math.min(u-r.left,r.right-u,v-r.far,r.near-v)))
    },
  }
}
export type Interior=ReturnType<typeof interior>

/**
 * Compare a street door with the real street: the edge at the sill, the
 * steepest way across the landing, and obstacles standing in it.
 */
export function approach(place:Interior,id:string,ground:(p:XZ)=>number|undefined,blocks:readonly Block[]){
  const o=place.plan.openings.find(d=>d.id===id)
  if(o?.from!=='street')throw Error(`${id} is not a street door`)
  const cell=.1,nu=Math.ceil((o.right-o.left)/cell),nv=Math.ceil(limits.landing/cell)
  const du=(o.right-o.left)/nu,dv=limits.landing/nv
  let lip=0,slope=0,missing=false
  const height=(i:number,j:number)=>{
    const y=ground(place.world(o.left+i*du,o.near+j*dv))
    if(y===undefined)missing=true
    return y??NaN
  }
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const y=height(i,j)
    if(!j)lip=Math.max(lip,Math.abs(y-place.site.y))
    const a=i<nu?(height(i+1,j)-y)/du:0,b=j<nv?(height(i,j+1)-y)/dv:0
    slope=Math.max(slope,Math.hypot(a,b))
  }
  // Separating axes between the landing and each block.
  const l=place.landing(id)
  const blocked=blocks.some(b=>{
    const x=b.x-l.x,z=b.z-l.z
    const c=Math.abs(b.c*l.c+b.s*l.s),s=Math.abs(b.s*l.c-b.c*l.s)
    return Math.abs(l.c*x-l.s*z)<l.w+b.w*c+b.d*s-eps && Math.abs(l.s*x+l.c*z)<l.d+b.w*s+b.d*c-eps
      && Math.abs(b.c*x-b.s*z)<b.w+l.w*c+l.d*s-eps && Math.abs(b.s*x+b.c*z)<b.d+l.w*s+l.d*c-eps
  })
  const faults:string[]=[]
  if(missing)faults.push('no street floor')
  if(lip>limits.lip)faults.push('step at the door')
  if(slope>limits.slope+eps)faults.push('street too steep')
  if(blocked)faults.push('landing blocked')
  return {lip,slope,blocked,problems:faults}
}

// The pilot cafe on Pasaje de la Catedral, from the REF_10 sheet. The door
// position and head are read from the game's facade. The room, its heights
// and its furniture are proposed: the place is fictional.
const doorX=10.5,wide=1.84,projection=.23,reveal=1.4
const set={across:.82,long:1.9,top:1.1}
const sets=[[7.6,-128.2],[7.6,-130.3],[7.6,-132.4],[9.6,-130.3],[9.6,-132.4]] as const
const U=(x:number)=>x-doorX,V=(z:number)=>z-lane.shops
export const cafeSite:Site={x:doorX,y:lane.level,z:lane.shops,yaw:0}
export const cafe:Plan={
  id:'cafe',wall:.35,
  // The floor is flush with the passage, without the 8.5 cm sill now drawn
  // across the door. See tasks/evidence/ENV_59 for the reasons.
  rooms:[{id:'cafe-room',left:U(7.15),right:U(13.35),far:V(-134.35),near:-reveal,floor:0,ceiling:5-lane.level}],
  openings:[{id:'cafe-door',from:'street',to:'cafe-room',left:-wide/2,right:wide/2,far:-reveal,near:projection,
    head:4.8-lane.level,leaves:{at:-.3,thick:.05}}],
  fixtures:[
    {id:'cafe-counter',left:U(11.65),right:U(12.25),far:V(-134.35),near:V(-129),top:1.1},
    {id:'cafe-shelf',left:U(13.05),right:U(13.35),far:V(-133.3),near:V(-129),top:2.4},
    ...sets.map(([x,z],i)=>({id:`cafe-table-${i+1}`,left:U(x)-set.across/2,right:U(x)+set.across/2,
      far:V(z)-set.long/2,near:V(z)+set.long/2,top:set.top})),
  ],
  spots:[
    ...sets.flatMap(([x,z],i)=>[-1,1].map(side=>({id:`cafe-seat-${i*2+(side+3)/2}`,kind:'seat' as const,
      u:U(x),v:V(z)+side*chair.offset,look:[0,-side] as const}))),
    {id:'cafe-service',kind:'service',u:U(11.2),v:V(-129.7),look:[1,0]},
  ],
}
