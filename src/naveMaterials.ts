import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicNodeMaterial,
  RepeatWrapping, type Color,
} from 'three/webgpu'
import { cameraPosition, normalView, positionViewDirection, materialColor, modelWorldMatrixInverse, positionLocal, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'

// The same local coordinates position the pendants and their virtual images.
export const pendants={pitch:8,limit:40,height:13.43}
function grainMap(){
  const n=256,data=new Uint8Array(n*n*4)
  let seed=616
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const x=i%n*Math.PI*2/n,y=Math.floor(i/n)*Math.PI*2/n
    const swirl=2*Math.sin(2*y+x)+.7*Math.sin(5*y-2*x)
    const veins=Math.sin(3*x+2*y+swirl+.3*Math.cos(13*x-6*y))
    const fleck=(seed>>>24)/255
    data.set([189+26*Math.sin(39*x+swirl)+15*Math.sin(72*x+swirl)+24*fleck,
      195+26*veins-45*Math.exp(-Math.abs(veins)*17)+32*fleck,255,255],4*i)
  }
  const t=new DataTexture(data,n,n)
  t.wrapS=t.wrapT=RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=LinearFilter
  t.minFilter=LinearMipmapLinearFilter
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

export function naveMaterials(tint:Color){
  const map=grainMap()
  const p=positionLocal
  const wood=new MeshBasicNodeMaterial({vertexColors:true})
  const grain=texture(map,vec2(p.x.add(p.z.mul(.32)),p.y.mul(.43))).r
  wood.colorNode=materialColor.mul(uniform(tint)).mul(grain.mul(.78).add(.62))
  const floor=new MeshBasicNodeMaterial({vertexColors:true})
  const stone=texture(map,p.xz.mul(.38)).g
  const eye=modelWorldMatrixInverse.mul(vec4(cameraPosition,1)).xyz
  const ray=p.sub(eye)
  // Intersect the reflected sightline with the pendant row, then evaluate
  // the nearest fixture and its broad, rough-stone highlight in floor metres.
  const scale=eye.y.sub(p.y).max(.01).div(eye.y.add(pendants.height).sub(p.y.mul(2)).max(.01))
  const x=eye.x.add(ray.x.div(scale)).div(pendants.pitch).round().mul(pendants.pitch)
    .clamp(-pendants.limit,pendants.limit)
  const dx=ray.x.sub(x.sub(eye.x).mul(scale))
  const dz=ray.z.add(eye.z.mul(scale))
  const distance=dx.mul(dx).mul(7).add(dz.mul(dz).mul(36))
  const gloss=distance.add(.12).reciprocal().mul(.21).add(distance.mul(.27).add(1).reciprocal().mul(.38))
  const grazing=ray.normalize().y.abs().oneMinus()
  const glint=gloss.mul(grazing).mul(stone.pow(4))
  floor.colorNode=materialColor.mul(uniform(tint)).mul(stone.mul(.84).add(vec3(1,.77,.38).mul(glint).mul(7.8)))
  const pipe=new MeshBasicNodeMaterial({vertexColors:true})
  const facing=normalView.dot(positionViewDirection).abs()
  const streak=facing.sub(.82).abs().mul(12).add(1).reciprocal().pow(2)
  pipe.colorNode=materialColor.mul(uniform(tint)).mul(streak.mul(3.1).add(facing.mul(.73)).add(.27))
  return {wood,floor,pipe}
}
