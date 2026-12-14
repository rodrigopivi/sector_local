import { DoubleSide, MeshStandardNodeMaterial, Vector3, type Texture } from 'three/webgpu'
import { materialColor, mix, normalWorld, positionWorld, texture, uniform, vec3, vertexColor } from 'three/tsl'

// Filtered light through a thin blade. The scene updates the direction and
// intensity with the key light. Cutouts still write depth and cast shadows.
export const leafSun=uniform(new Vector3())
export const leafStrength=uniform(0)
export function vegetation(map:Texture|null,transmission:number){
  const mat=new MeshStandardNodeMaterial({map,alphaTest:map ? .34 : 0,
    side:DoubleSide,roughness:.86,vertexColors:true})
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
