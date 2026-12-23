import {BufferAttribute,BufferGeometry,Color,Matrix4,Mesh,Uint8BufferAttribute,Float32BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,max,mix,texture,uv,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {coursedStone} from '../streetFacade'
import data from './bridge.json'

// DCC_18. The Puente Grau, built in Blender from the REF_17 dimensions.
type Finish='wedge'|'wedge-light'|'pale'|'vault'|'dark'|'rubble'|'concrete'|'cap'|'white'|'iron'|'glow'|'black'
type Part={material:string,smooth:boolean,position:number[],index:number[]}
/** Middle of the third stone arch and heading of the bridge, in plaza metres (REF_17). */
export const stand={x:-393.6,z:-555.9,yaw:-Math.atan2(.8,83.2)}
/** The byte that src/streetFacade.ts lights at night. */
const lantern=54
/** Tint, height of one course in bytes of a metre, and the byte that tells the game's stone what it is. */
const tints:Record<Finish,readonly [number,number,number]>={
  wedge:[0xc3c0b7,0,255],'wedge-light':[0xdad7ce,0,255],pale:[0xcfccc3,102,255],vault:[0xbdb9b0,64,255],dark:[0x908c86,115,255],rubble:[0xa09c95,158,255],concrete:[0xc4bfb4,0,255],
  cap:[0xa29d94,0,255],white:[0xf4f0e8,0,255],iron:[0x6f9464,0,192],glow:[0xffdda2,0,lantern],black:[0x161412,0,255],
}
const arches=[-29.325,-15.15,0],spring=-6.3
/** Courses that stay visible from the far bank. The street's own joints fade a few metres away. */
function masonry(stone:MeshStandardMaterial){
  const wall=coursedStone(stone),info=attribute('stoneFinish','vec4'),metres=uv().mul(3)
  const course=max(info.z,.05),row=metres.y.div(course),column=metres.x.div(course.mul(1.75)).add(row.floor().mul(.37))
  const tone=texture(arcadeGrain,vec2(column.floor(),row.floor()).mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  const grain=texture(arcadeGrain,metres.mul(.21)).r,damp=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.013))).r
  const gap=row.sub(row.round()).abs().mul(course).min(column.sub(column.round()).abs().mul(course).mul(1.75))
  // A joint is 3 cm wide. Further away it covers a pixel and fades to match.
  const pixel=metres.x.fwidth().max(metres.y.fwidth()),width=max(pixel.mul(.75),.016)
  const seam=gap.smoothstep(width.mul(.5),width).oneMinus().mul(float(.016).div(width).mul(.55).add(.04))
  const near=pixel.smoothstep(.12,.5).oneMinus(),coursed=info.z.greaterThan(.05).select(1,0)
  const shade=mix(1,tone.sub(.5).mul(.62).add(1).sub(seam),near.mul(coursed)).mul(grain.mul(.3).add(.85)).mul(damp.mul(.36).add(.82))
  wall.colorNode=info.w.greaterThan(.999).select(vec3(stone.color.r,stone.color.g,stone.color.b).mul(attribute('color','vec4').rgb).mul(shade),wall.colorNode!)
  return wall
}
/** Feet of the lamps, in plaza metres. */
export const lamps=(data.places as [string,number,number,number][]).filter(p=>p[0]==='lamp-post').map(([,x,,z])=>
  ({x:stand.x+x*Math.cos(stand.yaw)+z*Math.sin(stand.yaw),z:stand.z-x*Math.sin(stand.yaw)+z*Math.cos(stand.yaw)}))
/** One mesh in the game's stone. The road and the ground are not part of it. */
export function bridge(source:MeshStandardMaterial,level=0){
  const stone=source.clone()
  stone.vertexColors=true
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
    const [tint,joints,cut]=tints[part.material as Finish],color=new Color(tint).multiplyScalar(255),count=flat.getAttribute('position').count
    const rgba=new Uint8Array(count*4),info=new Uint8Array(count*4)
    for(let i=0;i<count;i++){rgba.set([color.r,color.g,color.b,255].map(Math.round),i*4);info.set([255,255,joints,cut],i*4)}
    flat.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true))
    return (spots.get(name)??[new Matrix4()]).map(m=>flat.clone().applyMatrix4(m))
  })
  const all=mergeGeometries(pieces)!,p=all.getAttribute('position'),n=all.getAttribute('normal'),info=all.getAttribute('stoneFinish'),uvs=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    const flat=Math.abs(n.getY(i))>.7,side=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
    if(info.getW(i)===1&&Math.abs(info.getZ(i)-64/255)<.001){
      const cx=arches.reduce((a,b)=>Math.abs(p.getX(i)-b)<Math.abs(p.getX(i)-a)?b:a)
      uvs.set([p.getZ(i)/3,Math.atan2(p.getY(i)-spring,p.getX(i)-cx)*5.2/3],i*2)
    }else uvs.set([(side&&!flat?p.getZ(i):p.getX(i))/3,(flat?p.getZ(i):p.getY(i))/3],i*2)
  }
  all.setAttribute('uv',new Float32BufferAttribute(uvs,2)).applyMatrix4(new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,level,stand.z))
  const mesh=new Mesh(all,masonry(stone))
  mesh.name='Puente Grau · arcos'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
