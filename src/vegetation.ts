import { DoubleSide, MeshStandardNodeMaterial, Vector2, Vector3, type Texture } from 'three/webgpu'
import { attribute, materialColor, mix, normalWorld, positionGeometry, positionLocal, positionWorld, uv, texture, uniform, vec3, vertexColor } from 'three/tsl'

// Filtered light through a thin blade. The scene updates the direction and
// intensity with the key light. Cutouts still write depth and cast shadows.
export const leafSun=uniform(new Vector3())
export const leafStrength=uniform(0)
// Seconds and strength share one uniform. The game clock stops for pause.
// Keep the phase small and wrap at a common period of both oscillators.
const wind=uniform(new Vector2())
export function advanceWind(dt:number,reduced:boolean){
  const state=wind.value
  if(reduced)state.set(0,0)
  else if(dt>0){
    const step=Math.min(dt,.1)
    state.set((state.x+step)%(Math.PI*20),Math.min(1,state.y+step))
  }
  return state
}

export function vegetation(map:Texture|null,transmission:number){
  const mat=new MeshStandardNodeMaterial({map,alphaTest:map ? .34 : 0,
    side:DoubleSide,roughness:.86,vertexColors:true})
  // positionLocal already includes the instance transform here. Sample a
  // travelling gust in plaza metres, but weight it in plant coordinates.
  // Palm blades start at UV y=0 where they meet the rigid petiole.
  const reach=map
    ? positionGeometry.y.smoothstep(.08,.85).mul(.014)
      .add(positionGeometry.y.smoothstep(2,7).mul(.046))
    : uv().y.pow(2).mul(.115)
  const phase=positionLocal.x.mul(.29).add(positionLocal.z.mul(.17))
  const breeze=wind.x.mul(1.2).sub(phase).sin().mul(.75)
    .add(wind.x.mul(2.7).sub(phase.mul(2.3)).add(positionGeometry.y.mul(.52)).sin().mul(.25))
  mat.positionNode=positionLocal.add(vec3(.9,0,.38).mul(reach.mul(breeze).mul(wind.y)))
  const facingAway=normalWorld.dot(leafSun).negate().max(0)
  mat.emissiveNode=materialColor.rgb.mul(vertexColor().rgb).mul(vec3(1,1.12,.58))
    .mul(facingAway.mul(transmission).mul(leafStrength))
  return mat
}

export function turf(map:Texture){
  const lawn=new MeshStandardNodeMaterial({map,roughness:1})
  const patches=texture(map,positionWorld.xz.mul(.058)).g.smoothstep(.045,.34)
  lawn.colorNode=materialColor.mul(mix(vec3(1.17,.98,.56),vec3(.61,1.19,.74),patches))
  return lawn
}

// Two filtered samples of the existing CC0 grass. Small leaves break up
// the surface while the second scale softens repeated patches of straw.
export function plazaTurf(map:Texture){
  const wet=uniform(0)
  const surface=new MeshStandardNodeMaterial({roughness:1})
  const meadow=attribute('sward','vec4')
  const grain=texture(map,positionLocal.xz.mul(.68))
  const detail=grain.g.mul(4.58).add(.14)
  const straw=grain.r.sub(grain.g).max(0).mul(.22)
  const mottling=texture(map,positionWorld.xz.mul(.128)).g.mul(2.2).add(.61)
  surface.colorNode=meadow.rgb.add(vec3(1,.4,.13).mul(straw)).mul(detail).mul(mottling).mul(wet.mul(-.23).add(1))
  surface.roughnessNode=wet.mul(-.29).add(.98)
  const gust=wind.x.mul(1.2).sub(positionLocal.x.mul(.29)).sub(positionLocal.z.mul(.17)).sin()
  surface.positionNode=positionLocal.add(vec3(.008,0,.003).mul(gust.mul(wind.y).mul(meadow.a)))
  return {surface,wet}
}
