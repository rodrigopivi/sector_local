import {
  BufferGeometry, Float32BufferAttribute, DataTexture, ExtrudeGeometry, Shape, LinearFilter, LinearMipmapLinearFilter, MeshStandardNodeMaterial,
  RedFormat, RepeatWrapping, RGBAFormat, SRGBColorSpace, type MeshStandardMaterial,
} from 'three/webgpu'
import { materialColor, materialRoughness, mix, positionWorld, texture, vec2, vec3 } from 'three/tsl'

// The same periodic field is shared by the street, carved stone and slab generator.
const size=256
const grain=new Uint8Array(size*size)
let seed=419
for(let i=0;i<grain.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  grain[i]=seed>>>24
}
function field(x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const row=(v:number)=>grain[(v&255)*size+(i&255)]!*(1-a)+grain[(v&255)*size+((i+1)&255)]!*a
  return (row(j)*(1-b)+row(j+1)*b)/255
}
function tiled(data:Uint8Array,width:number,red=false){
  const t=new DataTexture(data,width,width,red?RedFormat:RGBAFormat)
  t.generateMipmaps=true
  t.minFilter=LinearMipmapLinearFilter
  t.magFilter=LinearFilter
  t.anisotropy=4
  t.wrapS=t.wrapT=RepeatWrapping
  t.needsUpdate=true
  return t
}
const noise=tiled(grain,size,true)

export function weathered(source:MeshStandardMaterial,road=false){
  const mat=new MeshStandardNodeMaterial({
    map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,
    aoMap:source.aoMap,vertexColors:source.vertexColors,metalness:0,
  })
  mat.normalScale.setScalar(road?1.18:1.09)
  mat.map!.anisotropy=mat.normalMap!.anisotropy=mat.roughnessMap!.anisotropy=8
  // Project in world metres so two instances never receive the same stains.
  const p=positionWorld
  const plane=road?p.xz:vec2(p.x.add(p.z.mul(.819)),p.y)
  const patch=texture(noise,plane.mul(1/894)).r
  const speckle=texture(noise,plane.mul(1/67)).r
  if(road){
    // Vary wear along the direction of traffic on Calle Flores.
    const lanes=texture(noise,vec2(p.x.mul(.0058),p.z.mul(.00041))).r
    const wear=patch.mul(.53).add(lanes.mul(.32)).add(speckle.mul(.15))
    mat.colorNode=materialColor.mul(mix(vec3(1.06,1.02,.96),vec3(2.35,2.36,2.41),wear))
    mat.roughnessNode=materialRoughness.mul(wear.mul(-.34).add(1.12)).clamp(.42,1)
  }else{
    const runoff=texture(noise,plane.mul(vec2(.021,.0018))).r
    const damp=p.y.add(speckle.mul(.32)).smoothstep(.1,1.26).oneMinus()
    const dirt=patch.mul(.24).add(runoff.pow(3).mul(.24)).add(damp.mul(.33)).add(speckle.mul(.12))
    mat.colorNode=materialColor.mul(mix(vec3(1.12,1.14,1.19),vec3(.33,.28,.24),dirt))
    mat.roughnessNode=materialRoughness.add(dirt.mul(.22)).sub(.08).clamp(.53,1)
  }
  return mat
}

// One repeat spans 5.6 m. Each course is 560 mm high. Stagger the 700 mm
// blocks and wrap height derivatives across both seams of the normal map.
export const slabSpan=5.6
export function slabPaving(){
  const n=1024,count=n*n
  const heights=new Float32Array(count)
  const base=new Uint8ClampedArray(count*4),arm=new Uint8ClampedArray(count*4)
  const normal=new Uint8ClampedArray(count*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i
    const dust=grain[((j&255)<<8)+(i&255)]!/255-.5
    const fine=field(i/4,j/4)-.5,cloud=field(i/32,j/32)-.5
    const y=j/n*10,row=Math.floor(y)
    const x=i/n*8+(row%2)*.5,col=Math.floor(x)
    const tint=field((col%8)*17,row*13)-.5
    const dx=Math.abs(x-Math.round(x))*700,dy=Math.abs(y-Math.round(y))*560
    const edge=Math.min(dx,dy)+fine*4+dust*2-Math.max(0,cloud-.22)*27
    const lip=Math.min(1,Math.max(0,(edge-2)/12))
    const joint=Math.min(1,Math.max(0,(edge-1)/5))
    const wear=cloud*13+fine*11+dust*16
    const grey=144+tint*27+wear-48*(1-joint)+9*(1-lip)*joint
    const a=4*k
    base[a]=grey+7
    base[a+1]=grey
    base[a+2]=grey-9+tint*7
    base[a+3]=255
    arm[a]=155+100*joint
    arm[a+1]=192+cloud*34+tint*52+fine*18+40*(1-lip)
    arm[a+3]=255
    heights[k]=lip*(5.4+1.9*tint)+fine*1.2+dust*.69+cloud*2.3
  }
  const slope=n/(slabSpan*2000)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=(j*n+i)*4
    const x=(heights[j*n+(i+n-1)%n]!-heights[j*n+(i+1)%n]!)*slope
    const y=(heights[((j+n-1)%n)*n+i]!-heights[((j+1)%n)*n+i]!)*slope
    const scale=127.5/Math.sqrt(x*x+y*y+1)
    normal[a]=127.5+x*scale
    normal[a+1]=127.5+y*scale
    normal[a+2]=127.5+scale
    normal[a+3]=255
  }
  const map=tiled(new Uint8Array(base.buffer),n)
  map.colorSpace=SRGBColorSpace
  const packed=tiled(new Uint8Array(arm.buffer),n)
  const mat=new MeshStandardNodeMaterial({map,normalMap:tiled(new Uint8Array(normal.buffer),n),
    aoMap:packed,roughnessMap:packed})
  const patches=texture(noise,positionWorld.xz.mul(.00193)).r
  mat.colorNode=materialColor.mul(patches.mul(.39).add(.81))
  mat.roughnessNode=materialRoughness.add(patches.mul(.14)).sub(.07).clamp(.42,1)
  return mat
}

// Four rectangular rings define a chamfered block. Build the topology once
// and stretch the planar faces without scaling the bevel along the long axis.
const profile=new Shape()
profile.moveTo(-.4,-.4)
profile.lineTo(.4,-.4)
profile.lineTo(.4,.4)
profile.lineTo(-.4,.4)
profile.closePath()
const block=new ExtrudeGeometry(profile,{depth:.8,bevelThickness:.1,bevelSize:.1,bevelSegments:1})
block.translate(0,0,-.4)

export function cutBlock(w:number,h:number,d:number,bevel:number,horizontal=false){
  const height=horizontal?d:h,depth=horizontal?h:d
  const r=Math.min(bevel,w*.21,height*.21,depth*.4)
  const g=new BufferGeometry().copy(block),p=g.getAttribute('position')
  const fit=(value:number,span:number)=>Math.sign(value)*(span/2-(Math.abs(value)<.45?r:0))
  for(let i=0;i<p.count;i++){
    p.setXYZ(i,fit(p.getX(i),w),fit(p.getY(i),height),fit(p.getZ(i),depth))
  }
  if(horizontal)g.rotateX(-Math.PI/2)
  return g
}

// The arcade floor plate covers the bottom millimetre. Leave out the
// buried bottom and its bevel. Share upward normals across the 12 mm lip
// so grazing sun cannot light a row of subpixel, outward-facing facets.
export function arcadeTile(width:number,depth:number){
  const positions:number[]=[],normals:number[]=[],indices=[0,1,2,0,2,3]
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]] as const
  for(const inset of [.012,0])for(const [x,z] of corners){
    positions.push(x*(width/2-inset),inset ? .01 : -.008,z*(depth/2-inset))
    normals.push(0,1,0)
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    indices.push(i,4+i,4+j,i,4+j,j)
    const [x,z]=corners[i]!,[u,v]=corners[j]!
    const start=positions.length/3
    for(const y of [-.008,-.01]){
      positions.push(x*width/2,y,z*depth/2,u*width/2,y,v*depth/2)
      for(let k=0;k<2;k++)normals.push((x+u)/2,0,(z+v)/2)
    }
    indices.push(start,start+2,start+3,start,start+3,start+1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
  g.setIndex(indices)
  return g
}
