import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicNodeMaterial,
  RepeatWrapping, type Color,
} from 'three/webgpu'
import { cameraPosition, normalView, positionViewDirection, materialColor, modelWorldMatrixInverse, positionLocal, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'

// The same local coordinates position the pendants and their virtual images.
export const pendants={pitch:8,limit:40,height:13.43}
function grainMap(plaster=false){
  const n=256,data=new Uint8Array(n*n*4)
  let seed=616
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const x=i%n*Math.PI*2/n,y=Math.floor(i/n)*Math.PI*2/n
    const swirl=2*Math.sin(2*y+x)+.7*Math.sin(5*y-2*x)
    const veins=Math.sin(3*x+2*y+swirl+.3*Math.cos(13*x-6*y))
    const fleck=(seed>>>24)/255
    if(plaster){
      const value=215+23*fleck+5*veins+4*Math.sin(x+4*y+swirl)+3*Math.sin(19*y+7*x)
      data.set([value,value,value,255],4*i)
      continue
    }
    data.set([189+26*Math.sin(39*x+swirl)+15*Math.sin(72*x+swirl)+24*fleck,
      195+26*veins-45*Math.exp(-Math.abs(veins)*17)+32*fleck,
      139+49*Math.sin(6*x-3*y+swirl)+32*veins+59*(fleck-.5),255],4*i)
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
  const sheen=normalView.dot(positionViewDirection).abs().oneMinus().pow(4)
  wood.colorNode=materialColor.mul(uniform(tint)).mul(grain.mul(1.1).add(.47))
    .add(vec3(.032,.018,.008).mul(sheen).mul(grain))
  const floor=new MeshBasicNodeMaterial({vertexColors:true})
  const stone=texture(map,p.xz.mul(.38)).g
  const eye=modelWorldMatrixInverse.mul(vec4(cameraPosition,1)).xyz
  const ray=p.sub(eye)
  // Project each virtual lamp row into floor space. Polish varies with
  // the stone, while the reflected source moves with the viewer.
  const polish=texture(map,vec2(p.x.mul(.67),p.z.mul(.24))).b
  const wear=texture(map,p.xz.mul(.157)).b
  const scatter=polish.sub(.54).mul(.42).add(wear.sub(.54).mul(.31))
  const grazing=ray.normalize().y.abs().oneMinus()
  function row(height:number,z:number,offset:number,limit:number){
    const scale=eye.y.sub(p.y).max(.01).div(eye.y.add(height).sub(p.y.mul(2)).max(.01))
    const x=eye.x.add(ray.x.div(scale)).sub(offset).div(pendants.pitch).round()
      .mul(pendants.pitch).add(offset).clamp(-limit,limit)
    const dx=ray.x.sub(x.sub(eye.x).mul(scale)).add(scatter.mul(.73))
    const dz=ray.z.add(eye.z.sub(z).mul(scale)).add(scatter)
    const distance=dx.mul(dx).mul(8).add(dz.mul(dz).mul(23))
    return distance.add(.26).reciprocal().mul(.32).add(distance.mul(.29).add(1).reciprocal().mul(.32))
  }
  const center=row(pendants.height,0,0,pendants.limit)
  const sides=row(8.78,-4.02,4,44).add(row(8.78,4.02,4,44))
  const glint=center.add(sides.mul(.45)).mul(grazing).mul(stone.pow(3))
    .mul(polish.mul(wear).mul(3.7).add(.09))
  // Pew banks shade the aisle edges but leave the central crossing open.
  const shade=p.z.abs().smoothstep(.68,1.56).mul(p.x.abs().smoothstep(1.3,2.6))
    .mul(p.x.abs().smoothstep(27,29).oneMinus()).mul(.64).oneMinus()
  floor.colorNode=materialColor.mul(uniform(tint)).mul(shade)
    .mul(stone.mul(.74).add(vec3(1,.79,.44).mul(glint).mul(4.45)))
  const pipe=new MeshBasicNodeMaterial({vertexColors:true})
  const facing=normalView.dot(positionViewDirection).abs()
  const streak=facing.sub(.82).abs().mul(12).add(1).reciprocal().pow(2)
  pipe.colorNode=materialColor.mul(uniform(tint)).mul(streak.mul(3.1).add(facing.mul(.73)).add(.27))
  return {wood,floor,pipe,plaster:grainMap(true)}
}
