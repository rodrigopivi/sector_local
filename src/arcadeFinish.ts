import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, type MeshStandardNodeMaterial } from 'three/webgpu'
import { fixtures } from './fixtureLight'
import { atan, float, cameraPosition, diffuseColor, modelWorldMatrixInverse, positionWorld, vec4, vec3, mix, normalWorld, texture, vec2 } from 'three/tsl'

// Mipmapped grain shared by the stone and wood finishes. Stretch along Y
// for damp streaks and sample at a finer scale for pores.
function grain(){
  const data=new Uint8Array(256*256)
  let state=3021
  for(let i=0;i<data.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    data[i]=state>>>24
  }
  const map=new DataTexture(data,256,256,RedFormat)
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}
export const arcadeGrain=grain()

// The ring mesh and its mortar must follow the same provisional opening.
export const archStones=19
export function archProfile(radius:number,pier:number,spring:number,floor:number,upper:boolean){
  const r=radius+(upper?pier*.08:0)
  return {r,rise:Math.min(spring,floor-r-.54),width:upper?.22:.32}
}

// Evaluate in metres across the entire arcade, including the instanced bays.
// The weathered material supplies continuous world-space variation in the stone.
export function arcadeFinish(mat:MeshStandardNodeMaterial, pitch:number, floor:number,
                             first:number, spring:number, municipal:boolean, radius:number, pierWidth:number){
  const p=modelWorldMatrixInverse.mul(vec4(positionWorld,1)).xyz
  const bay=p.x.sub(first).div(pitch)
  const across=bay.sub(bay.round()).mul(pitch)
  const center=across.abs()
  const pier=center.negate().add(pitch/2)
  const upper=p.y.greaterThanEqual(floor).select(1,0)
  const h=p.y.sub(upper.mul(floor))
  const under=p.z.smoothstep(-5.6,.48).oneMinus()
  const wall=p.z.smoothstep(-5.74,-4.52).oneMinus()
  const edge=p.z.abs().smoothstep(.52,1.08).oneMinus().mul(pier.smoothstep(.44,1.18).oneMinus())
  const base=h.smoothstep(.08,.86).oneMinus()
  const capital=h.sub(spring-.16).abs().smoothstep(.15,.74).oneMinus()
  const ledge=p.y.sub(floor).abs().smoothstep(.45,1.13).oneMinus()
  const upward=normalWorld.y.smoothstep(.64,.92)
  // Contact at the curb, the foot of each pier and the two rows of gallery benches.
  const foot=edge.mul(.63).add(wall.mul(.41))
  const benches=municipal ? p.z.add(2.56).abs().sub(1.65).abs().smoothstep(.21,.8)
    .oneMinus().mul(center.smoothstep(.8,1.31).oneMinus()).mul(upper).mul(.53) : 0
  const contact=foot.add(benches).mul(upward).mul(base)
  const recess=under.mul(.24).add(wall.mul(.27)).add(under.mul(upper).mul(.11))
  const lip=capital.mul(edge).mul(.28).add(ledge.mul(.22))
  const gallery=upper.mul(p.z.smoothstep(-.45,.05).oneMinus())
  const tile=gallery.mul(upward).mul(base)
  const shade=municipal
    ? recess.mul(gallery.mul(.46).oneMinus()).add(contact).add(lip.mul(tile.oneMinus())).min(.78).oneMinus()
    : recess.add(contact).add(lip).min(.78).oneMinus()
  // Cool mineral staining on the lower courses, protected by the projecting cap.
  const u=p.x.add(p.z.mul(.81))
  // Horizontal slabs need both plan axes or the pores stretch into lines.
  const v=p.y.add(p.z.mul(normalWorld.y.abs().smoothstep(.6,.95)))
  const streak=texture(arcadeGrain,vec2(u.mul(.046),v.mul(.008))).r
  const pores=texture(arcadeGrain,vec2(u,v).mul(.39)).r
  const stain=base.mul(edge).mul(upward.oneMinus()).mul(upper.mul(.52).oneMinus())
    .mul(streak.add(.54)).min(1)
  const patina=pores.smoothstep(.68,.91).mul(.32).add(streak.mul(.13)).oneMinus()
  mat.colorNode=vec3(mat.colorNode!).mul(mix(vec3(1.02,1.03,1.05),vec3(.47,.48,.47),stain)).mul(shade).mul(patina.add(.08))
  // Darken the porous reveals, the radial joints and the masonry directly
  // below the drip edge. Fade narrow lines as they become subpixel.
  const lowerRing=archProfile(radius,pierWidth,spring,floor,false)
  const upperRing=archProfile(radius,pierWidth,spring,floor,true)
  const rise=h.sub(mix(lowerRing.rise,upperRing.rise,upper))
  const r=mix(lowerRing.r,upperRing.r,upper)
  const thickness=mix(lowerRing.width,upperRing.width,upper)
  const offset=vec2(center,rise).length().sub(r)
  const band=offset.smoothstep(-.1,-.025).mul(offset.sub(thickness).smoothstep(.01,.12).oneMinus())
    .mul(rise.smoothstep(-.055,.015))
  const sector=atan(across,rise.max(.001)).mul(archStones/Math.PI)
  const joint=sector.fract().sub(.5).abs()
  const mortar=joint.smoothstep(.012,.065).oneMinus().mul(sector.fwidth().smoothstep(.04,.28).oneMinus())
  const reveal=p.z.smoothstep(.32,.58).oneMinus()
  // Sample one texel per wedge. Keep the left and right halves independent
  // and use different rows of the existing noise texture on each storey.
  const blockId=vec2(bay.round(),sector.round().add(upper.mul(archStones)))
  const stone=texture(arcadeGrain,blockId.add(.5).div(256)).level(float(0)).r
  const ring=band.mul(mortar.mul(.49).add(reveal.mul(.31)).add(stone.mul(.19)))
  const course=h.mul(7/spring)
  const seam=course.sub(course.round()).abs().smoothstep(.01,.048).oneMinus()
    .mul(course.fwidth().smoothstep(.05,.32).oneMinus())
  const blocks=seam.mul(edge).mul(h.smoothstep(.63,.78)).mul(rise.smoothstep(-.16,0).oneMinus())
  const drip=h.sub(floor-.68).abs().smoothstep(.05,.59).oneMinus().mul(streak.mul(.3).add(.05))
  const outer=p.z.smoothstep(-.57,-.4).mul(h.smoothstep(.12,.31))
  const deposit=ring.add(blocks.mul(.39)).add(drip).mul(outer).min(.72)
  mat.colorNode=vec3(mat.colorNode!).mul(mix(vec3(1),vec3(1.07,1.1,1.14),outer))
    .mul(mix(vec3(1),vec3(.16,.15,.13),deposit))
  if(!municipal)return

  // Photo 20. Light enters through the side arches and the open ends.
  // Project a reflected sightline onto the gallery openings in local metres.
  const eye=modelWorldMatrixInverse.mul(vec4(cameraPosition,1)).xyz
  const ray=p.sub(eye)
  const reflectedRise=ray.y.negate().max(0)
  const sideT=p.z.negate().div(ray.z.max(.02)).clamp(0,80)
  const cross=p.x.add(sideT.mul(ray.x))
  const halfLength=pitch/2-first
  const opening=cross.sub(first).div(pitch)
  const column=opening.sub(opening.round()).abs()
  const side=column.smoothstep(.22,.5).oneMinus()
    .mul(cross.abs().smoothstep(halfLength-2,halfLength).oneMinus())
    .mul(ray.z.smoothstep(0,.65))
    .mul(sideT.mul(reflectedRise).smoothstep(3,6).oneMinus())
  const endT=ray.x.greaterThanEqual(0).select(halfLength,-halfLength).sub(p.x).abs().div(ray.x.abs().max(.02)).min(80)
  const end=p.z.add(endT.mul(ray.z)).add(2.7).abs().smoothstep(.85,3.3).oneMinus()
    .mul(endT.mul(reflectedRise).smoothstep(2.5,6).oneMinus()).mul(ray.x.abs().smoothstep(0,.5))
  const daylight=fixtures.oneMinus().clamp(0,1)
  const openingLight=side.mul(.7).max(end).mul(ray.y.smoothstep(-.5,0).oneMinus())
  const wear=streak.mul(.22).add(.89)
  const sheen=tile.mul(contact.oneMinus()).mul(openingLight).mul(wear)
  const bounce=gallery.mul(p.z.smoothstep(-5.7,0).mul(.65).add(.35))
  const sky=vec3(.84,.93,1).mul(daylight)
  mat.roughnessNode=mix(mat.roughnessNode!,wear.mul(.48),tile)
  mat.emissiveNode=vec3(mat.emissiveNode!).add(sky.mul(
    diffuseColor.rgb.mul(bounce).mul(.24).add(sheen.mul(.14))))
}
