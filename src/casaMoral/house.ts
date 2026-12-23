import {BufferAttribute,BufferGeometry,Color,Matrix4,Mesh,Uint8BufferAttribute,Float32BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,max,mix,normalWorldGeometry,positionWorld,texture,uv,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {fixtures} from '../fixtureLight'
import {coursedStone} from '../streetFacade'
import {stand} from './site'
import data from './house.json'

// DCC_22. Casa del Moral, built in Blender after photographs in the public domain (DCC_23).
type Finish='wall'|'dressed'|'carved'|'paving'|'dark'|'iron'|'wood'|'red'|'white'|'plaster'
type Part={material:string,smooth:boolean,position:number[],index:number[]}
const stone=255,joinery=128,metal=192
/** Tint, height of a course in centimetres, how dirty it gets, how pale its joints are, and the byte that tells the game's stone what it is. */
const tints:Record<Finish,readonly [number,number,number,number,number]>={
  wall:[0xd9dbde,36,1,.75,stone],dressed:[0xe2dfde,0,.75,0,stone],carved:[0xdedad8,0,.6,0,stone],paving:[0x8c8b8b,24,.5,.9,stone],dark:[0x14120f,0,0,0,stone],
  iron:[0x202020,0,0,0,metal],wood:[0x2b1f1a,0,0,0,joinery],red:[0xc27450,0,.6,0,stone],white:[0xe6e2dc,0,.4,0,stone],plaster:[0x6b655e,0,.6,0,stone],
}
/** Block courses, pits and damp drawn in the shader, as on Santa Catalina (DCC_19). They cost no triangles. */
function masonry(source:MeshStandardMaterial,floor:number){
  const wall=coursedStone(source),info=attribute('stoneFinish','vec4'),metres=uv().mul(3),dirt=info.x,pale=info.y
  const course=max(info.z.mul(2.55),.05),row=metres.y.div(course),line=row.floor()
  const pick=(u:Parameters<typeof vec2>[0],v:Parameters<typeof vec2>[1])=>texture(arcadeGrain,vec2(u,v).mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  const long=course.mul(pick(line,17).mul(.6).add(1.05)),column=metres.x.div(long).add(line.mul(.37))
  const tone=pick(column.floor(),line),other=pick(line.add(31),column.floor())
  const grain=texture(arcadeGrain,metres.mul(.21)).r,cloud=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.013))).r
  const gap=row.sub(row.round()).abs().mul(course).min(column.sub(column.round()).abs().mul(long)).add(grain.sub(.5).mul(.014)).max(0)
  const pixel=metres.x.fwidth().max(metres.y.fwidth()),width=max(pixel.mul(.8),.02)
  const seam=gap.smoothstep(width.mul(.4),width).oneMinus().mul(float(.02).div(width).pow(.6))
  const near=pixel.smoothstep(.14,.6).oneMinus(),coursed=info.z.greaterThan(.02).select(1,0)
  const pit=(size:number,few:number)=>{
    const cell=metres.div(size),at=cell.floor(),a=pick(at.x,at.y),b=a.mul(57.3).fract(),d=a.mul(131.7).fract()
    const from=cell.fract().sub(vec2(b,d).mul(.4).add(.3)).mul(vec2(1,1.35)).length()
    const reach=a.mul(311.1).fract().sub(few).max(0).mul(.55)
    return from.smoothstep(reach.mul(.55),reach.add(.001)).oneMinus().mul(reach.greaterThan(.03).select(1,0)).mul(pixel.smoothstep(size*.12,size*.5).oneMinus())
  }
  const pits=pit(.105,.42).max(pit(.047,.5)).mul(tone.mul(1.1).add(.25).min(1)).mul(.55).mul(dirt)
  const p=positionWorld,up=p.y.sub(floor)
  const tide=texture(arcadeGrain,vec2(metres.x.mul(.011),.37)).r,edge=tide.mul(1.5).add(other.mul(.4)).sub(.15)
  const height=mix(up,line.add(.5).mul(course),coursed)
  const damp=height.sub(edge).smoothstep(-.7,.6).oneMinus().mul(normalWorldGeometry.y.smoothstep(.5,.8).oneMinus())
  const blocks=mix(float(1),tone.sub(.5).mul(.22).add(1),near.mul(coursed)).mul(mix(float(1),mix(float(.55),float(1.35),pale),seam.mul(near).mul(coursed)))
  const worn=mix(float(1),grain.mul(.3).add(.85).mul(cloud.mul(.5).add(.76)).mul(damp.mul(.45).oneMinus()),dirt)
  const warm=mix(vec3(1,1,1),mix(vec3(.96,.99,1.04),vec3(1.04,1,.95),other),near.mul(coursed))
  const shade=vec3(source.color.r,source.color.g,source.color.b).mul(attribute('color','vec4').rgb).mul(blocks.mul(worn).mul(pits.oneMinus())).mul(warm)
  const masonry=info.w.greaterThan(.999)
  wall.colorNode=masonry.select(shade,wall.colorNode!)
  // Night: warm lamps at the foot of the street front, one lantern in the passage, a low glow in the patio.
  // No open photograph shows the house at night, so their places are a guess.
  const x=float(stand.x).sub(p.x),z=float(stand.z).sub(p.z),n=normalWorldGeometry
  const street=z.smoothstep(-.7,-.5),facing=n.z.negate().smoothstep(-.2,.6).add(n.y.negate().max(0).mul(.7))
  const beam=x.div(4.4).add(.5).fract().sub(.5).abs().mul(4.4),spread=up.max(0).mul(.34).add(.4)
  const foot=beam.div(spread).pow(2).negate().exp().mul(up.max(0).mul(-.36).exp()).mul(facing).mul(street)
  const crest=x.div(2.6).pow(2).negate().exp().mul(up.smoothstep(2.6,4.4)).mul(facing).mul(n.y.mul(-.8).add(.55).clamp(.1,1.2)).mul(street).mul(.62)
  const lamp=vec3(x.add(.26),up.sub(2.45),z.add(2.6)).length().mul(-.62).exp().mul(z.smoothstep(-7.2,-6.6)).mul(z.smoothstep(-.5,-.9))
  const yard=z.smoothstep(-6.9,-6.7).oneMinus().mul(z.smoothstep(-24,-23.6)).mul(x.smoothstep(-12.2,-11.9)).mul(x.smoothstep(8.85,9.15).oneMinus()).mul(up.max(0).mul(-.34).exp()).mul(.42)
  const wash=shade.mul(vec3(1,.55,.2)).mul(foot.mul(1.5).add(crest).add(lamp.mul(1.1)).add(yard)).mul(fixtures)
  wall.emissiveNode=vec3(wall.emissiveNode!).add(masonry.select(wash,vec3(0,0,0)))
  return wall
}
/**
 * The whole house as one mesh in plaza metres. `stone` is the shared sillar material.
 * `ground` gives the height of the street. The house is level and its threshold rests on
 * the ground in front of the door. Its walls reach 1.5 m further down.
 */
export function house(stone:MeshStandardMaterial,ground:(x:number,z:number)=>number=()=>0){
  const material=stone.clone()
  material.vertexColors=true
  const spots=new Map<string,Matrix4[]>()
  for(const [name,x,y,z,a,b,c] of data.places as [string,number,number,number,number,number,number][]){
    const list=spots.get(name)??[];spots.set(name,list)
    list.push(new Matrix4().makeScale(a,b,c).setPosition(x,y,z))
  }
  const pieces=Object.entries(data.parts as Record<string,Part>).flatMap(([name,part])=>{
    const indexed=new BufferGeometry()
    indexed.setAttribute('position',new BufferAttribute(Float32Array.from(part.position,v=>v/1000),3)).setIndex(part.index)
    if(part.smooth)indexed.computeVertexNormals()
    const flat=indexed.toNonIndexed()
    if(!part.smooth)flat.computeVertexNormals()
    const [tint,course,dirt,pale,cut]=tints[part.material as Finish],color=new Color(tint).multiplyScalar(255)
    const p=flat.getAttribute('position'),n=flat.getAttribute('normal'),count=p.count,masonry=cut===255
    const rgba=new Uint8Array(count*4),info=new Uint8Array(count*4),uvs=new Float32Array(count*2)
    for(let i=0;i<count;i++){
      rgba.set([color.r,color.g,color.b,255].map(Math.round),i*4)
      info.set([masonry?dirt*255:255,masonry?pale*255:255,course,cut],i*4)
      // The three corners of a triangle share one projection.
      const k=i-i%3,nx=Math.abs(n.getX(k)+n.getX(k+1)+n.getX(k+2)),ny=Math.abs(n.getY(k)+n.getY(k+1)+n.getY(k+2)),nz=Math.abs(n.getZ(k)+n.getZ(k+1)+n.getZ(k+2))
      const level=ny>2.2,side=nx>nz
      uvs.set([(side&&!level?p.getZ(i):p.getX(i))/3,(level?p.getZ(i):p.getY(i))/3],i*2)
    }
    flat.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true)).setAttribute('uv',new Float32BufferAttribute(uvs,2))
    const packed=mergeVertices(flat)
    return (spots.get(name)??[new Matrix4()]).map(m=>packed.clone().applyMatrix4(m))
  })
  const floor=ground(stand.x,stand.z)
  const all=mergeGeometries(pieces)!.applyMatrix4(new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,floor,stand.z))
  const mesh=new Mesh(all,masonry(material,floor))
  mesh.name='Casa del Moral'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
