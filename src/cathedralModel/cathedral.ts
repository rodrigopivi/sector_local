import {far} from '../houseParts'
import {BufferAttribute,BufferGeometry,Color,Group,InstancedMesh,Matrix4,Mesh,Quaternion,Vector3,type Camera,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {attribute,float,max,mix,modelWorldMatrixInverse,normalWorldGeometry,positionWorld,texture,uv,vec2,vec3,vec4} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {fixtures} from '../fixtureLight'
import {coursedStone} from '../streetFacade'
import data from './cathedral.json'
import file from './cathedral.bin?url'
import {loadShapes,type Named,type Parts} from './packed'

// DCC_09. The outside of the Cathedral, built in Blender after open photographs.
// Frame of the platform: x along the front, y up from the platform, z towards the square.
type Finish='wall'|'dressed'|'drum'|'carving'|'cream'|'creamcut'|'dark'|'iron'|'wood'|'base'|'roof'|'spire'|'copper'|'bronze'
/** Part, place in metres, scale, and degrees to the right seen from above. */
export type Place=[name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number]
export const named:Record<string,Named>=data.parts
export const places=data.places as Place[]
export const cathedralParts=()=>loadShapes(named,file)
const stone=255,joinery=128,metal=192
/** Tint, height of a course in centimetres, how dirty it gets, how strong its upright joints are, and the byte that tells the game's stone what it is. */
const tints:Record<Finish,readonly [number,number,number,number,number]>={
  wall:[0xd6d3cd,46,1,1,stone],dressed:[0xe6e3dc,0,.8,0,stone],drum:[0xe2dfd8,64,1,0,stone],carving:[0xece9e2,0,.6,0,stone],
  cream:[0xebeadf,0,.3,0,stone],creamcut:[0xf0efe5,0,.3,0,stone],dark:[0x15140f,0,0,0,stone],base:[0xa9a6a2,0,1,0,stone],
  roof:[0xb9b3a8,0,1,0,stone],spire:[0xd9dcd3,0,.35,0,stone],copper:[0x6f9d90,0,.5,0,stone],bronze:[0x64564b,0,.2,0,stone],
  iron:[0x1f2224,0,0,0,metal],wood:[0x70502f,0,0,0,joinery],
}
/** Courses, pits, damp and the lamps of the night, drawn in the shader. They cost no triangles. */
function masonry(source:MeshStandardMaterial){
  const wall=coursedStone(source),info=attribute('stoneFinish','vec4'),metres=uv().mul(3),dirt=info.x,upright=info.y
  const course=max(info.z.mul(2.55),.05),coursed=info.z.greaterThan(.02).select(1,0),row=metres.y.div(course),line=row.floor()
  const pick=(u:Parameters<typeof vec2>[0],v:Parameters<typeof vec2>[1])=>texture(arcadeGrain,vec2(u,v).mul(vec2(7,13)).add(.5).div(256)).level(float(0)).r
  const long=course.mul(pick(line,17).mul(.7).add(1.15)),column=metres.x.div(long).add(line.mul(.37))
  const tone=pick(mix(float(3),column.floor(),upright),line),other=pick(line.add(31),column.floor())
  const grain=texture(arcadeGrain,metres.mul(.21)).r,cloud=texture(arcadeGrain,vec2(metres.x.mul(.021),metres.y.mul(.013))).r
  const beside=mix(float(9),column.sub(column.round()).abs().mul(long),upright)
  const gap=row.sub(row.round()).abs().mul(course).min(beside).add(grain.sub(.5).mul(.018)).max(0)
  const pixel=metres.x.fwidth().max(metres.y.fwidth()),width=max(pixel.mul(.8),.022)
  const seam=gap.smoothstep(width.mul(.4),width).oneMinus().mul(float(.022).div(width).pow(.6)),near=pixel.smoothstep(.14,.6).oneMinus()
  // Sillar is full of small holes.
  const pit=(size:number,few:number)=>{
    const cell=metres.div(size),at=cell.floor(),a=pick(at.x,at.y),b=a.mul(57.3).fract(),c=a.mul(131.7).fract()
    const from=cell.fract().sub(vec2(b,c).mul(.4).add(.3)).mul(vec2(1,1.35)).length(),reach=a.mul(311.1).fract().sub(few).max(0).mul(.55)
    return from.smoothstep(reach.mul(.55),reach.add(.001)).oneMinus().mul(reach.greaterThan(.03).select(1,0)).mul(pixel.smoothstep(size*.12,size*.5).oneMinus())
  }
  const pits=pit(.085,.45).max(pit(.04,.5)).mul(tone.mul(1.1).add(.25).min(1)).mul(.42).mul(dirt).mul(coursed)
  const local=modelWorldMatrixInverse.mul(vec4(positionWorld,1)).xyz,n=normalWorldGeometry
  const damp=local.y.sub(grain.mul(.7)).smoothstep(.2,1.9).oneMinus().mul(n.y.smoothstep(.5,.8).oneMinus())
  const blocks=mix(float(1),tone.sub(.5).mul(.27).add(1),near.mul(coursed)).mul(mix(float(1),mix(float(.6),float(1.16),upright),seam.mul(near).mul(coursed)))
  // Rain runs down from the ledges, and lichen darkens what looks up.
  const streak=texture(arcadeGrain,vec2(metres.x.mul(.11),metres.y.mul(.006))).r.smoothstep(.45,.95).mul(n.y.abs().smoothstep(.3,.6).oneMinus())
  const worn=mix(float(1),grain.mul(.22).add(.91).mul(cloud.mul(.2).add(.9)).mul(damp.mul(.34).oneMinus()).mul(streak.mul(.16).oneMinus()).mul(n.y.smoothstep(.4,.9).mul(.2).oneMinus()),dirt)
  const warm=mix(vec3(1,1,1),mix(vec3(.98,1,1.02),vec3(1.02,.995,.97),other),near.mul(coursed))
  const open=attribute('color','vec4').a
  const shade=vec3(source.color.r,source.color.g,source.color.b).mul(attribute('color','vec4').rgb).mul(blocks.mul(worn).mul(pits.oneMinus())).mul(warm).mul(open.mul(.45).add(.55))
  wall.aoNode=open.mul(.6).add(.4)
  const ours=info.w.greaterThan(.999)
  wall.colorNode=ours.select(shade,wall.colorNode!)
  // Night: warm lamps stand on the platform and on each cornice and light the storey above them.
  // Read from the open night photographs.
  const rise=(from:number,fall:number)=>local.y.sub(from).max(0).mul(-fall).exp().mul(local.y.greaterThan(from).select(1,0))
  const pool=local.x.div(4.3).fract().sub(.5).abs().mul(2).pow(2).mul(.75).add(.25)
  const front=local.z.greaterThan(-1).select(1,0).mul(n.y.smoothstep(.5,.9).oneMinus())
  // The second row stands on the middle cornice. The arches have no such ledge, and tall columns pass it, so it comes in softly.
  const ledge=local.y.smoothstep(9.6,10.7).mul(local.z.smoothstep(1.7,2).oneMinus())
  // Below the platform the light of the first row dies away towards the ground.
  const storeys=local.y.sub(.2).max(0).mul(-.3).exp().mul(local.y.smoothstep(-1.1,.35)).mul(local.y.smoothstep(8.2,9.8).oneMinus().max(local.z.smoothstep(1.7,2))).add(rise(9.7,.36).mul(ledge).mul(local.y.lessThan(16.8).select(1,0))).add(rise(16.9,.45).mul(.8))
  // Towers: amber lamps inside the belfry and the lantern, small white ones at the feet of their columns.
  // The drum between them gets little and the spire none.
  const q=local.xz.sub(vec2(local.x.lessThan(-1.4).select(-27.1,24.3),-3.2)),around=q.length(),inward=n.xz.dot(q.div(around.max(.1))).negate()
  const belfry=q.x.abs().max(q.y.abs()).lessThan(3.7).select(1,0).mul(local.y.greaterThan(17).select(1,0)).mul(local.y.lessThan(23).select(1,0))
  const lantern=around.lessThan(2.26).select(1,0).mul(local.y.greaterThan(32.3).select(1,0)).mul(local.y.lessThan(36.4).select(1,0))
  const within=belfry.add(lantern).mul(inward.smoothstep(-.35,.3)).mul(1.5)
  const about=around.smoothstep(6.4,7).oneMinus().mul(n.y.smoothstep(.5,.9).oneMinus())
  const feet=rise(18.2,.75).mul(.55).add(rise(24.8,.6).mul(.22)).add(rise(32.4,.95).mul(1.05)).mul(about).mul(local.y.smoothstep(37,37.6).oneMinus())
  const glow=vec3(1,.62,.3).mul(storeys.mul(pool).mul(front).mul(1.25)).add(vec3(1,.36,.04).mul(within)).add(vec3(1,.84,.64).mul(feet))
  wall.emissiveNode=vec3(wall.emissiveNode!).add(ours.select(shade.mul(glow).mul(open).mul(fixtures),vec3(0,0,0)))
  return wall
}
const at=new Vector3(),size=new Vector3(),turn=new Quaternion(),up=new Vector3(0,1,0)
export const matrix=([,x,y,z,sx,sy,sz,yaw]:Place)=>new Matrix4().compose(at.set(x,y,z),turn.setFromAxisAngle(up,yaw*Math.PI/180),size.set(sx,sy,sz))
/** Triangles of one part with 16-bit normals, colours in bytes and joints in metres. */
function shape(parts:Parts,name:string,where:Matrix4=new Matrix4()){
  const part=parts[name]!,flip=where.determinant()<0,corner=(i:number)=>flip&&i%3?i+(i%3===1?1:-1):i
  const indexed=new BufferGeometry()
  indexed.setAttribute('position',new BufferAttribute(Float32Array.from(part.position,v=>v/1000),3))
  if(part.open)indexed.setAttribute('open',new BufferAttribute(Float32Array.from(part.open,v=>v/50),1))
  indexed.setIndex(new BufferAttribute(part.index.map((_,i,all)=>all[corner(i)]!),1)).applyMatrix4(where)
  const flat=toCreasedNormals(indexed,.75),p=flat.getAttribute('position'),n=flat.getAttribute('normal'),open=flat.getAttribute('open'),count=p.count
  const [tint,course,dirt,upright,cut]=tints[part.material as Finish],color=new Color(tint).multiplyScalar(255),joined=cut===stone
  const rgba=new Uint8Array(count*4),info=new Uint8Array(count*4),uvs=new Float32Array(count*2),normals=new Int16Array(count*4)
  let level=false,side=false
  for(let i=0;i<count;i++){
    rgba.set([color.r,color.g,color.b,open?open.getX(i)*255:255].map(Math.round),i*4)
    info.set([joined?dirt*255:255,joined?upright*255:255,course,cut],i*4)
    normals.set([n.getX(i),n.getY(i),n.getZ(i)].map(v=>Math.round(v*32767)),i*4)
    // One direction for a whole triangle, or the courses would smear on round shafts.
    if(i%3===0){
      const facing=(k:0|1|2)=>Math.abs(n.getComponent(i,k)+n.getComponent(i+1,k)+n.getComponent(i+2,k))
      level=facing(1)>2.25;side=facing(0)>facing(2)
    }
    uvs.set([(side&&!level?p.getZ(i):p.getX(i))/3,(level?p.getZ(i):p.getY(i))/3],i*2)
  }
  flat.deleteAttribute('open')
  return flat.setAttribute('normal',new BufferAttribute(normals,4,true)).setAttribute('color',new BufferAttribute(rgba,4,true)).setAttribute('stoneFinish',new BufferAttribute(info,4,true)).setAttribute('uv',new BufferAttribute(uvs,2))
}
/** Parts drawn as shared copies: name and how far away they are still drawn, in metres. All others join one mesh, which saves draws. */
export const shared:Readonly<Record<string,number>>={capital:Infinity,'capital-small':Infinity,'column-low':Infinity,'column-high':Infinity,'column-belfry':Infinity,dentil:110,rail:Infinity}
/** Beyond this distance from the front the great capitals are drawn in the lighter shape. */
export const capitalReach=80
/** The whole outside, standing on the platform at the origin. It holds no nave. */
export function cathedralModel(source:MeshStandardMaterial,parts:Parts){
  const root=new Group(),stoneOf=source.clone()
  root.name='Basílica Catedral de Arequipa'
  stoneOf.vertexColors=true
  const material=masonry(stoneOf),spots=new Map<string,Place[]>()
  for(const place of places){const list=spots.get(place[0])??[];spots.set(place[0],list);list.push(place)}
  const single=Object.keys(parts).filter(name=>!(name in shared)).flatMap(name=>spots.has(name)?spots.get(name)!.map(p=>shape(parts,name,matrix(p))):[shape(parts,name)])
  const add=(mesh:Mesh)=>{mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)}
  add(new Mesh(mergeVertices(mergeGeometries(single)!),material))
  const fading:{mesh:Mesh,reach:number}[]=[]
  for(const [name,reach] of Object.entries(shared)){
    const list=spots.get(name)
    if(!list)continue
    const mesh=new InstancedMesh(mergeVertices(shape(parts,name)),material,list.length)
    mesh.name=name
    list.forEach((place,i)=>mesh.setMatrixAt(i,matrix(place)))
    mesh.computeBoundingSphere()
    add(mesh)
    if(reach<Infinity){mesh.castShadow=false;fading.push({mesh,reach})}
  }
  // From afar the great capitals borrow the lighter shape of the small ones, at no extra memory.
  const close=root.getObjectByName('capital') as InstancedMesh,plain=root.getObjectByName('capital-small') as InstancedMesh
  const distant=new InstancedMesh(plain.geometry,material,close.count)
  distant.instanceMatrix=close.instanceMatrix
  distant.name='capital-far'
  distant.visible=false
  distant.boundingSphere=close.boundingSphere
  add(distant)
  const eye=new Vector3()
  /** Dentils narrower than a pixel only flicker, so they rest from afar. */
  const all=far.near===Infinity,none=far.near<0
  function updateDetail(camera:Camera){
    root.worldToLocal(eye.copy(camera.position))
    for(const {mesh,reach} of fading)mesh.visible=all||!none&&Math.abs(eye.z)<reach
    distant.visible=none||!all&&Math.abs(eye.z)>capitalReach
    close.visible=!distant.visible
  }
  return {root,updateDetail}
}
