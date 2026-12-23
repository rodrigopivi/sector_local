// ENV_80 • What stands along Calle Villalba: the double row of arches, the low
// white house on the corner and the lamps. Seen on street photographs that stay
// outside the repository. Sizes are estimates. Doors and windows are simplified.
import {Group} from 'three/webgpu'
import type {End} from '../jerusalen/street'
import {arches,road,southEdge,type Wall} from '../chili/layout'
import {brush,type Brush,type Point} from '../chili/park'
import {arcade} from './plan'

/** The two fronts of the white house at Puente Grau and Villalba, which has its own model. */
export const cornerHouse=(w:Wall)=>w.side==='south'&&w.a.x<-224&&w.b.x<-224&&w.a.x>-236||w.street==='villalba'&&w.side==='east'&&Math.min(w.a.z,w.b.z)<-549
/** Past the rail: more of Villalba, and a last front. */
export const villalbaEnds:readonly End[]=[[-247.7,-419.5,1,0,34,7],[-238.5,-414,-1,0,32,4],[-243,-397,0,-1,12,11]]

const stone=0xd2c9b8,edge=0xdcd4c4,timber=0x4a3527,green=0x23412f
const top=5.35,spring=2.95,thick=.7
/** One arch between two pillars, solid above, seen from both sides. */
function arch(m:Brush,ax:number,az:number,bx:number,bz:number,base:number){
  const l=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/l,tz=(bz-az)/l,r=(l-arches.size)/2,n=12
  const at=(u:number,y:number,v:number):Point=>[ax+tx*(l/2+u)-tz*v,base+y,az+tz*(l/2+u)+tx*v]
  const p=Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1-i/n);return [r*Math.cos(a),spring+r*Math.sin(a)] as const})
  for(const s of [-1,1]){
    const face=(q:Point[],shade?:number[])=>m.face(s>0?q:[...q].reverse(),stone,'wall',shade)
    for(let i=1;i<=n;i++){const [a,b]=[p[i-1]!,p[i]!];face([at(a[0],a[1],s*thick/2),at(b[0],b[1],s*thick/2),at(b[0],top,s*thick/2),at(a[0],top,s*thick/2)])}
    // The shoulders over the pillars.
    for(const e of [-1,1]){const u=[e*r,e*l/2].sort((a,b)=>a-b) as [number,number];face([at(u[0],spring,s*thick/2),at(u[1],spring,s*thick/2),at(u[1],top,s*thick/2),at(u[0],top,s*thick/2)])}
  }
  for(let i=1;i<=n;i++){const [a,b]=[p[i-1]!,p[i]!];m.face([at(a[0],a[1],-thick/2),at(b[0],b[1],-thick/2),at(b[0],b[1],thick/2),at(a[0],a[1],thick/2)],stone,'wall',[.82,.82,.82,.82])}
}
function portal(m:Brush){
  const base=road+.13,{n,tx,tz,size,rows,at}=arches
  for(const by of rows){
    for(let i=0;i<=n;i++){
      const [x,z]=at(i,by)
      m.block(x,base-.3,z,tx,tz,size+.14,.75,size+.14,stone)
      m.block(x,base+.45,z,tx,tz,size,spring-.45,size,stone)
      m.block(x,base+spring-.22,z,tx,tz,size+.2,.22,size+.2,edge)
    }
    for(let i=0;i<n;i++)arch(m,...at(i,by),...at(i+1,by),base)
    const [x,z]=at(n/2,by),length=arches.length+size
    m.block(x,base+top,z,-tz,tx,length,.2,thick+.26,edge)
    for(const e of [-.5,.5]){const [px,pz]=[x+tx*e*(length-.02),z+tz*e*(length-.02)];m.block(px-tx*e*.4,base+spring,pz-tz*e*.4,tx,tz,thick,top-spring,.4,stone)}
  }
  for(const i of [0,n])arch(m,...at(i,rows[1]!),...at(i,rows[0]!),base)
  for(let i=1;i<n;i++){const [x,z]=at(i,0);m.block(x,base+top-.42,z,tx,tz,arcade.apart,.22,.2,timber)}
}
/** Low white house, black below, with a plain cornice and iron bars. */
function whiteHouse(m:Brush){
  const y=road+.13,h=4.7,white=0xeeebe3,black=0x24231f
  const corner=[-235.1,southEdge(-235.1)] as const,sides=[
    {to:[-224.4,southEdge(-224.4)],holes:[[1.7,'window'],[3.9,'door'],[6.2,'window'],[8.7,'door']]},
    {to:[-237.4,-523.5],holes:[[2.6,'window'],[6.1,'window'],[9.4,'door'],[13.1,'window'],[16.6,'door'],[19.6,'window'],[23.2,'door']]}] as const
  for(const [k,{to,holes}] of sides.entries()){
    const l=Math.hypot(to[0]-corner[0],to[1]-corner[1]),tx=(to[0]-corner[0])/l,tz=(to[1]-corner[1])/l
    // Out to the street: north on Puente Grau, west on Villalba.
    const nx=k?-tz:tz,nz=k?tx:-tx
    const px=(s:number)=>corner[0]+tx*s,pz=(s:number)=>corner[1]+tz*s
    m.block(px(l/2)-nx*2.5,y-.3,pz(l/2)-nz*2.5,nx,nz,l,h+.3,5,white)
    m.block(px(l/2)-nx*2.46,y-.3,pz(l/2)-nz*2.46,nx,nz,l+.08,1.05,5.08,black)
    m.block(px(l/2)-nx*2.4,y+h-.3,pz(l/2)-nz*2.4,nx,nz,l+.2,.2,5.2,white)
    m.block(px(l/2)-nx*2.3,y+h-.1,pz(l/2)-nz*2.3,nx,nz,l+.4,.16,5.4,0xdedad0)
    for(const [s,kind] of holes){
      const x=px(s),z=pz(s),out=(d:number)=>[x+nx*d,z+nz*d] as const
      const box=(d:number,Y:number,w:number,tall:number,deep:number,tint:number,look:'wall'|'glass'|'lit'='wall')=>{const [a,b]=out(d);m.block(a,y+Y,b,nx,nz,w,tall,deep,tint,look)}
      if(kind==='door'){box(.02,0,1.35,2.75,.1,0x3a2b20);box(.05,0,.05,2.7,.1,0x241a13);box(.04,2.75,1.6,.12,.18,white);continue}
      box(.02,.78,1.3,2.05,.1,0x2a3238,s%2<1?'lit':'glass')
      box(.1,.66,1.6,.12,.34,0xdedad0)
      for(const v of [.95,1.8,2.65]){box(.26,v,1.42,.045,.045,0x1d1c1a)}
      for(const [i,u] of [-.6,-.4,-.2,0,.2,.4,.6].entries()){const [a,b]=out(.26);m.block(a+tx*u,y+.72,b+tz*u,nx,nz,.035,i%2?2.2:2.12,.035,0x1d1c1a)}
    }
  }
}
/** Green posts with three lanterns, in front of the arches. */
const posts=[1.5,4.5,7.5,10.5].map(i=>arches.at(i,arcade.apart/2+.95))
function lamp(m:Brush,x:number,z:number){
  const y=road+.13
  m.block(x,y,z,0,1,.46,.5,.46,green);m.block(x,y+.5,z,0,1,.2,3.1,.2,green,'wall',.12,.12);m.block(x,y+3.45,z,1,0,1.3,.07,.07,green)
  for(const [u,h] of [[-.6,3.2],[.6,3.2],[0,3.75]] as const){
    m.block(x,y+h,z+u,0,1,.24,.42,.24,0xffdda2,'lit',.36,.36);m.block(x,y+h+.42,z+u,0,1,.44,.2,.44,green,'wall',.06,.06);m.block(x,y+h-.1,z+u,0,1,.16,.1,.16,green)
  }
}
export function villalba(){
  const m=brush(),group=new Group()
  portal(m);whiteHouse(m)
  for(const [x,z] of posts)lamp(m,x,z)
  group.name='Portal de Villalba'
  group.add(m.mesh('Villalba · arcos y casa blanca',true))
  return {group,lights:posts.map(([x,z])=>({x,z}))}
}
