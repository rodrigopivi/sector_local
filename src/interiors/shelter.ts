// ENV_61. What a roof and a door do to light and sound in the pilot cafe.
//
// The lamps are not Three lights. One more point light would be compiled into
// every material of the city. Their light is a formula of position instead,
// added only to what can stand in it: the room, the paving and the facade at
// its door, and people. It eases across the thickness of the street wall, so
// a person is lit gradually from the front while walking in.
// Lamp places, colours and levels are invented.
import {MeshStandardMaterial,type Object3D} from 'three/webgpu'
import {cameraPosition,diffuseColor,float,materialEmissive,mix,normalWorld,positionWorld,uniform,vec2,vec3} from 'three/tsl'
import {fixtures} from '../fixtureLight'
import {cafe,cafeSite} from './layout'

type Value=ReturnType<typeof float>
const {x:X,y:Y,z:Z}=cafeSite,room=cafe.rooms[0]!,door=cafe.openings[0]!
/** The room in world metres. */
export const bounds={x0:X+room.left,x1:X+room.right,z0:Z+room.far,z1:Z+room.near,floor:Y}

/** A shallow vault over the length of the room, as in old sillar houses. */
export const vault={crown:5,spring:3.8}
const middle=(bounds.x0+bounds.x1)/2,half=(bounds.x1-bounds.x0)/2,rise=vault.crown-vault.spring
const arc=(half*half+rise*rise)/2/rise
export const vaultAt=(x:number)=>vault.crown-arc+Math.sqrt(Math.max(0,arc*arc-Math.min(half,Math.abs(x-middle))**2))

/** Rows of hanging lamps: the first bulb, how many and the step along Z. */
export const lampRows=[
  {x:7.57,y:2.52,z:-127.72,step:2.65,count:3},
  {x:9.34,y:2.52,z:-129.1,step:3.1,count:2},
  {x:11.95,y:2.62,z:-129.7,step:1.75,count:3},
] as const
export const lamps=lampRows.flatMap(r=>Array.from({length:r.count},(_,i)=>({x:r.x,y:r.y,z:r.z-i*r.step})))

/** 0 shut to 1 open. The door sets it, and the light outside follows. */
export const doorway=uniform(0)
const warm=vec3(1,.69,.41)
// By day the lamps only help. At night they are the light of the room.
const level=fixtures.mul(3.4).add(1.9)
const p=positionWorld,n=normalWorld

// Only the nearest lamp of a row counts, so eight lamps cost three.
function lampField(){
  return lampRows.map(r=>{
    const k=float(r.z).sub(p.z).div(r.step).round().clamp(0,r.count-1)
    const to=vec3(r.x,r.y,float(r.z).sub(k.mul(r.step))).sub(p)
    const d2=to.dot(to),up=to.normalize()
    // The shade is open below. Little light gets out at the top.
    return up.y.smoothstep(-.25,.5).mul(.84).add(.16).mul(n.dot(up).mul(.8).add(.2).max(0)).mul(d2.add(.75).reciprocal())
  }).reduce((a,b)=>a.add(b)).add(n.y.mul(-.012).add(.042))
}
/** Lamplight on a surface of the room itself. */
export const lamplight=(shade:Value|number=1)=>diffuseColor.rgb.mul(warm).mul(lampField()).mul(level).mul(shade)

// In method form the edge comes second: v.step(a) is one from a upwards.
const within=(v:Value,a:number,b:number)=>v.step(a).mul(v.step(b).oneMinus())
// Zero at the street face, one inside the room, and nothing beside or behind it.
const inside=p.z.smoothstep(bounds.z1+.1,Z-.05).oneMinus()
  .mul(within(p.x,bounds.x0-.1,bounds.x1+.1)).mul(within(p.z,bounds.z0-.1,Z+.1)).mul(within(p.y,Y-.2,vault.crown+.1))

/** Sky light left in the room: a little everywhere, more towards an open door. */
export const daylight=(()=>{
  const d=vec2(p.x.sub(X),p.z.sub(bounds.z1))
  return d.dot(d).mul(.16).add(1).reciprocal().mul(.42).mul(doorway).add(.27)
})()

// The lit doorway as seen from the street: a beam that widens and fades.
const out=p.z.sub(Z),beam=(()=>{
  const width=doorway.mul((door.right-door.left)/2),soft=out.max(0).mul(.42).add(.1)
  const edge=p.x.sub(X).abs().sub(width.add(out.max(0).mul(.2)))
  return edge.smoothstep(soft.negate(),soft).oneMinus().mul(doorway)
    .mul(out.mul(out).mul(.3).add(1).reciprocal()).mul(out.smoothstep(6,10).oneMinus())
})()
const glow=warm.mul(fixtures.mul(1.7).add(.03))
/** Light from the open door on paving, dry or wet. */
export const spill=()=>diffuseColor.rgb.mul(glow).mul(beam).mul(out.step(0))
/** Light from the room on the facade: only the sides of the deep doorway and the leaves in it. */
export function reveal(){
  const deep=out.smoothstep(bounds.z1-Z,.25).oneMinus()
  const at=out.step(door.leaves!.at).oneMinus()
  return diffuseColor.rgb.mul(warm).mul(level).mul(.36).mul(deep)
    .mul(n.z.mul(-.5).add(.5)).mul(mix(doorway,1,at))
    .mul(within(p.x,X+door.left-.05,X+door.right+.05)).mul(within(out,bounds.z1-Z-.02,-.01)).mul(within(p.y,Y-.1,4.9))
}
/** Mirror image of the open doorway in wet paving, for devices without the reflection pass. */
export function doorImage(){
  const ray=p.sub(cameraPosition),t=float(Z).sub(p.z).div(ray.z.min(-.01))
  const x=p.x.add(ray.x.mul(t)).sub(X).abs(),y=ray.y.negate().mul(t)
  const w=doorway.mul((door.right-door.left)/2)
  return glow.mul(x.smoothstep(w.sub(.45),w.add(.3)).oneMinus()).mul(y.smoothstep(1.8,4.6).oneMinus())
    .mul(ray.z.step(-.01).oneMinus()).mul(out.step(0)).mul(doorway).mul(.5)
}

// In the open doorway the beam from behind hands over to the lamps.
const personLight=materialEmissive.add(lamplight(inside))
  .add(diffuseColor.rgb.mul(glow).mul(beam).mul(within(p.z,bounds.z1-.2,Z+11)).mul(inside.oneMinus()).mul(n.z.mul(-.38).add(.24).max(0)))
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
export function indoors(q:{x:number,z:number}){
  if(q.x<bounds.x0-.4 || q.x>bounds.x1+.4 || q.z<bounds.z0-.4)return 0
  const t=Math.min(1,Math.max(0,(Z+.4-q.z)/(Z+.4-bounds.z1+.3)))
  return t*t*(3-2*t)
}
