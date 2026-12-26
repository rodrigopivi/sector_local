// CORE_40. One copy of each repeated part of a house, drawn in many places.
//
// Every part is cut into pieces of at most six quads, kept once in a small
// texture. A second one holds 32 bytes for each copy of a part: where it stands,
// which way it faces, how it is stretched and its colour. A street then lists
// four bytes for each piece it shows. The graphics card puts the piece in place,
// with the same sums as streetBatch, so one draw covers every part of a street
// however many kinds there are.
//
// DCC_26. A part may have a simple version. Each house shows the full one only
// while the player is close, and nothing small from afar.
import {Box3,BoxGeometry,BufferAttribute,DataTexture,FloatType,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,NearestFilter,
  RGBAFormat,RGFormat,Sphere,Vector3,type Material,type Camera} from 'three/webgpu'
import {Fn,attribute,float,int,ivec2,normalLocal,positionGeometry,select,textureLoad,uint,varying,vec2,vec3,vec4} from 'three/tsl'

/** A part modelled in Blender (DCC_14): local metres, x along the wall, y up, z out. */
export type Form={position:readonly number[],normal:readonly number[],index:readonly number[],
  /** Light and dark of each corner, 0 to 1. */ shade?:readonly number[],/** The same part for a street seen from further away. */ simple?:Form}
/** How streetBatch works out the picture coordinates and the shading of a part. */
export const ways={form:0,box:1,relief:2} as const
type Way=typeof ways[keyof typeof ways]

/** ?parts=baked keeps a copy in every house, for comparison. */
export const sharedParts=(search=typeof location==='undefined'?'':location.search)=>new URLSearchParams(search).get('parts')!=='baked'

/** Metres from a house. Up to `near` it shows full parts, beyond `from` nothing smaller than `least` in every direction.
 * `slack` keeps a house from changing back and forth.
 * CORE_43. At 12 m the change was seen while walking: flat bars of the simple grilles vanish along the street.
 * Riding, it was still seen at 50 m. detailFor sets the distance for each quality. */
export const far={near:50,from:80,least:.25,slack:1.5}
/** For comparison: ?detail=full never changes, ?detail=simple shows no full part, ?detail=12 changes at 12 m. */
export function detailLimits(search:string){
  const asked=new URLSearchParams(search).get('detail'),metres=Number(asked)
  if(asked==='full')return {near:Infinity,from:Infinity}
  if(asked==='simple')return {near:-1,from:80}
  return asked&&metres>0?{near:metres,from:Math.max(80,metres+30)}:{}
}
const asked=typeof location==='undefined'?{}:detailLimits(location.search)
Object.assign(far,asked)
/** Full parts to 120 m on a good computer, less where drawing costs more. ?detail= wins. */
export function detailFor(tier:'low'|'medium'|'high',touch:boolean){
  const near=touch||tier==='low'?30:tier==='medium'?50:120
  Object.assign(far,{near,from:Math.max(80,near+30)},asked)
}

const quads=6,corners=quads*4,texels=corners*2,width=1024
/** Room for 1,134 pieces. The parts of DCC_06, DCC_14 and DCC_15 take 1,076 if all are used. */
const height=54,perRow=Math.floor(width/texels),room=perRow*height
const picture=(data:Float32Array,wide:number,high:number,format:typeof RGBAFormat|typeof RGFormat=RGBAFormat)=>{
  const t=new DataTexture(data,wide,high,format,FloatType)
  t.minFilter=t.magFilter=NearestFilter
  t.needsUpdate=true
  return t
}
const shelf=new Float32Array(width*height*4)
/** Two texels for each corner: place and shade, then normal. Whole pieces stay on one row. */
export const library=picture(shelf,width,height)
let used=0
type Entry={first:number,count:number,span:readonly number[][]}
const pieces=new Map<Form,Entry>(),kinds:{full:Entry,simple:Entry,most:readonly number[]}[]=[],known=new Map<Form,number>()

/** Two texels for each copy: place and colour, then size and finish, kind of shading and level. */
const stride=8,line=512,block=16
export const copies=picture(new Float32Array(line*stride*block),line*2,block)
/** The height of a doorstep and a direction, shared by the copies that have both. */
const levelsWide=128,levelsHigh=64
export const levels=picture(new Float32Array(levelsWide*levelsHigh*2),levelsWide,levelsHigh,RGFormat)
const levelOf=new Map<string,number>()
function levelled(up:number,angle:number){
  const key=up+' '+angle
  let i=levelOf.get(key)
  if(i===undefined){
    levelOf.set(key,i=levelOf.size)
    if(i>=levelsWide*levelsHigh)throw Error('Too many doorsteps for the table in houseParts.ts')
    ;(levels.image.data as Float32Array).set([up,angle],2*i)
    levels.needsUpdate=true
  }
  return i
}
/** One listed copy in plain numbers. Only tests ask: they have no other way to read what the graphics chip is given. */
export function copyAt(i:number){
  const d=copies.image.data as Float32Array,at=i*stride,[x,y,z,colour,wide,tall,deep,rest]=[...d.slice(at,at+stride)] as [number,number,number,number,number,number,number,number]
  const l=Math.floor(rest/1024),[up,angle]=[...(levels.image.data as Float32Array).slice(2*l,2*l+2)] as [number,number]
  return {x,y,z,up,wide,tall,deep,nx:Math.sin(angle),nz:Math.cos(angle),colour,cut:rest%256,way:Math.floor(rest/256)%4}
}
let stored=0
/** Add the copies of one street. The picture grows by whole blocks and goes to the card again. */
function store(list:readonly number[]){
  const first=stored,next=stored+list.length/stride,rows=Math.ceil(next/line)
  if(next>=1<<bits)throw Error('Too many copies of house parts for their number')
  if(rows>copies.image.height){
    const high=Math.ceil(rows/block)*block,data=new Float32Array(line*stride*high)
    data.set(copies.image.data as Float32Array)
    // Its size changes, so the card needs a new one.
    copies.dispose()
    copies.image={data,width:line*2,height:high}
  }
  const data=copies.image.data as Float32Array
  for(let i=0,to=first*stride;i<list.length;i++)data[to+i]=list[i]!
  copies.needsUpdate=true
  stored=next
  return first
}
/** Of the 32 bits of a listed piece, how many number its copy. */
const bits=19

/** Pair the triangles that share an edge. The diagonal stays where it was, so shading does not change. */
export function paired(index:readonly number[]){
  const triangles=Array.from({length:index.length/3},(_,i)=>index.slice(3*i,3*i+3)),edge=new Map<string,number>()
  for(const [i,t] of triangles.entries())for(let k=0;k<3;k++)edge.set(t[k]+' '+t[(k+1)%3],i)
  const done=new Set<number>(),out:number[][]=[]
  for(const [i,t] of triangles.entries()){
    if(done.has(i))continue
    done.add(i)
    let quad=[t[0]!,t[1]!,t[2]!,t[2]!]
    for(let k=0;k<3;k++){
      const a=t[k]!,b=t[(k+1)%3]!,c=t[(k+2)%3]!,j=edge.get(a+' '+c)
      // Our edge runs from c to a, the neighbour's from a to c.
      if(j===undefined||done.has(j))continue
      done.add(j)
      quad=[a,b,c,triangles[j]!.find(v=>v!==a&&v!==c)!]
      break
    }
    out.push(quad)
  }
  return out
}
/** Put a part on the shelf the first time it is asked for. */
export function shelve(part:Form){
  const old=pieces.get(part)
  if(old)return old
  const list=paired(part.index),count=Math.ceil(list.length/quads),first=used
  if(first+count>room)throw Error('The shelf of house parts is full. Raise its height in houseParts.ts')
  for(let q=0;q<count*quads;q++)for(let k=0;k<4;k++){
    // Quads left over in the last piece shrink to a point.
    const v=list[q]?.[k]??list[0]![0]!,piece=first+Math.floor(q/quads)
    const to=4*(Math.floor(piece/perRow)*width+piece%perRow*texels+2*(q%quads*4+k))
    for(let a=0;a<3;a++){shelf[to+a]=part.position[3*v+a]!;shelf[to+4+a]=part.normal[3*v+a]!}
    shelf[to+3]=part.shade?.[v]??1
  }
  used+=count
  library.needsUpdate=true
  const span=Array.from({length:count},(_,i)=>{
    const all=list.slice(i*quads,i*quads+quads).flat()
    return [0,1,2].map(a=>{const v=all.map(c=>part.position[3*c+a]!);return Math.max(...v)-Math.min(...v)})
  })
  const entry={first,count,span}
  pieces.set(part,entry)
  return entry
}
const solid=new BoxGeometry()
/** A box one metre each way about its middle. */
export const cube:Form={position:[...solid.attributes.position!.array],normal:[...solid.attributes.normal!.array],index:[...solid.index!.array]}

// The corners of one piece, shared by every street. Only x is read: the number of the corner.
const corner=new BufferAttribute(new Float32Array(corners*3).map((_,i)=>i%3?0:i/3),3)
const up=new BufferAttribute(new Int8Array(corners*4).map((_,i)=>i%4===1?127:0),4,true)
const triangles6=new BufferAttribute(new Uint16Array(quads*6).map((_,i)=>4*Math.floor(i/6)+[0,1,2,0,2,3][i%6]!),1)

/** The number of a part, for the copies. */
function kindOf(part:Form){
  let kind=known.get(part)
  if(kind===undefined){
    const full=shelve(part),simple=part.simple?shelve(part.simple):full
    const most=[0,1,2].map(a=>part.position.reduce((m,v,i)=>i%3===a?Math.max(m,Math.abs(v)):m,0))
    kinds.push({full,simple,most})
    known.set(part,kind=kinds.length-1)
  }
  return kind
}
/** One house: its copies, where it stands and what it shows. 0 full, 1 simple, 2 simple without small pieces. */
type Group={from:number,to:number,box:Box3,shows:0|1|2}

/** One for each street that shows shared parts. */
const streets:((eye:Vector3)=>void)[]=[]
const viewpoint=new Vector3()
/** Choose what every house shows from the player's camera. CORE_57: call it before anything of the picture is drawn, also
 * before the shadows. Three r180 sends a list once in each pass. One that changed after its street was drawn there came a
 * frame late, and the last houses of the street lost pieces for that frame. */
export function chooseParts(camera:Camera){
  viewpoint.setFromMatrixPosition(camera.matrixWorld)
  for(const choose of streets)choose(viewpoint)
}
/** What each house of one street shows. Kept apart from the builder, whose long lists would otherwise stay in memory with the mesh. */
function chosen(mesh:Mesh<InstancedBufferGeometry>,groups:readonly Group[],start:number,kindsHere:Uint16Array){
  const list=mesh.geometry.getAttribute('partIndex') as InstancedBufferAttribute
  const fill=()=>{
    const data=copies.image.data as Float32Array,to=list.array as Uint32Array
    let n=0
    for(const {from,to:end,shows} of groups)for(let c=from;c<end;c++){
      const at=c*stride,kind=kinds[kindsHere[c-start]!]!,{first,count,span}=shows?kind.simple:kind.full
      for(let i=0;i<count;i++){
        if(shows===2){
          const s=span[i]!
          if(s[0]!*data[at+4]!<far.least&&s[1]!*data[at+5]!<far.least&&s[2]!*data[at+6]!<far.least)continue
        }
        to[n++]=(first+i)*2**bits+c
      }
    }
    mesh.geometry.instanceCount=n
    list.clearUpdateRanges()
    list.addUpdateRange(0,n)
    list.needsUpdate=true
  }
  fill()
  streets.push(eye=>{
    let changed=false
    for(const g of groups){
      const d=g.box.distanceToPoint(eye),limit=(edge:number,out:boolean)=>out?edge-far.slack:edge
      const shows=d>limit(far.from,g.shows===2)?2:d>limit(far.near,g.shows>0)?1:0
      if(shows!==g.shows){g.shows=shows;changed=true}
    }
    if(changed)fill()
  })
}

export type Parts=ReturnType<typeof houseParts>
/** What one street shows of the shared parts. */
export function houseParts(){
  const list:number[]=[],ends:number[]=[],angles:number[]=[],kind:number[]=[]
  const ups:number[]=[]
  let lifted=0
  return {
    /** Place a part. Colours are linear, 0 to 1. `cut` is the fourth finish byte of streetBatch. */
    place(part:Form,x:number,y:number,z:number,nx:number,nz:number,wide:number,tall:number,deep:number,r:number,g:number,b:number,cut:number,way:Way){
      const byte=(v:number)=>Math.max(0,Math.min(255,Math.round(v*255)))
      list.push(x,y,z,byte(r)*65536+byte(g)*256+byte(b),wide,tall,deep,cut+256*way)
      angles.push(Math.atan2(nx,nz));kind.push(kindOf(part))
    },
    /** Raise what was placed since the last call, as the baked houses are raised to their doorstep. It is one house. */
    lift(level:number){
      if(lifted<angles.length)ends.push(angles.length)
      for(;lifted<angles.length;lifted++){ups[lifted]=level;list[lifted*stride+7]!+=1024*levelled(level,angles[lifted]!)}
    },
    get count(){return angles.length},
    mesh(material:Material){
      if(lifted<angles.length)this.lift(0)
      const g=new InstancedBufferGeometry(),first=store(list),box=new Box3(),spot=new Vector3()
      const groups=ends.map((to,i):Group=>{
        const from=i?ends[i-1]!:0,own=new Box3()
        for(let c=from;c<to;c++){
          const [x,y,z,,wide,tall,deep]=list.slice(c*stride,c*stride+stride) as [number,number,number,number,number,number,number]
          const {most}=kinds[kind[c]!]!,level=ups[c]!,flat=Math.hypot(most[0]!*wide,most[2]!*deep),high=most[1]!*tall
          for(const k of [-1,1])own.expandByPoint(spot.set(x+k*flat,y+level+k*high,z+k*flat))
        }
        box.union(own)
        return {from:first+from,to:first+to,box:own,shows:1}
      })
      const pieces=kind.reduce((sum,v)=>sum+Math.max(kinds[v]!.full.count,kinds[v]!.simple.count),0)
      g.setAttribute('position',corner);g.setAttribute('normal',up);g.setIndex(triangles6)
      g.setAttribute('partIndex',new InstancedBufferAttribute(new Uint32Array(pieces),1))
      g.boundingBox=box
      g.boundingSphere=box.getBoundingSphere(new Sphere())
      const mesh=new Mesh(g,material)
      chosen(mesh,groups,first,new Uint16Array(kind))
      return mesh
    },
  }
}

/** The sums of streetBatch, for the vertex shader. */
export function partNodes(){
  const code=attribute('partIndex','uint'),copy=int(code.bitAnd(uint(2**bits-1))),piece=int(code.shiftRight(uint(bits)))
  const copyRow=copy.div(line),from=copy.sub(copyRow.mul(line)).mul(2)
  const at=textureLoad(copies,ivec2(from,copyRow)),size=textureLoad(copies,ivec2(from.add(1),copyRow))
  const colour=int(at.w),rest=int(size.w),levelAt=rest.div(1024),levelRow=levelAt.div(levelsWide)
  const stand=textureLoad(levels,ivec2(levelAt.sub(levelRow.mul(levelsWide)),levelRow))
  const finish=rest.sub(levelAt.mul(1024)),way=finish.div(256),cut=float(finish.sub(way.mul(256)))
  const red=colour.div(65536),green=colour.div(256).sub(red.mul(256)),blue=colour.sub(colour.div(256).mul(256))
  const row=piece.div(perRow)
  const cell=piece.sub(row.mul(perRow)).mul(texels).add(int(positionGeometry.x.round()).mul(2))
  const corner=textureLoad(library,ivec2(cell,row)),p=corner.xyz.mul(size.xyz)
  const n=textureLoad(library,ivec2(cell.add(1),row)).xyz.div(size.xyz).normalize()
  const nx=stand.y.sin(),nz=stand.y.cos()
  const x=at.x.add(p.x.mul(nz)).add(p.z.mul(nx)),y=at.y.add(p.y),z=at.z.sub(p.x.mul(nx)).add(p.z.mul(nz))
  const facing=vec3(n.x.mul(nz).add(n.z.mul(nx)),n.y,n.z.mul(nz).sub(n.x.mul(nx)))
  const box=way.equal(ways.box),level=n.y.abs().greaterThan(.8)
  // The stone picture is laid on in world metres, before the house is raised.
  const across=select(box.and(level),x,select(n.x.abs().greaterThan(n.z.abs()),p.z,p.x))
  const along=select(level,select(box,z,p.z),y)
  const shade=select(way.equal(ways.relief),
    select(n.z.lessThan(.9),n.y.mul(.5).add(.72),select(p.z.lessThan(.004),float(.8),float(1.1))),corner.w)
  return {
    position:Fn(()=>{
      normalLocal.assign(facing)
      return vec3(x,y.add(stand.x),z)
    })(),
    uv:varying(vec2(across.div(3).add(at.x.mul(.23)),along.div(3).add(at.z.mul(.13)))),
    // Baked colours are whole steps of 1/255.
    colour:varying(vec3(float(red),float(green),float(blue)).mul(shade).add(.5).floor().div(255).min(1)),
    // Nothing shared lies next to an opening, so the two distances stay open.
    finish:vec4(1,1,0,varying(cut.div(255))),
  }
}
export type PartNodes=ReturnType<typeof partNodes>
