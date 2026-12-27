import {
  CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicNodeMaterial,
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
    data.set([178+13*Math.sin(47*x+swirl)+13*Math.sin(97*x+swirl)+43*fleck,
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
  const grain=texture(map,vec2(p.y.mul(1.32).add(p.x.mul(.37)).add(p.z.mul(.046)),p.z.mul(.76))).r
  const sheen=normalView.dot(positionViewDirection).abs().oneMinus().pow(4)
  wood.colorNode=materialColor.mul(uniform(tint)).mul(grain.mul(.91).add(.23))
    .add(vec3(.146,.104,.075).mul(sheen).mul(grain))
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
  // Small dark stone diamonds in a double fillet at the aisle edge.
  const edge=p.z.abs()
  const seam=edge.sub(1.06).abs().sub(.072).abs().smoothstep(.012,.023)
  const diamond=p.x.sub(p.x.round()).abs().add(edge.sub(.783).abs()).smoothstep(.095,.104)
  const inlay=vec3(.095,.188,.157).add(vec3(.905,.812,.843).mul(diamond.mul(seam)))
  floor.colorNode=inlay.mul(materialColor.mul(uniform(tint)).mul(shade)
    .mul(stone.mul(.93).add(vec3(1,.79,.44).mul(glint).mul(4.7))))
  const pipe=new MeshBasicNodeMaterial({vertexColors:true})
  const facing=normalView.dot(positionViewDirection).abs()
  const streak=facing.sub(.82).abs().mul(12).add(1).reciprocal().pow(2)
  pipe.colorNode=materialColor.mul(uniform(tint)).mul(streak.mul(4.5).add(facing.sub(.45).abs().mul(22).add(1).reciprocal().mul(1.76)).add(.155))
  return {wood,floor,pipe,plaster:grainMap(true)}
}

// Repeating plaster scroll. A shallow shadow and a raised edge keep the
// carving readable at grazing angles without tessellating each tendril.
export function scrollRelief(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#aaa'
  ctx.fillRect(0,0,512,512)
  ctx.fillStyle='white'
  ctx.fillRect(0,0,512,12)
  const vine=new Path2D('M0 0 C10 115 222 87 187 -51 C157 -150 42 -96 76 -33 C97 6 145 -26 120 -49')
  const petal=new Path2D('M0 0 Q-59 -76 0 -113 Q52 -67 0 0 Z')
  ctx.lineJoin=ctx.lineCap='round'
  for(const [offset,width,paint] of [[8,29,'#555'],[3,22,'#888'],[-3,16,'#fff'],[0,9,'#ccc']] as const){
    ctx.save()
    ctx.translate(256,256+offset)
    ctx.strokeStyle=paint
    ctx.lineWidth=width
    for(let i=0;i<2;i++){
      ctx.rotate(Math.PI)
      ctx.stroke(vine)
      for(let j=0;j<5;j++){
        ctx.save()
        ctx.translate(0,225)
        ctx.rotate((j-2)*.69)
        ctx.scale(.57,.84)
        ctx.stroke(petal)
        ctx.restore()
      }
      for(let j=0;j<4;j++){
        ctx.save()
        ctx.translate(33+j*37,63-j*7)
        ctx.rotate(2.64-j*.34)
        ctx.scale(.44,.66)
        ctx.stroke(petal)
        ctx.restore()
      }
      ctx.strokeRect(-222,-260,4,520)
    }
    ctx.restore()
  }
  ctx.fillStyle='white'
  ctx.fillRect(250,0,12,10)
  const t=new CanvasTexture(canvas)
  t.wrapT=RepeatWrapping
  t.channel=1
  t.anisotropy=4
  return t
}
