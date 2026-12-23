import {BufferAttribute,BufferGeometry,Color,Matrix4,Mesh,Uint8BufferAttribute,Float32BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,mix,normalWorldGeometry,positionWorld,texture,uv,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {coursedStone} from '../streetFacade'
import {fixtures} from '../fixtureLight'
import data from './church.json'

type Finish='ashlar'|'wall'|'dressed'|'step'|'field'|'shade'|'brick'|'wood'|'iron'|'bell'|'dark'
type Part={material:string,smooth:boolean,position:number[],index:number[],ring?:number[]}
/** Tint, height of one course and length of one block in metres, and the byte that tells the game's stone what it is. */
const finishes:Record<Finish,readonly [tint:number,course:number,length:number,tag:number]>={
  // Only the tower and the two fronts beside it mix pale and dark blocks.
  ashlar:[0xdfd4c4,.44,.56,255],wall:[0xddd1bf,.4,.6,255],dressed:[0xdad0bf,0,0,255],step:[0xc8c0b4,0,0,255],field:[0xe2d8c6,0,0,255],shade:[0x968a78,0,0,255],
  brick:[0xc9a48c,.075,.27,255],wood:[0x8c6442,0,0,128],iron:[0x292929,0,0,192],bell:[0x4a5145,0,0,192],dark:[0x15120f,0,0,255],
}
const place=(m:number)=>Math.round(m*255)

/** Blocks and bricks drawn in the wall, so that they cost no triangles. */
function masonry(stone:MeshStandardMaterial){
  const wall=coursedStone(stone),info=attribute('stoneFinish','vec4'),metres=uv().mul(3)
  const course=info.z.max(.02),mottled=info.z.greaterThan(.42).select(float(1),float(0)),length=info.y.max(.1),coursed=info.z.greaterThan(.02).select(float(1),float(0))
  const brick=info.z.greaterThan(.02).and(info.z.lessThan(.2)).select(float(1),float(0))
  const row=metres.y.div(course),shift=texture(arcadeGrain,vec2(row.floor().mul(7).add(.5),29.5).div(256)).level(float(0)).r
  // Blocks of a course differ in length. Bricks do not.
  const run=metres.x.add(metres.x.mul(2.1).add(shift.mul(40)).sin().mul(.13).mul(brick.oneMinus()))
  const column=run.div(length).add(mix(shift.mul(9),row.floor().mul(.5),brick))
  const cell=vec2(column.floor(),row.floor())
  const tone=texture(arcadeGrain,cell.mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  const other=texture(arcadeGrain,cell.mul(vec2(11,5)).add(91.5).div(256)).level(float(0)).r
  const grain=texture(arcadeGrain,metres.mul(.21)).r,damp=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.009))).r
  const pits=texture(arcadeGrain,metres.mul(.093).add(.37)).r.smoothstep(.72,.9)
  const gap=row.sub(row.round()).abs().mul(course).min(column.sub(column.round()).abs().mul(length))
  // A joint is about 2 cm wide. Further away it covers a pixel and fades to match.
  const pixel=metres.x.fwidth().max(metres.y.fwidth()),thin=mix(float(.011),float(.013),brick),width=pixel.mul(.75).max(thin)
  const seam=gap.smoothstep(width.mul(.5),width).oneMinus().mul(thin.div(width)).mul(coursed)
  const near=pixel.smoothstep(course.mul(.35),course.mul(1.1)).oneMinus().mul(coursed)
  // One block in seven is of a darker, greyer stone, as on the tower and the front.
  const dark=other.smoothstep(.84,.87).mul(near).mul(mottled)
  const base=vec3(stone.color.r,stone.color.g,stone.color.b).mul(attribute('color','vec4').rgb)
  const blocks=mix(base,base.mul(vec3(.68,.69,.72)),dark).mul(tone.sub(.5).mul(.24).mul(near).add(1)).mul(seam.mul(.42).oneMinus())
  const fired=mix(base,base.mul(vec3(1.22,1.12,.98)),other.mul(near)).mul(tone.sub(.5).mul(.55).mul(near).add(1))
  const bricks=mix(fired,vec3(.86,.76,.64),mix(float(.34),seam.mul(.9),near))
  const splash=metres.y.smoothstep(-.6,1.5).oneMinus().mul(damp.mul(.5).add(.12)).mul(brick.oneMinus())
  const wear=grain.mul(.26).add(.87).mul(damp.mul(.38).add(.8)).mul(pits.mul(.22).oneMinus()).mul(splash.oneMinus())
  const stonework=mix(blocks,bricks,brick).mul(wear),masonry=info.w.greaterThan(.999)
  wall.colorNode=masonry.select(stonework,wall.colorNode!)
  // Floodlights stand at the foot of the walls, as in the night photograph. They
  // catch the underside of every cornice. Drawn here, so that they add no lamps.
  const n=normalWorldGeometry,across=n.x.abs().greaterThan(n.z.abs()).select(positionWorld.z,positionWorld.x)
  const height=metres.y.max(0),pool=across.mul(1.05).sin().mul(.3).add(.7)
  const low=height.mul(-.17).exp().mul(pool).mul(.62),high=height.smoothstep(9,13).mul(.24)
  const facing=n.y.abs().oneMinus().add(n.y.negate().max(0).mul(1.6))
  const flood=vec3(1,.63,.3).mul(low).add(vec3(1,.86,.68).mul(high)).mul(facing)
  wall.emissiveNode=masonry.select(stonework.mul(flood).mul(fixtures),wall.emissiveNode!)
  return wall
}

/** One mesh in the frame of the church: x 0 the axis of its door, y 0 the forecourt, z 0 its face. */
export function stonework(source:MeshStandardMaterial){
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
    const [tint,course,length,tag]=finishes[part.material as Finish],color=new Color(tint).multiplyScalar(255),count=flat.getAttribute('position').count
    const rgba=new Uint8Array(count*4),info=new Uint8Array(count*4)
    for(let i=0;i<count;i++){
      rgba.set([color.r,color.g,color.b,255].map(Math.round),i*4)
      // On joinery these bytes mean light from a fanlight and fasteners. There is neither.
      info.set(tag===255?[255,place(length),place(course),tag]:[255,255,0,tag],i*4)
    }
    flat.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true))
    return (spots.get(name)??[new Matrix4()]).map(m=>{
      const g=flat.clone().applyMatrix4(m),p=g.getAttribute('position'),n=g.getAttribute('normal'),uvs=new Float32Array(count*2)
      for(let i=0;i<count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        if(part.ring){
          // Bricks of an arch point at its centre and share its joints with the soffit.
          const [cx,cy,r]=part.ring.map(v=>v/1000) as [number,number,number]
          uvs.set([(Math.hypot(x-cx,y-cy)+z)/3,Math.atan2(y-cy,x-cx)*r/3],i*2)
        }else{
          const level=Math.abs(n.getY(i))>.7,side=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
          uvs.set([(side&&!level?z:x)/3,(level?z:y)/3],i*2)
        }
      }
      return g.setAttribute('uv',new Float32BufferAttribute(uvs,2))
    })
  })
  const mesh=new Mesh(mergeGeometries(pieces)!,masonry(stone))
  mesh.name='Templo de San Francisco'
  return mesh
}
