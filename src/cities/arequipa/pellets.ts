import type {Block} from '../../traversal'
import type {Bird} from '../../pigeons.ts'
import {PAVING} from '../../pigeons.ts'

export type Point={x:number,y:number,z:number}
export type Person=Point & {id:string,height:number,sheltered:boolean}
export type Impact={kind:'bird',at:Point,bird:number}|{kind:'person',at:Point,person:string}|{kind:'stone'|'gone',at:Point}

// SL_24. An air rifle pellet, fast enough to feel direct and slow enough that range matters.
// The host sets the scope to the range of what it points at (SL_26).
export const gun={speed:170,gravity:9.81,zero:50,range:140,reload:1.25,
  /** Reach of a hit around the middle of a bird, in metres. A pigeon is about 30 cm long. */
  bird:.28,
  /** A pellet that strikes nearer than this to somebody scares them. */
  near:2.6}

/** Direction of the barrel for a line of sight, so that both meet at the zero range. */
export function bore(aim:Point,zero=gun.zero):Point{
  const lift=gun.gravity*zero/(2*gun.speed**2)
  const y=aim.y+lift,l=Math.hypot(aim.x,y,aim.z)
  return {x:aim.x/l,y:y/l,z:aim.z/l}
}
/** Range at which a line of sight meets the paving, within what the scope can be set to. */
export const ranged=(eye:Point,aim:Point)=>aim.y<0?Math.max(15,Math.min(110,(eye.y-PAVING-.12)*Math.hypot(aim.x,aim.z)/-aim.y)):gun.zero
/** How far a pellet with the scope at 50 m strikes below the line of sight, in metres. */
export const drop=(range:number)=>gun.gravity*range*(range-gun.zero)/(2*gun.speed**2)

/** What stands in the plaza comes without a top, which is enough for somebody who walks. Give it the size that the eye sees:
 *  lamps and trunks, parked bicycles, and the pillars of the gallery that the player shoots from. */
export function solids(blocks:readonly Block[],pillar:(b:Block)=>boolean=()=>false):Block[]{
  return blocks.map(b=>{
    if(b.top!==Infinity)return b
    if(pillar(b))return {...b,w:.42,d:.42}
    if(b.w<=.5&&b.d<=.5)return {...b,w:Math.min(b.w,.2),d:Math.min(b.d,.2),top:4.4}
    return Math.min(b.w,b.d)<=.3&&Math.max(b.w,b.d)<.9?{...b,top:1.1}:b
  })
}
/** First part of the way from a to b at which it enters the block, or undefined. */
export function enters(a:Point,b:Point,o:Block){
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,x=a.x-o.x,z=a.z-o.z
  if(Math.abs(x)>Math.abs(dx)+o.w+o.d||Math.abs(z)>Math.abs(dz)+o.w+o.d)return
  let from=0,to=1
  for(const [p,d,half] of [[o.c*x-o.s*z,o.c*dx-o.s*dz,o.w],[o.s*x+o.c*z,o.s*dx+o.c*dz,o.d]] as const){
    if(!d){if(Math.abs(p)>half)return;continue}
    const u=(-half-p)/d,v=(half-p)/d
    from=Math.max(from,Math.min(u,v));to=Math.min(to,Math.max(u,v))
  }
  if(o.top!==Infinity){
    // Below the top: a.y+dy*t<=top.
    if(!dy){if(a.y>o.top)return}
    else if(dy<0)from=Math.max(from,(o.top-a.y)/dy)
    else to=Math.min(to,(o.top-a.y)/dy)
  }
  return from<=to?from:undefined
}
/** Nearest approach of the way from a to b to a point: part of the way and distance. */
function approach(a:Point,b:Point,p:Point){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=dx*dx+dy*dy+dz*dz
  const t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/l)):0
  return [t,Math.hypot(a.x+dx*t-p.x,a.y+dy*t-p.y,a.z+dz*t-p.z)] as const
}

/** One pellet at a time. `scene` is asked anew on every step, because birds and people move. */
export function pellet(start:Point,aim:Point,scene:()=>{birds:readonly Bird[],people:readonly Person[],blocks:readonly Block[]},zero=gun.zero){
  const at={...start},d=bore(aim,zero),v={x:d.x*gun.speed,y:d.y*gun.speed,z:d.z*gun.speed}
  let travelled=0,done:Impact|undefined
  function step(dt:number){
    if(done)return done
    // Six metres at most, less than the gap between two flocks.
    const parts=Math.max(1,Math.ceil(dt*gun.speed/6)),h=dt/parts,{birds,people,blocks}=scene()
    for(let i=0;i<parts;i++){
      const a={...at}
      at.x+=v.x*h;at.y+=v.y*h-gun.gravity*h*h/2;at.z+=v.z*h
      v.y-=gun.gravity*h
      let first=2,what:Impact|undefined
      const meet=(t:number,make:(at:Point)=>Impact)=>{
        if(t>=first)return
        first=t
        what=make({x:a.x+(at.x-a.x)*t,y:a.y+(at.y-a.y)*t,z:a.z+(at.z-a.z)*t})
      }
      if(at.y<=PAVING)meet((a.y-PAVING)/(a.y-at.y),p=>({kind:'stone',at:p}))
      for(const b of blocks){
        const t=enters(a,at,b)
        if(t!==undefined)meet(t,p=>({kind:'stone',at:p}))
      }
      for(const p of people)for(const up of [.12,.3,.55,.8,.93]){
        const [t,gap]=approach(a,at,{x:p.x,y:p.y+p.height*up,z:p.z})
        if(gap<.24)meet(t,q=>({kind:'person',at:q,person:p.id}))
      }
      birds.forEach((b,bird)=>{
        if(b.state==='down'||b.state==='gone')return
        const [t,gap]=approach(a,at,{x:b.x,y:b.y+.14,z:b.z})
        if(gap<gun.bird)meet(t,q=>({kind:'bird',at:q,bird}))
      })
      if(what){Object.assign(at,what.at);return done=what}
      travelled+=gun.speed*h
      if(travelled>gun.range)return done={kind:'gone',at:{...at}}
    }
    return
  }
  return {at,step}
}

/** Everybody outdoors who notices a pellet that strikes here. */
export const startled=(people:readonly Person[],hit:Impact)=>hit.kind==='gone'?[]:people.filter(p=>
  hit.kind==='person'&&hit.person===p.id||!p.sheltered&&Math.hypot(p.x-hit.at.x,p.z-hit.at.z)<gun.near&&Math.abs(p.y+1-hit.at.y)<3).map(p=>p.id)
