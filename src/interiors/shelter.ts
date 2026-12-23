// ENV_61. What a roof and a door do to light and sound in a place that can be
// entered.
//
// The lamps are not Three lights. One more point light would be compiled into
// every material of the city. Their light is a formula of position instead,
// added only to what can stand in it: the room, the paving and the facade at
// its door, and people. It eases across the thickness of the street wall, so
// a person is lit gradually from the front while walking in.
//
// ENV_62. Several places share the one formula. Its measures are uniforms, in
// the local metres of layout.ts, and enter() sets them to the nearest place.
// So another room adds nothing to any shader.
// Lamp places, colours and levels are invented.
import {MeshStandardMaterial,Vector3,Vector4,type Object3D} from 'three/webgpu'
import {cameraPosition,diffuseColor,float,materialEmissive,mix,normalWorld,positionWorld,uniform,vec2,vec3} from 'three/tsl'
import {fixtures} from '../fixtureLight'
import {cafe,cafeSite,type Plan,type Site} from './layout'

type Value=ReturnType<typeof float>
type XZ={x:number,z:number}
/** A row of hanging lamps in local metres: the first bulb, how many and the step away from the street. */
export interface LampRow{u:number,y:number,v:number,step:number,count:number}
export interface Glow{
  site:Site
  /** The room, the highest point its lamps light, and the door's half width and leaves. */
  left:number,right:number,far:number,near:number,top:number,half:number,at:number
  /** Always three rows, so that every place runs the same steps. */
  rows:readonly [LampRow,LampRow,LampRow]
  /** Strength of the lamps. One is the cafe. */
  lamps:number
  /** Height over which the open door shows in wet paving. */
  image:number
  /** Sky light through a shop window, and where its middle is. Zero without one. */
  day:number,window:number
  /** Half the width of that window, and its sill height. */
  pane:number,sill:number
  /** How far the door is open. Set it with openTo. */
  open:number
}
/** Measures of a one-room place, read from its plan. */
export function glowOf(plan:Plan,site:Site,own:Pick<Glow,'top'|'rows'|'lamps'|'image'|'day'|'window'|'pane'|'sill'>):Glow{
  const {left,right,far,near}=plan.rooms[0]!,door=plan.openings[0]!
  return {site,left,right,far,near,half:(door.right-door.left)/2,at:door.leaves!.at,open:0,...own}
}

const {x:X,y:Y,z:Z}=cafeSite,room=cafe.rooms[0]!
/** The cafe in world metres. */
export const bounds={x0:X+room.left,x1:X+room.right,z0:Z+room.far,z1:Z+room.near,floor:Y}
/** A shallow vault over the length of the cafe, as in old sillar houses. */
export const vault={crown:5,spring:3.8}
const middle=(bounds.x0+bounds.x1)/2,span=(bounds.x1-bounds.x0)/2,rise=vault.crown-vault.spring
const arc=(span*span+rise*rise)/2/rise
export const vaultAt=(x:number)=>vault.crown-arc+Math.sqrt(Math.max(0,arc*arc-Math.min(span,Math.abs(x-middle))**2))

/** Rows of hanging lamps in the cafe: the first bulb, how many and the step along Z. */
export const lampRows=[
  {x:7.57,y:2.52,z:-127.72,step:2.65,count:3},
  {x:9.34,y:2.52,z:-129.1,step:3.1,count:2},
  {x:11.95,y:2.62,z:-129.7,step:1.75,count:3},
] as const
export const lamps=lampRows.flatMap(r=>Array.from({length:r.count},(_,i)=>({x:r.x,y:r.y,z:r.z-i*r.step})))
export const cafeGlow=glowOf(cafe,cafeSite,{top:vault.crown,lamps:1,image:4.6,day:0,window:0,pane:0,sill:0,
  rows:lampRows.map(({x,y,z,step,count})=>({u:x-X,y,v:z-Z,step,count})) as unknown as Glow['rows']})

/** 0 shut to 1 open. The nearest door sets it, and the light outside follows. */
export const doorway=uniform(0)
const place=uniform(new Vector4()),turn=uniform(new Vector4()),area=uniform(new Vector4()),measure=uniform(new Vector4()),gate=uniform(new Vector4())
const rowAt=[0,1,2].map(()=>uniform(new Vector4())),rowLast=uniform(new Vector3())
const floorY=place.w
let here=cafeGlow
export const activeGlow=()=>here
/** Make this the place whose light is drawn. */
export function enter(next:Glow){
  here=next
  const {site,rows}=next
  place.value.set(site.x,site.z,0,site.y)
  turn.value.set(Math.cos(site.yaw),Math.sin(site.yaw),next.image,next.window)
  area.value.set(next.left,next.right,next.far,next.near)
  measure.value.set(next.top,next.lamps,next.day,0)
  gate.value.set(next.half,next.at,next.pane,next.sill)
  rows.forEach((r,i)=>rowAt[i]!.value.set(r.u,r.y,r.v,r.step))
  rowLast.value.set(rows[0].count-1,rows[1].count-1,rows[2].count-1)
  doorway.value=next.open
}
export function openTo(next:Glow,amount:number){
  next.open=amount
  if(here===next)doorway.value=amount
}
enter(cafeGlow)

const warm=vec3(1,.69,.41)
// By day the lamps only help. At night they are the light of the room.
const level=fixtures.mul(3.4).add(1.9)
// Position and normal seen from the door: u along the front, out to the street.
const away=positionWorld.xz.sub(place.xy),u=away.x.mul(turn.x).sub(away.y.mul(turn.y)),out=away.x.mul(turn.y).add(away.y.mul(turn.x)),h=positionWorld.y
const nu=normalWorld.x.mul(turn.x).sub(normalWorld.z.mul(turn.y)),nv=normalWorld.x.mul(turn.y).add(normalWorld.z.mul(turn.x)),ny=normalWorld.y

// Only the nearest lamp of a row counts, so eight lamps cost three.
function lampField(){
  const n=vec3(nu,ny,nv),last=[rowLast.x,rowLast.y,rowLast.z]
  return rowAt.map((r,i)=>{
    const k=r.z.sub(out).div(r.w).round().clamp(0,last[i]!)
    const to=vec3(r.x.sub(u),r.y.sub(h),r.z.sub(k.mul(r.w)).sub(out))
    const d2=to.dot(to),up=to.normalize()
    // The shade is open below. Little light gets out at the top.
    return up.y.smoothstep(-.25,.5).mul(.84).add(.16).mul(n.dot(up).mul(.8).add(.2).max(0)).mul(d2.add(.75).reciprocal())
  }).reduce((a,b)=>a.add(b)).add(ny.mul(-.012).add(.042)).mul(measure.y)
}
/** Lamplight on a surface of the room itself. */
export const lamplight=(shade:Value|number=1)=>diffuseColor.rgb.mul(warm).mul(lampField()).mul(level).mul(shade)

// In method form the edge comes second: v.step(a) is one from a upwards.
type Edge=Value|number
const within=(v:Value,a:Edge,b:Edge)=>v.step(a).mul(v.step(b).oneMinus())
const {x:left,y:right,z:far,w:near}=area
// Zero at the street face, one inside the room, and nothing beside or behind it.
const inside=out.smoothstep(near.add(.1),-.05).oneMinus()
  .mul(within(u,left.sub(.1),right.add(.1))).mul(within(out,far.sub(.1),.1)).mul(within(h,floorY.sub(.2),measure.x.add(.1)))

/** Sky light left in the room: a little everywhere, more towards an open door and a shop window. */
export const daylight=(()=>{
  const deep=out.sub(near),d=vec2(u,deep),w=vec2(u.sub(turn.w),deep)
  return d.dot(d).mul(.16).add(1).reciprocal().mul(.42).mul(doorway).add(.27)
    .add(w.dot(w).mul(.1).add(1).reciprocal().mul(measure.z))
})()

// The lit doorway as seen from the street: a beam that widens and fades.
const beam=(()=>{
  const width=doorway.mul(gate.x),soft=out.max(0).mul(.42).add(.1)
  const edge=u.abs().sub(width.add(out.max(0).mul(.2)))
  return edge.smoothstep(soft.negate(),soft).oneMinus().mul(doorway)
    .mul(out.mul(out).mul(.3).add(1).reciprocal()).mul(out.smoothstep(6,10).oneMinus())
})()
const glow=warm.mul(fixtures.mul(1.7).add(.03))
/** Light from the open door on paving, dry or wet. */
export const spill=()=>diffuseColor.rgb.mul(glow).mul(beam).mul(out.step(0))
/** Light from the room on the facade: only the sides of the deep doorway and the leaves in it. */
export function reveal(){
  const deep=out.smoothstep(near,.25).oneMinus()
  const at=out.step(gate.y).oneMinus()
  return diffuseColor.rgb.mul(warm).mul(level).mul(.36).mul(deep)
    .mul(nv.mul(-.5).add(.5)).mul(mix(doorway,1,at))
    .mul(within(u,gate.x.negate().sub(.05),gate.x.add(.05))).mul(within(out,near.sub(.02),-.01)).mul(within(h,floorY.sub(.1),measure.x.sub(.1)))
}
/** Lamplight on what lies in the shop window, so that it belongs to the room behind it. */
export function display(){
  return diffuseColor.rgb.mul(warm).mul(fixtures.mul(.62).add(.05)).mul(within(u.sub(turn.w).abs(),-1,gate.z)).mul(within(out,-.48,-.07))
    .mul(within(h,floorY.add(gate.w),floorY.add(2.6)))
}
/** Mirror image of the open doorway in wet paving, for devices without the reflection pass. */
export function doorImage(){
  const ray=positionWorld.sub(cameraPosition),along=ray.x.mul(turn.x).sub(ray.z.mul(turn.y)),back=ray.x.mul(turn.y).add(ray.z.mul(turn.x))
  const t=out.negate().div(back.min(-.01))
  const x=u.add(along.mul(t)).abs(),y=ray.y.negate().mul(t)
  const w=doorway.mul(gate.x)
  return glow.mul(x.smoothstep(w.sub(.45),w.add(.3)).oneMinus()).mul(y.smoothstep(turn.z.sub(2.8),turn.z).oneMinus())
    .mul(back.step(-.01).oneMinus()).mul(out.step(0)).mul(doorway).mul(.5)
}

// In the open doorway the beam from behind hands over to the lamps.
const personLight=materialEmissive.add(lamplight(inside))
  .add(diffuseColor.rgb.mul(glow).mul(beam).mul(within(out,near.sub(.2),11)).mul(inside.oneMinus()).mul(nv.mul(-.38).add(.24).max(0)))
const personShade=mix(1,daylight,inside)
/**
 * Let everyone who enters the scene take the light of the room. Their
 * materials are plain, so the two nodes must be there before the first draw.
 * One pair of nodes for all keeps the shaders of the crowd shared.
 */
export function lightPeople(scene:Object3D){
  const seen=new WeakSet<Object3D>()
  function adopt(root:Object3D){
    let person=false
    root.traverse(o=>{person||='isSkinnedMesh' in o || o.name==='resident'})
    if(person)root.traverse(o=>{
      const own=(o as {material?:unknown}).material
      for(const m of Array.isArray(own)?own:[own]){
        if(!(m instanceof MeshStandardMaterial) || 'isNodeMaterial' in m)continue
        const nodes=m as MeshStandardMaterial & {emissiveNode?:unknown,aoNode?:unknown}
        if(nodes.emissiveNode)continue
        nodes.emissiveNode=personLight
        nodes.aoNode=personShade
        m.needsUpdate=true
      }
    })
    watch(root)
  }
  // Residents arrive one by one in a group that is already in the scene.
  function watch(o:Object3D){
    if(seen.has(o) || 'isMesh' in o)return
    seen.add(o)
    o.addEventListener('childadded',e=>adopt((e as unknown as {child:Object3D}).child))
  }
  for(const child of [...scene.children])if(child.type==='Group')adopt(child)
  watch(scene)
}

/** How closed in a listener is: 0 in the street to 1 in the room. */
export function indoors(q:XZ,{site,left,right,far,near}:Glow=cafeGlow){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw),dx=q.x-site.x,dz=q.z-site.z,u=c*dx-s*dz,v=s*dx+c*dz
  if(u<left-.4 || u>right+.4 || v<far-.4)return 0
  const t=Math.min(1,Math.max(0,(.4-v)/(.4-near+.3)))
  return t*t*(3-2*t)
}
