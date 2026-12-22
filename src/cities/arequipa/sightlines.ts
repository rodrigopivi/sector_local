import type {Block} from '../../traversal'
import {PAVING} from '../../pigeons.ts'

export type Point={x:number,y:number,z:number}
export type Witness=Point & {id:string,yaw:number,height:number,role:'tourist'|'patrol',sheltered:boolean}
export const tuning={range:21,panicHeat:12,patrolHeat:24,vision:6,patrol:13,quiet:2.8,loud:20,density:2}

// Both ends are in the plaza frame. Intersect the sloped segment with
// oriented footprints at their actual height, including the low garden edges.
export function clear(a:Point,b:Point,blocks:readonly Block[],people:readonly Witness[],ground?:(p:Point)=>number|undefined){
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y
  for(const o of blocks){
    if(o.top<Math.min(a.y,b.y))continue
    const x=a.x-o.x,z=a.z-o.z
    if(Math.abs(x)>Math.abs(dx)+o.w+o.d||Math.abs(z)>Math.abs(dz)+o.w+o.d)continue
    const u=x*o.c-z*o.s,v=x*o.s+z*o.c
    const du=dx*o.c-dz*o.s,dv=dx*o.s+dz*o.c
    if((!du&&Math.abs(u)>o.w)||(!dv&&Math.abs(v)>o.d))continue
    const t0=Math.max(0,du?(-Math.sign(du)*o.w-u)/du:0,dv?(-Math.sign(dv)*o.d-v)/dv:0)
    const t1=Math.min(1,du?(Math.sign(du)*o.w-u)/du:1,dv?(Math.sign(dv)*o.d-v)/dv:1)
    if(t0<=t1&&a.y+dy*(dy<0?t1:t0)<=o.top)return false
  }
  const length2=dx*dx+dz*dz
  for(const p of people){
    const t=length2?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/length2)):0
    const y=a.y+dy*t
    if(y>=p.y-.08&&y<=p.y+p.height+.15&&Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)<.46)return false
  }
  if(ground){
    const steps=Math.ceil(Math.sqrt(length2)/.25)
    for(let i=1;i<steps;i++){
      const t=i/steps,y=a.y+dy*t
      if(y<.35&&(ground({x:a.x+dx*t,z:a.z+dz*t,y})??Infinity)>y+.001)return false
    }
  }
  return true
}

export function pavingHit(eye:Point,direction:Point){
  if(direction.y>=-.001)return null
  const t=(PAVING-eye.y)/direction.y
  return t>0&&t<tuning.range+5?{x:eye.x+t*direction.x,y:PAVING,z:eye.z+t*direction.z}:null
}

export function observe(people:Witness[],blocks:Block[],player:Point,hit:Point,quiet:boolean){
  return people.map(p=>{
    const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz)
    const patrol=p.role==='patrol'
    const sees=d<(patrol?tuning.patrol:tuning.vision)&&
      -(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))>d*(patrol?.72:.4)&&
      clear({...p,y:p.y+p.height-.1},player,blocks,[])
    const hears=Math.min(d,Math.hypot(hit.x-p.x,hit.z-p.z))<(quiet?tuning.quiet:tuning.loud)
    return {id:p.id,role:p.role,sheltered:p.sheltered,sees,hears}
  })
}
