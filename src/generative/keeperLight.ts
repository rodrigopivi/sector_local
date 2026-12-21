import type {MeshStandardMaterial} from 'three/webgpu'

// Keep the shader variant stable throughout the greeting. Only the material
// is private. Both samples use the crowd's existing face atlas.
export function keeperLight(source:MeshStandardMaterial){
  const face=source.clone()
  face.emissive.setHex(0xffdfbc)
  face.emissiveMap=face.map
  face.emissiveIntensity=0
  const peak=.20
  return {
    face,
    update(dt:number,night:number,reduced:boolean){
      face.emissiveIntensity=Math.min(peak*night,reduced?peak:face.emissiveIntensity+dt*peak/.4)
    },
    clear(){face.emissiveIntensity=0},
  }
}
