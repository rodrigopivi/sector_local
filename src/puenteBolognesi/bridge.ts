import {BufferAttribute,BufferGeometry,Color,Float32BufferAttribute,Group,InstancedMesh,Matrix4,Mesh,Uint8BufferAttribute,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,max,mix,texture,uv,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {coursedStone} from '../streetFacade'
import data from './bridge.json'

// DCC_24. The Puente Bolognesi, built in Blender from references/puente-bolognesi.
// s runs east along the bridge from the middle of arch 4, t across it to the
// south. Heights count from the road at the east end of the bridge.
type Part={material:string,smooth:boolean,position:number[],index:number[]}
type Place=[string,number,number,number,number,number,number]
export * from './place'
import {depth,openings,range,roadway,stand,toPlaza} from './place'
type Point=readonly [number,number]
const facts=data.facts
/** Feet of the lamps in plaza metres. y counts from the same zero as the levels. */
export const lamps=(data.places as Place[]).filter(p=>p[0]==='lamp-post').map(([,s,y,t])=>({...toPlaza(s,t),y}))

/** The byte that src/streetFacade.ts lights at night. */
const lantern=54
/** Tint, height of one course in bytes of a metre, and the byte that tells the game's stone what it is. */
const tints:Record<string,readonly [number,number,number]>={
  sillar:[0xa6a5a2,107,255],'sillar-plain':[0x979590,0,255],tower:[0xd3d0ca,97,255],vault:[0x9b9994,77,255],'brick-vault':[0x80655a,26,255],
  'brick-ring':[0x8c7f77,26,255],'brick-ring-outer':[0x8b8680,26,255],mortar:[0xc8c5bf,0,255],wedge:[0xa4a29e,0,255],'wedge-dark':[0x8d8b87,0,255],
  rubble:[0xa5a29b,0,255],concrete:[0xa09d97,0,255],slab:[0x7f8a8c,0,255],paving:[0x8a8985,0,255],
  iron:[0x2f4d49,0,192],handrail:[0x4a3930,0,192],glow:[0xffdda2,0,lantern],
}
/** Courses of dark stone in pale mortar that stay visible from the far bank. */
function masonry(stone:MeshStandardMaterial){
  const wall=coursedStone(stone),info=attribute('stoneFinish','vec4'),metres=uv().mul(3)
  const course=max(info.z,.05),row=metres.y.div(course),column=metres.x.div(course.mul(1.5)).add(row.floor().mul(.37))
  const tone=texture(arcadeGrain,vec2(column.floor(),row.floor()).mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  const grain=texture(arcadeGrain,metres.mul(.21)).r,damp=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.013))).r
  const gap=row.sub(row.round()).abs().mul(course).min(column.sub(column.round()).abs().mul(course).mul(1.5))
  // Half a joint, wider on large stones. Further away it covers a pixel and fades to match.
  const half=course.mul(.05).add(.002),pixel=metres.x.fwidth().max(metres.y.fwidth()),width=max(pixel.mul(.75),half)
  const seam=gap.add(grain.sub(.5).mul(.012)).smoothstep(width.mul(.6),width).oneMinus().mul(half.div(width))
  const near=pixel.smoothstep(.12,.5).oneMinus(),coursed=info.z.greaterThan(.05).select(1,0)
  const shade=mix(1,mix(tone.sub(.5).mul(.55).add(.94),1.38,seam),near.mul(coursed)).mul(grain.mul(.3).add(.85)).mul(damp.mul(.36).add(.82))
  wall.colorNode=info.w.greaterThan(.999).select(vec3(stone.color.r,stone.color.g,stone.color.b).mul(attribute('color','vec4').rgb).mul(shade),wall.colorNode!)
  return wall
}
/** Texture metres of one point, so that courses follow vaults, rings and round towers. */
function place(material:string,x:number,y:number,z:number,nx:number,ny:number,nz:number):Point{
  if(/vault|brick/.test(material)){
    const o=openings.reduce((a,b)=>Math.abs(x-(b.west+b.east)/2)<Math.abs(x-(a.west+a.east)/2)?b:a)
    const c=(o.west+o.east)/2,r=(o.east-o.west)/2,along=Math.atan2(y-o.spring,x-c)*r
    return material.startsWith('brick-ring')?[Math.hypot(x-c,y-o.spring),along]:[z,along]
  }
  if(material==='tower'){
    const [a,b,out]=facts.towers.reduce((p,q)=>Math.abs(x-(q[0]!+q[1]!)/2)<Math.abs(x-(p[0]!+p[1]!)/2)?q:p) as [number,number,number]
    const w=(b-a)/2,r=(w*w+out*out)/2/out
    return [Math.atan2(x-(a+b)/2,z-(depth+out-r))*r,y]
  }
  if(Math.abs(ny)>.7)return [x,z]
  return [Math.abs(nx)>Math.abs(nz)?z:x,y]
}
function piece({material,smooth,position,index}:Part){
  const indexed=new BufferGeometry()
  indexed.setAttribute('position',new BufferAttribute(Float32Array.from(position,v=>v/1000),3)).setIndex(index)
  if(smooth)indexed.computeVertexNormals()
  const g=indexed.toNonIndexed()
  if(!smooth)g.computeVertexNormals()
  const [tint,course,cut]=tints[material]!,color=new Color(tint).multiplyScalar(255)
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),rgba=new Uint8Array(p.count*4),info=new Uint8Array(p.count*4),uvs=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    rgba.set([color.r,color.g,color.b,255].map(Math.round),i*4);info.set([255,255,course,cut],i*4)
    const [u,v]=place(material,p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i))
    uvs.set([u/3,v/3],i*2)
  }
  g.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new Uint8BufferAttribute(info,4,true)).setAttribute('uv',new Float32BufferAttribute(uvs,2))
  return mergeVertices(g)
}
/** The bridge in the game's stone as one mesh, then the railing: one bay drawn many times.
 *  Road, sidewalks, river and banks are not part of it. `level` is the plaza height of the road at the east end. */
export function bridge(source:MeshStandardMaterial,level=0){
  const stone=source.clone()
  stone.vertexColors=true
  const finish=masonry(stone),parts=data.parts as Record<string,Part>,places=data.places as Place[]
  const world=new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,level,stand.z)
  const all=mergeGeometries(Object.entries(parts).filter(([name])=>name!=='bay').flatMap(([name,part])=>{
    const g=piece(part),at=places.filter(p=>p[0]===name)
    return at.length?at.map(([,x,y,z,a,b,c])=>g.clone().applyMatrix4(new Matrix4().makeScale(a,b,c).setPosition(x,y,z))):[g]
  }))!
  const body=new Mesh(all.applyMatrix4(world),finish)
  body.name='Puente Bolognesi · arcos'
  body.castShadow=body.receiveShadow=true
  // A bay leans with the slope of the road, so its bars stay upright.
  // WebGL 2 promises room for 256 of them in one draw, so the railing is split.
  const spans=data.bays as number[][],bar=piece(parts.bay!),group=new Group()
  group.name='Puente Bolognesi'
  group.add(body)
  for(let from=0;from<spans.length;from+=250){
    const some=spans.slice(from,from+250),rail=new InstancedMesh(bar,finish,some.length)
    some.forEach(([x0,y0,z0,x1,y1,z1],i)=>{
      const dx=x1!-x0!,dz=z1!-z0!,d=Math.hypot(dx,dz)
      rail.setMatrixAt(i,new Matrix4().set(dx/.3,0,-dz/d,x0!,(y1!-y0!)/.3,1,0,y0!,dz/.3,0,dx/d,z0!,0,0,0,1).premultiply(world))
    })
    rail.name='Puente Bolognesi · baranda'
    rail.receiveShadow=true
    rail.computeBoundingSphere()
    group.add(rail)
  }
  return group
}
