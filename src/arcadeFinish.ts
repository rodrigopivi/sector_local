import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, type MeshStandardNodeMaterial } from 'three/webgpu'
import { modelWorldMatrixInverse, positionWorld, vec4, vec3, mix, normalWorld, texture, vec2 } from 'three/tsl'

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

// Evaluate in metres across the entire arcade, including the instanced bays.
// The weathered material supplies continuous world-space variation in the stone.
export function arcadeFinish(mat:MeshStandardNodeMaterial, pitch:number, floor:number,
                             first:number, spring:number, municipal:boolean){
  const p=modelWorldMatrixInverse.mul(vec4(positionWorld,1)).xyz
  const bay=p.x.sub(first).div(pitch)
  const center=bay.sub(bay.round()).abs().mul(pitch)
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
  const shade=recess.add(contact).add(lip).min(.78).oneMinus()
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
}
