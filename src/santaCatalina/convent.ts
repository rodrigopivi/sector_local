import {BufferAttribute,BufferGeometry,Color,Matrix4,Mesh,Uint8BufferAttribute,Float32BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,max,mix,normalWorldGeometry,positionWorld,texture,uv,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {fixtures} from '../fixtureLight'
import {coursedStone} from '../streetFacade'
import {portal,roadY,sides} from './layout'
import data from './convent.json'

// DCC_19. The street side of the convent, built in Blender after open photographs.
type Finish='wall'|'dressed'|'shoulder'|'dome'|'vault'|'paving'|'dark'|'iron'|'wood'|'lattice'|'red'|'white'|'robe'|'cloak'|'skin'|'gold'|'lily'|'leaf'
type Part={material:string,smooth:boolean,position:number[],index:number[]}
/** Middle of the visitor arch on the building line. The model's x runs north and its z to the street. */
export const stand={x:sides[0]!.x,z:portal,yaw:Math.PI/2}
const stone=255,joinery=128,metal=192
/** Tint, height of a course in centimetres, how dirty it gets, how pale its joints are, and the byte that tells the game's stone what it is. */
const tints:Record<Finish,readonly [number,number,number,number,number]>={
  wall:[0xb9b3a8,42,1,.8,stone],dressed:[0xc2bbb0,0,.75,0,stone],shoulder:[0xccc6bc,36,.8,1,stone],dome:[0xd3cdc2,34,.35,.85,stone],vault:[0xc6bfb3,0,.6,0,stone],
  paving:[0xb4b2b0,52,.6,0,stone],dark:[0x14120f,0,0,0,stone],iron:[0x292929,0,0,0,metal],wood:[0x2b1f1a,0,0,0,joinery],lattice:[0xc9cdc4,0,0,0,stone],
  red:[0xa55f49,0,.7,0,stone],white:[0xeee6d8,0,.4,0,stone],robe:[0xe9e2d3,0,0,0,stone],cloak:[0x24262a,0,0,0,stone],skin:[0xe2c0a2,0,0,0,stone],
  gold:[0xdcb850,0,0,0,stone],lily:[0xf1efe4,0,0,0,stone],leaf:[0x4f6b3c,0,0,0,stone],
}
/** Block courses, pits and damp drawn in the shader. They cost no triangles. */
function masonry(source:MeshStandardMaterial){
  const wall=coursedStone(source),info=attribute('stoneFinish','vec4'),metres=uv().mul(3),dirt=info.x,pale=info.y
  const course=max(info.z.mul(2.55),.05),row=metres.y.div(course),line=row.floor()
  const pick=(u:Parameters<typeof vec2>[0],v:Parameters<typeof vec2>[1])=>texture(arcadeGrain,vec2(u,v).mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  // Blocks differ in length from course to course.
  const long=course.mul(pick(line,17).mul(.6).add(1.05)),column=metres.x.div(long).add(line.mul(.37))
  const tone=pick(column.floor(),line),other=pick(line.add(31),column.floor())
  const grain=texture(arcadeGrain,metres.mul(.21)).r,cloud=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.013))).r
  const gap=row.sub(row.round()).abs().mul(course).min(column.sub(column.round()).abs().mul(long)).add(grain.sub(.5).mul(.014)).max(0)
  const pixel=metres.x.fwidth().max(metres.y.fwidth()),width=max(pixel.mul(.8),.02)
  const seam=gap.smoothstep(width.mul(.4),width).oneMinus().mul(float(.02).div(width).pow(.6))
  const near=pixel.smoothstep(.14,.6).oneMinus(),coursed=info.z.greaterThan(.02).select(1,0)
  // Sillar is full of small holes. Some blocks have many, some almost none.
  const pit=(size:number,few:number)=>{
    const cell=metres.div(size),at=cell.floor(),a=pick(at.x,at.y),b=a.mul(57.3).fract(),c=a.mul(131.7).fract()
    const from=cell.fract().sub(vec2(b,c).mul(.4).add(.3)).mul(vec2(1,1.35)).length()
    const reach=a.mul(311.1).fract().sub(few).max(0).mul(.55)
    return from.smoothstep(reach.mul(.55),reach.add(.001)).oneMinus().mul(reach.greaterThan(.03).select(1,0)).mul(pixel.smoothstep(size*.12,size*.5).oneMinus())
  }
  const pits=pit(.105,.42).max(pit(.047,.5)).mul(tone.mul(1.1).add(.25).min(1)).mul(.62).mul(dirt)
  // Damp climbs the foot of the wall block by block.
  const tide=texture(arcadeGrain,vec2(metres.x.mul(.011),.37)).r
  const height=mix(metres.y,line.add(.5).mul(course),coursed),edge=tide.mul(2.3).add(other.mul(.45)).add(.15)
  const damp=height.sub(edge).smoothstep(-.7,.6).oneMinus().mul(normalWorldGeometry.y.smoothstep(.5,.8).oneMinus())
  const blocks=mix(float(1),tone.sub(.5).mul(.3).add(1),near.mul(coursed)).mul(mix(float(1),mix(float(.55),float(1.6),pale),seam.mul(near).mul(coursed)))
  const worn=mix(float(1),grain.mul(.3).add(.85).mul(cloud.mul(.6).add(.7)).mul(damp.mul(.55).oneMinus()),dirt)
  const warm=mix(vec3(1,1,1),mix(vec3(.95,.99,1.05),vec3(1.04,1,.94),other),near.mul(coursed))
  const shade=vec3(source.color.r,source.color.g,source.color.b).mul(attribute('color','vec4').rgb).mul(blocks.mul(worn).mul(pits.oneMinus())).mul(warm)
  wall.colorNode=info.w.greaterThan(.999).select(shade,wall.colorNode!)
  // At night warm lamps in the pavement light the walls from below, and others the belfry and the dome (night.jpg).
  const p=positionWorld,beam=p.z.div(6.8).fract().sub(.5).abs().mul(6.8),spread=p.y.max(0).mul(.34).add(.35)
  const foot=beam.div(spread).pow(2).negate().exp().mul(p.y.max(0).mul(-.42).exp()).mul(normalWorldGeometry.x.smoothstep(.2,.8)).mul(p.x.smoothstep(stand.x-1.9,stand.x-1.5))
  const high=p.y.sub(12.5).max(0),crown=p.y.smoothstep(12.45,12.75).mul(high.mul(-.24).exp()).mul(normalWorldGeometry.y.max(0).mul(.6).oneMinus())
  const wash=shade.mul(vec3(1,.55,.2)).mul(foot.mul(1.5).add(crown.mul(.5))).mul(fixtures)
  wall.emissiveNode=vec3(wall.emissiveNode!).add(info.w.greaterThan(.999).select(wash,vec3(0,0,0)))
  return wall
}
/** One mesh in one draw. Patio furniture, lamps and trees belong to build.ts. */
export function convent(source:MeshStandardMaterial){
  const material=source.clone()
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
    const p=flat.getAttribute('position'),n=flat.getAttribute('normal'),count=p.count
    const rgba=new Uint8Array(count*4),info=new Uint8Array(count*4),uvs=new Float32Array(count*2)
    const joined=cut===stone
    for(let i=0;i<count;i++){
      rgba.set([color.r,color.g,color.b,255].map(Math.round),i*4)
      info.set([joined?dirt*255:255,joined?pale*255:255,course,cut],i*4)
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      if(part.material==='dome'){
        // Courses follow the curve, blocks run round it. The three corners of a triangle share one side of the seam.
        const k=i-i%3,mid=Math.atan2(p.getX(k)+p.getX(k+1)+p.getX(k+2),p.getZ(k)+p.getZ(k+1)+p.getZ(k+2))
        let a=Math.atan2(x,z);if(Math.hypot(x,z)<.01)a=mid
        while(a-mid>Math.PI)a-=2*Math.PI
        while(mid-a>Math.PI)a+=2*Math.PI
        const r=Math.hypot(x,z)
        uvs.set([a*3.8/3,(name==='dome'?20+5.5*Math.acos(Math.min(1,r/5.62)):20+y+1.62-r)/3],i*2)
      }else if(part.material==='shoulder')uvs.set([x/3,(y-z)/3],i*2)
      else{
        const flat=Math.abs(n.getY(i))>.75,side=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
        uvs.set([(side&&!flat?z:x)/3,(flat?z:y)/3],i*2)
      }
    }
    flat.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true)).setAttribute('uv',new Float32BufferAttribute(uvs,2))
    // Corners that agree in place, normal, colour and joints are stored once.
    const packed=mergeVertices(flat)
    return (spots.get(name)??[new Matrix4()]).map(m=>packed.clone().applyMatrix4(m))
  })
  const all=mergeGeometries(pieces)!.applyMatrix4(new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,0,stand.z)),p=all.getAttribute('position')
  // The street climbs half a metre along the convent.
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+roadY(p.getZ(i)))
  const mesh=new Mesh(all,masonry(material))
  mesh.name='Monasterio de Santa Catalina'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
