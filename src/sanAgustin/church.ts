import {BufferAttribute,BufferGeometry,Color,Float32BufferAttribute,Matrix4,Mesh,Uint8BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,max,mix,normalWorldGeometry,positionWorld,texture,uv,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {fixtures} from '../fixtureLight'
import {coursedStone} from '../streetFacade'
import {stand,type Height} from './place'
import data from './church.json'

// DCC_21. The church of San Agustín, built in Blender after open photographs.
type Finish='wall'|'dressed'|'field'|'carving'|'aged'|'blue'|'cream'|'net'|'red'|'tin'|'dark'|'iron'|'wood'
type Part={material:string,smooth:boolean,position:number[],index:number[],open?:string}
const stone=255,joinery=128,metal=192
/** Tint, height of a course in centimetres, how dirty it gets, how pale its joints are, and the byte that tells the game's stone what it is. */
const tints:Record<Finish,readonly [number,number,number,number,number]>={
  wall:[0xe8e6e1,37,1,1,stone],dressed:[0xeae8e4,0,.8,0,stone],
  // A quarter of a pale joint without a course asks for the uneven shade between carved forms.
  field:[0xe5e1d9,0,.7,.25,stone],carving:[0xf0ede6,0,.5,0,stone],aged:[0xc9c6c2,0,1,0,stone],
  blue:[0xc3c9cc,0,.35,0,stone],cream:[0xe3dccb,0,.35,0,stone],
  // A pale joint without a course asks for the painted net of the dome.
  net:[0xc3c9cc,0,.35,1,stone],
  red:[0xc1867b,0,.6,0,stone],tin:[0xb0776d,0,.6,0,stone],dark:[0x14120f,0,0,0,stone],iron:[0x232323,0,0,0,metal],wood:[0x7d5534,0,0,0,joinery],
}
/** Block courses, pits, damp and night light drawn in the shader, after the convent of DCC_19. They cost no triangles. */
function masonry(source:MeshStandardMaterial){
  const wall=coursedStone(source),info=attribute('stoneFinish','vec4'),metres=uv().mul(3),dirt=info.x,pale=info.y
  const course=max(info.z.mul(2.55),.05),row=metres.y.div(course),line=row.floor()
  const pick=(u:Parameters<typeof vec2>[0],v:Parameters<typeof vec2>[1])=>texture(arcadeGrain,vec2(u,v).mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  const long=course.mul(pick(line,17).mul(.7).add(1.1)),column=metres.x.div(long).add(line.mul(.37))
  const tone=pick(column.floor(),line),other=pick(line.add(31),column.floor())
  const grain=texture(arcadeGrain,metres.mul(.21)).r,cloud=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.013))).r
  const gap=row.sub(row.round()).abs().mul(course).min(column.sub(column.round()).abs().mul(long)).add(grain.sub(.5).mul(.016)).max(0)
  const pixel=metres.x.fwidth().max(metres.y.fwidth()),width=max(pixel.mul(.8),.024)
  const seam=gap.smoothstep(width.mul(.4),width).oneMinus().mul(float(.024).div(width).pow(.6))
  const near=pixel.smoothstep(.14,.6).oneMinus(),coursed=info.z.greaterThan(.02).select(1,0)
  const pit=(size:number,few:number)=>{
    const cell=metres.div(size),at=cell.floor(),a=pick(at.x,at.y),b=a.mul(57.3).fract(),c=a.mul(131.7).fract()
    const from=cell.fract().sub(vec2(b,c).mul(.4).add(.3)).mul(vec2(1,1.35)).length()
    const reach=a.mul(311.1).fract().sub(few).max(0).mul(.55)
    return from.smoothstep(reach.mul(.55),reach.add(.001)).oneMinus().mul(reach.greaterThan(.03).select(1,0)).mul(pixel.smoothstep(size*.12,size*.5).oneMinus())
  }
  const pits=pit(.105,.42).max(pit(.047,.5)).mul(tone.mul(1.1).add(.25).min(1)).mul(.42).mul(dirt).mul(coursed)
  const tide=texture(arcadeGrain,vec2(metres.x.mul(.011),.37)).r
  const height=mix(metres.y,line.add(.5).mul(course),coursed),edge=tide.mul(1.7).add(other.mul(.4)).sub(.1)
  const damp=height.sub(edge).smoothstep(-.7,.6).oneMinus().mul(normalWorldGeometry.y.smoothstep(.5,.8).oneMinus())
  const blocks=mix(float(1),tone.sub(.5).mul(.17).add(1),near.mul(coursed)).mul(mix(float(1),mix(float(.55),float(1.32),pale),seam.mul(near).mul(coursed)))
  const worn=mix(float(1),grain.mul(.22).add(.91).mul(cloud.mul(.22).add(.89)).mul(damp.mul(.4).oneMinus()),dirt)
  // Sillar is grey, cream or faintly pink from block to block.
  const warm=mix(vec3(1,1,1),mix(vec3(.98,1,1.02),vec3(1.02,.995,.97),other),near.mul(coursed))
  // The painted net on the dome: crossed white lines on the blue ground.
  const turn=uv().x.mul(3),climb=uv().y.mul(3),slant=(v:typeof turn)=>v.fract().sub(.5).abs().mul(2)
  const cord=slant(turn.add(climb)).max(slant(turn.sub(climb))),net=pale.greaterThan(.5).and(info.z.lessThan(.01)).select(1,0)
  const painted=mix(vec3(1,1,1),vec3(1.75,1.62,1.42),cord.smoothstep(.78,.86).mul(net))
  // Carving too small to model leaves an uneven shade on the ground of the panels. It has no pattern.
  const field=pale.greaterThan(.1).and(pale.lessThan(.5)).and(info.z.lessThan(.01)).select(1,0)
  const nook=texture(arcadeGrain,metres.mul(.083)).r.mul(.65).add(texture(arcadeGrain,metres.mul(.19).add(.37)).r.mul(.35)).smoothstep(.25,.75)
  const cut=mix(float(1),mix(float(.86),float(1),nook),field)
  const shade=vec3(source.color.r,source.color.g,source.color.b).mul(attribute('color','vec4').rgb).mul(blocks.mul(worn).mul(pits.oneMinus())).mul(warm).mul(painted).mul(cut)
  // How open each corner is to the sky, measured on the model by the Blender script.
  const open=attribute('color','vec4').a
  wall.aoNode=open.mul(.8).add(.2)
  const ours=info.w.greaterThan(.999)
  wall.colorNode=ours.select(shade,wall.colorNode!)
  // Warm lamps in the pavement of Calle Sucre light the tower and the long wall from below.
  // The front only gets what comes round the corner, and its doorway a little of its own.
  const p=positionWorld,n=normalWorldGeometry,up=metres.y.max(0)
  const beam=p.z.sub(stand.z).div(5.6).fract().sub(.5).abs().mul(5.6),pool=beam.div(up.mul(.4).add(.7)).pow(2).negate().exp().mul(.75).add(.25)
  const outside=p.x.smoothstep(stand.x-11.5,stand.x-11.2).oneMinus()
  const sucre=n.x.negate().smoothstep(.2,.8).mul(outside).mul(pool).mul(up.mul(-.15).exp())
  const corner=n.z.negate().smoothstep(-.2,.8).mul(p.x.smoothstep(stand.x-12,stand.x+2).oneMinus().mul(.4).add(.13)).mul(up.mul(-.13).exp())
  const wash=shade.mul(vec3(1,.55,.2)).mul(sucre.mul(1.3).add(corner)).mul(open).mul(fixtures)
  wall.emissiveNode=vec3(wall.emissiveNode!).add(ours.select(wash,vec3(0,0,0)))
  return wall
}
export type ChurchOptions={
  /** Ground height in plaza metres. The church stands level with the ground at its door and its foot follows the ground. */
  height?:Height,
  /** Leave out the pillars, low wall and railing of the forecourt with false. */
  forecourt?:boolean,
}
/** One mesh in one draw, in plaza metres. */
export function church(source:MeshStandardMaterial,{height=()=>0,forecourt=true}:ChurchOptions={}){
  const material=source.clone()
  material.vertexColors=true
  const spots=new Map<string,Matrix4[]>()
  for(const [name,x,y,z,a,b,c] of data.places as [string,number,number,number,number,number,number][]){
    const list=spots.get(name)??[];spots.set(name,list)
    list.push(new Matrix4().makeScale(a,b,c).setPosition(x,y,z))
  }
  const level=height(stand.x,stand.z)
  const pieces=Object.entries(data.parts as Record<string,Part>).filter(([name])=>forecourt||!name.startsWith('yard-')).flatMap(([name,part])=>
    (spots.get(name)??[new Matrix4()]).map(at=>{
      // A mirrored half needs its corners in the other order.
      const flip=at.determinant()<0,corner=(i:number)=>flip&&i%3?i+(i%3===1?1:-1):i
      const index=flip?part.index.map((_,i,all)=>all[corner(i)]!):part.index
      const indexed=new BufferGeometry()
      indexed.setAttribute('position',new BufferAttribute(Float32Array.from(part.position,v=>v/1000),3)).setIndex(index).applyMatrix4(at)
      const q=indexed.getAttribute('position')
      // The lowest corners reach 15 cm into the ground wherever it lies.
      for(let i=0;i<q.count;i++)if(q.getY(i)<-.1)q.setY(i,height(stand.x-q.getX(i),stand.z-q.getZ(i))-level-.15)
      if(part.smooth)indexed.computeVertexNormals()
      const flat=indexed.toNonIndexed()
      if(!part.smooth)flat.computeVertexNormals()
      const [tint,course,dirt,pale,cut]=tints[part.material as Finish],color=new Color(tint).multiplyScalar(255)
      const p=flat.getAttribute('position'),n=flat.getAttribute('normal'),count=p.count
      const rgba=new Uint8Array(count*4),info=new Uint8Array(count*4),uvs=new Float32Array(count*2),joined=cut===stone
      for(let i=0;i<count;i++){
        rgba.set([color.r,color.g,color.b,part.open?(part.open.charCodeAt(corner(i))-40)*5.1:255].map(Math.round),i*4)
        info.set([joined?dirt*255:255,joined?pale*255:255,course,cut],i*4)
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        if(part.material==='net'){
          // The three corners of a triangle share one side of the seam.
          const k=i-i%3,cx=at.elements[12]!,cz=at.elements[14]!
          const mid=Math.atan2(p.getX(k)+p.getX(k+1)+p.getX(k+2)-3*cx,p.getZ(k)+p.getZ(k+1)+p.getZ(k+2)-3*cz)
          let a=Math.atan2(x-cx,z-cz)
          while(a-mid>Math.PI)a-=2*Math.PI
          while(mid-a>Math.PI)a+=2*Math.PI
          uvs.set([a*28/(2*Math.PI)/3,(y-20.1)/.36/3],i*2)
        }else{
          const level=Math.abs(n.getY(i))>.75,side=Math.abs(n.getX(i))>Math.abs(n.getZ(i))
          uvs.set([(side&&!level?z:x)/3,(level?z:y)/3],i*2)
        }
      }
      return flat.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true)).setAttribute('uv',new Float32BufferAttribute(uvs,2))
    }))
  // Corners that agree in place, normal, colour and joints are stored once.
  const all=mergeVertices(mergeGeometries(pieces)!).applyMatrix4(new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,level,stand.z))
  const mesh=new Mesh(all,masonry(material))
  mesh.name='Templo de San Agustín'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
