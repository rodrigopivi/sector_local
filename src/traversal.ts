import plan from '../tasks/evidence/REF_01/plan.json'
import { bayLayout } from './bays'
import { exits } from './barriers'
import { benches, lamps, palms, planters, trees } from './gardenLayout'

export const spawn={x:0,z:35}
export const radius=.32
// Metres per second squared, tuned independently of the top speeds.
const walkAcceleration=14,sprintAcceleration=18,brake=32
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
type Point={x:number,z:number}
export type Block=Point & {top:number,c:number,s:number,w:number,d:number}
type Counts=Record<'Municipal'|'Flores'|'San Agustín',number>

// Use the same frontage transforms as plazaScene. Positive local Z faces the square.
function frontage(name:keyof typeof plan.fronts){
  const [[x,z],[u,v]]=plan.fronts[name] as [[number,number],[number,number]]
  const yaw=Math.atan2(z-v,u-x)+(name==='Flores'?Math.PI:0)
  const c=Math.cos(yaw),s=Math.sin(yaw),cx=(x+u)/2,cz=(z+v)/2
  return {yaw,length:Math.hypot(u-x,v-z),
    world:(a:number,b:number)=>({x:cx+c*a+s*b,z:cz-s*a+c*b}),
    local:(p:Point)=>({x:c*(p.x-cx)-s*(p.z-cz),z:s*(p.x-cx)+c*(p.z-cz)})}
}
export const cathedral=frontage('Cathedral')

function inside(p:Point,ring:number[][]){
  let hit=false
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1]! as [number,number]
    const [u,v]=ring[i]! as [number,number]
    if((z>p.z)!==(v>p.z) && p.x<x+(p.z-z)*(u-x)/(v-z))hit=!hit
  }
  return hit
}

export function collisionLayout(bays:Counts,floor:number){
  const blocks:Block[]=[]
  function block({x,z}:Point,width:number,depth:number,yaw=0,top=Infinity){
    blocks.push({x,z,top,c:Math.cos(yaw),s:Math.sin(yaw),w:width/2,d:depth/2})
  }
  const galleries=Object.keys(bays).map(key=>{
    const name=key as keyof Counts
    const edge=frontage(name)
    const {columns,pier}=bayLayout(edge.length,bays[name],floor)
    for(const x of columns)block(edge.world(x,0),pier*1.34,1.48,edge.yaw)
    // Shop doors stay closed. Keep the full covered walkway accessible.
    block(edge.world(0,-15),edge.length+.8,20.5,edge.yaw)
    return edge
  })
  const church=(x:number,z:number,w:number,d:number)=>block(cathedral.world(x,z),w,d,cathedral.yaw)
  for(const sign of [-1,1]){
    church(sign*45.7,-12,1.6,25)
    church(sign*45.6,1.6,4.2,4.2)
    church(sign*45.6,14.3,4.2,4.6)
    church(sign*19.1,15,31.4,.78)
    church(sign*43.45,15,4.5,.78)
    church(sign*19.2,0,33.8,2.9)
    church(sign*42.85,0,5.7,2.9)
    for(const door of [-38,0,38]){
      const r=door===0?2.41:2.02
      church(door+sign*(r-.04),-r/2,.7,r+.3)
    }
    for(let x=-44;x<=44;x+=8)church(x,-12+sign*5,2.06,2.06)
    // Treat each pew bank as a solid zone. The center aisle and crossing stay open.
    for(const side of [-1,1])church(side*14.8,-12+sign*2.8,25.9,3.08)
  }
  church(0,-23.5,92,1.85)
  church(-42.3,-12,6.4,10)
  church(38,-12,15.4,10.2)
  for(const [x,z,yaw] of benches)block({x,z},2.14,.88,yaw,1.18)
  for(const [x,z] of [...lamps,...palms,...trees])block({x,z},.98,.98)
  for(const [x,z] of planters)block({x,z},1.16,1.16,0,1.05)
  // The chains enclose the basin and flower beds.
  block({x:0,z:0},19.66,19.66,0,1.04)
  for(const {axis,at,lo,hi} of exits){
    const mid=(lo+hi)/2
    if(axis==='x')block({x:at,z:mid},.72,hi-lo)
    else block({x:mid,z:at},hi-lo,.72)
  }
  // Close the four building corners between the pairs of road barriers.
  for(const [x,z] of [[-57,-74],[66,-72],[-56,57],[66,58]] as const)
    block({x:x+Math.sign(x)*10,z:z+Math.sign(z)*10},20.4,20.4)

  return {blocks,galleries}
}

export function createTraversal(bays:Counts,floor:number,start:Point=spawn){
  const {blocks,galleries}=collisionLayout(bays,floor)
  const lawns=Object.values(plan.lawns)
  function height(p:Point){
    const {x,z}=cathedral.local(p)
    if(Math.abs(x)<=46.2 && z<15.4){
      if(z<=0)return .43
      if(Math.min(Math.abs(x),Math.abs(Math.abs(x)-38))<3.2){
        if(z<=1.355)return .428
        if(z<=1.835)return .313
        if(z<=2.315)return .198
      }
      return .11
    }
    for(const edge of galleries){
      const q=edge.local(p)
      if(Math.abs(q.x)<=edge.length/2+.4 && q.z>=-5.8 && q.z<1.82)return .101
    }
    if(inside(p,plan.forecourt[391465238]))return .12
    if(!inside(p,plan.plaza[23811932]))return -.01
    for(const ring of lawns)if(inside(p,ring))return .23
    return .055
  }

  // Upright capsule against vertical prisms. Horizontal contact is a
  // circle against the nearest point of each oriented footprint. Props
  // remain solid during a jump so the player cannot land inside furniture.
  const feet={...start,y:height(start)}
  let velocity=0,grounded=true
  // Planar velocity in world metres per second. Vertical motion remains
  // independent so an input reset cannot cancel gravity or a jump.
  let vx=0,vz=0
  function stop(){vx=vz=0}
  function slide(dx:number,dz:number){
    const oldX=feet.x,oldZ=feet.z
    feet.x+=dx;feet.z+=dz
    for(let pass=0;pass<5;pass++){
      let contact=false
      for(const b of blocks){
        const x=feet.x-b.x,z=feet.z-b.z
        const u=b.c*x-b.s*z,v=b.s*x+b.c*z
        if(Math.abs(u)>=b.w+radius || Math.abs(v)>=b.d+radius)continue
        const a=u-clamp(u,-b.w,b.w),h=v-clamp(v,-b.d,b.d)
        const distance=Math.hypot(a,h)
        if(distance>=radius-1e-8)continue
        if(!distance){feet.x=oldX;feet.z=oldZ;stop();return}
        const k=(radius-distance)/distance
        feet.x+=(b.c*a+b.s*h)*k
        feet.z+=(b.c*h-b.s*a)*k
        // Remove only the velocity into the wall. Retain motion along it
        // and never store a blocked sprint for the next change of heading.
        const nx=(b.c*a+b.s*h)/distance,nz=(b.c*h-b.s*a)/distance
        const inward=Math.min(0,nx*vx+nz*vz)
        vx-=nx*inward
        vz-=nz*inward
        // Numerical residue at a head-on corner must not build into drift.
        if(vx*vx+vz*vz<1e-16)stop()
        contact=true
      }
      if(!contact)return
    }
    feet.x=oldX;feet.z=oldZ;stop()
  }
  // Integrate a change in velocity, including any time left at cruise
  // speed. The whole vector shares one rate, including diagonal input.
  function ramp(h:number,tx:number,tz:number,rate:number){
    const dx=tx-vx,dz=tz-vz
    const duration=Math.hypot(dx,dz)/rate
    const accelerating=Math.min(duration,h)
    const nextX=duration<=h ? tx : vx+dx*h/duration
    const nextZ=duration<=h ? tz : vz+dz*h/duration
    const moveX=nextX*h+(vx-nextX)*accelerating*.5
    const moveZ=nextZ*h+(vz-nextZ)*accelerating*.5
    vx=nextX
    vz=nextZ
    if(moveX || moveZ)slide(moveX,moveZ)
  }
  function step(dt:number,x:number,z:number,sprint=false,jump=false){
    if(jump && grounded){velocity=4.6;grounded=false}
    // Integrate at most 6 cm per step, even on slow frames.
    const time=clamp(dt,0,.15),steps=Math.ceil(time*120)
    const speed=(sprint?6.4:1.9)/Math.max(1,Math.hypot(x,z))
    const tx=x*speed,tz=z*speed
    for(let i=0;i<steps;i++){
      const h=time/steps
      // Split the velocity segment at its slowest point. A full reversal
      // brakes to zero first. A glancing turn keeps tangential momentum.
      const dx=tx-vx,dz=tz-vz
      const lengthSq=dx*dx+dz*dz
      const fraction=lengthSq ? clamp(-(vx*dx+vz*dz)/lengthSq,0,1) : 0
      const braking=Math.min(h,fraction*Math.sqrt(lengthSq)/brake)
      if(braking>0)ramp(braking,vx+fraction*dx,vz+fraction*dz,brake)
      if(h>braking)ramp(h-braking,tx,tz,sprint?sprintAcceleration:walkAcceleration)
      const ground=height(feet)
      if(grounded && Math.abs(ground-feet.y)<=.25)feet.y=ground
      else{
        feet.y+=velocity*h-6*h*h
        velocity-=12*h
        grounded=feet.y<=ground
        if(grounded){feet.y=ground;velocity=0}
      }
    }
  }
  return {feet,step,stop,blocks,get airborne(){return !grounded}}
}
