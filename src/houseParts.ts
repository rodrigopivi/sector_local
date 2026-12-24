// CORE_40. One copy of each repeated part of a house, drawn in many places.
//
// Every part is cut into pieces of at most six quads, kept once in a small
// texture. A street then holds 44 bytes for each piece it shows: where it
// stands, which way it faces, how it is stretched and its colour. The graphics
// card puts the piece in place, with the same sums as streetBatch, so one draw
// covers every part of a street however many kinds there are.
import {Box3,BoxGeometry,BufferAttribute,DataTexture,FloatType,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,NearestFilter,
  RGBAFormat,Sphere,Vector3,type Material,type PerspectiveCamera} from 'three/webgpu'
import {Fn,attribute,float,int,ivec2,normalLocal,positionGeometry,select,textureLoad,varying,vec2,vec3,vec4} from 'three/tsl'

/** A part modelled in Blender (DCC_14): local metres, x along the wall, y up, z out. */
export type Form={position:readonly number[],normal:readonly number[],index:readonly number[]}
/** How streetBatch works out the picture coordinates and the shading of a part. */
export const ways={form:0,box:1,relief:2} as const
type Way=typeof ways[keyof typeof ways]

/** ?parts=baked keeps a copy in every house, for comparison. */
export const sharedParts=(search=typeof location==='undefined'?'':location.search)=>new URLSearchParams(search).get('parts')!=='baked'

/** Metres from a street beyond which it leaves out what is smaller than `least` in every direction. */
export const far={from:70,least:.25}

const quads=6,corners=quads*4,texels=corners*2,width=1024
/** Room for 672 pieces. The two kits of DCC_14 and DCC_15 take 134 and the box one. */
const height=32,room=Math.floor(width/texels)*height
const shelf=new Float32Array(width*height*4)
/** Two texels for each corner: place and normal. Whole pieces stay on one row. */
export const library=new DataTexture(shelf,width,height,RGBAFormat,FloatType)
library.minFilter=library.magFilter=NearestFilter
library.needsUpdate=true
const perRow=Math.floor(width/texels)
let used=0
const pieces=new Map<Form,{first:number,count:number}>()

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
  const known=pieces.get(part)
  if(known)return known
  const list=paired(part.index),count=Math.ceil(list.length/quads),first=used
  if(first+count>room)throw Error('The shelf of house parts is full. Raise its height in houseParts.ts')
  for(let q=0;q<count*quads;q++)for(let k=0;k<4;k++){
    // Quads left over in the last piece shrink to a point.
    const v=list[q]?.[k]??list[0]![0]!,piece=first+Math.floor(q/quads)
    const to=4*(Math.floor(piece/perRow)*width+piece%perRow*texels+2*(q%quads*4+k))
    for(let a=0;a<3;a++){shelf[to+a]=part.position[3*v+a]!;shelf[to+4+a]=part.normal[3*v+a]!}
  }
  used+=count
  library.needsUpdate=true
  const entry={first,count}
  pieces.set(part,entry)
  return entry
}
const block=new BoxGeometry()
/** A box one metre each way about its middle. */
export const cube:Form={position:[...block.attributes.position!.array],normal:[...block.attributes.normal!.array],index:[...block.index!.array]}

// The corners of one piece, shared by every street. Only x is read: the number of the corner.
const corner=new BufferAttribute(new Float32Array(corners*3).map((_,i)=>i%3?0:i/3),3)
const up=new BufferAttribute(new Int8Array(corners*4).map((_,i)=>i%4===1?127:0),4,true)
const triangles6=new BufferAttribute(new Uint16Array(quads*6).map((_,i)=>4*Math.floor(i/6)+[0,1,2,0,2,3][i%6]!),1)

/** Show fewer parts from afar. Kept apart from the builder, whose long lists would otherwise stay in memory with the mesh. */
function thinned(mesh:Mesh<InstancedBufferGeometry>,box:Box3,all:number,few:number){
  const eye=new Vector3()
  // The sun looks from its own camera and keeps the choice made for the player.
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    if((camera as PerspectiveCamera).isPerspectiveCamera)
      mesh.geometry.instanceCount=box.distanceToPoint(eye.setFromMatrixPosition(camera.matrixWorld))>far.from?few:all
  }
}

export type Parts=ReturnType<typeof houseParts>
/** What one street shows of the shared parts. */
export function houseParts(){
  const at:number[]=[],size:number[]=[],turn:number[]=[],look:number[]=[]
  let lifted=0
  return {
    /** Place a part. Colours are linear, 0 to 1. `cut` is the fourth finish byte of streetBatch. */
    place(part:Form,x:number,y:number,z:number,nx:number,nz:number,wide:number,tall:number,deep:number,r:number,g:number,b:number,cut:number,way:Way){
      const {first,count}=shelve(part)
      for(let i=0;i<count;i++){
        at.push(x,y,z,0);size.push(wide,tall,deep)
        turn.push(Math.round(nx*32767),Math.round(nz*32767),cut,way)
        look.push(Math.round(r*65535),Math.round(g*65535),Math.round(b*65535),first+i)
      }
    },
    /** Raise what was placed since the last call, as the baked houses are raised to their doorstep. */
    lift(level:number){
      for(;lifted<at.length;lifted+=4)at[lifted+3]=level
    },
    get count(){return at.length/4},
    mesh(material:Material){
      const g=new InstancedBufferGeometry(),n=at.length/4,box=new Box3(),spot=new Vector3()
      const extent=new Map([...pieces].flatMap(([part,{first,count}])=>{
        const most=[0,1,2].map(a=>part.position.reduce((m,v,i)=>i%3===a?Math.max(m,Math.abs(v)):m,0))
        const span=[0,1,2].map(a=>{const v=part.position.filter((_,i)=>i%3===a);return v.reduce((m,x)=>Math.max(m,x),-Infinity)-v.reduce((m,x)=>Math.min(m,x),Infinity)})
        return Array.from({length:count},(_,i)=>[first+i,{most,span}] as const)
      }))
      // What still shows from afar comes first, so a shorter list is the simpler version.
      const large:number[]=[],small:number[]=[]
      for(let i=0;i<n;i++){
        const {most,span}=extent.get(look[4*i+3]!)!,stretch=[0,1,2].map(a=>size[3*i+a]!)
        ;(span.some((v,a)=>v*stretch[a]!>=far.least)?large:small).push(i)
        const flat=Math.hypot(most[0]!*stretch[0]!,most[2]!*stretch[2]!),tall=most[1]!*stretch[1]!,y=at[4*i+1]!+at[4*i+3]!
        for(const k of [-1,1])box.expandByPoint(spot.set(at[4*i]!+k*flat,y+k*tall,at[4*i+2]!+k*flat))
      }
      const order=[...large,...small],pick=(from:readonly number[],wide:number)=>order.flatMap(i=>from.slice(wide*i,wide*i+wide))
      g.setAttribute('position',corner);g.setAttribute('normal',up);g.setIndex(triangles6)
      g.setAttribute('partAt',new InstancedBufferAttribute(new Float32Array(pick(at,4)),4))
      g.setAttribute('partSize',new InstancedBufferAttribute(new Float32Array(pick(size,3)),3))
      g.setAttribute('partTurn',new InstancedBufferAttribute(new Int16Array(pick(turn,4)),4,true))
      g.setAttribute('partLook',new InstancedBufferAttribute(new Uint16Array(pick(look,4)),4,true))
      g.instanceCount=n
      g.boundingBox=box
      g.boundingSphere=box.getBoundingSphere(new Sphere())
      const mesh=new Mesh(g,material)
      thinned(mesh,box,n,large.length)
      return mesh
    },
  }
}

/** The sums of streetBatch, for the vertex shader. */
export function partNodes(){
  const at=attribute('partAt','vec4'),size=attribute('partSize','vec3')
  const turn=attribute('partTurn','vec4'),look=attribute('partLook','vec4')
  const code=turn.zw.mul(32767).round(),way=code.y
  const piece=int(look.w.mul(65535).round()),row=piece.div(perRow)
  const cell=piece.sub(row.mul(perRow)).mul(texels).add(int(positionGeometry.x.round()).mul(2))
  const p=textureLoad(library,ivec2(cell,row)).xyz.mul(size)
  const n=textureLoad(library,ivec2(cell.add(1),row)).xyz.div(size).normalize()
  const nx=turn.x,nz=turn.y
  const x=at.x.add(p.x.mul(nz)).add(p.z.mul(nx)),y=at.y.add(p.y),z=at.z.sub(p.x.mul(nx)).add(p.z.mul(nz))
  const facing=vec3(n.x.mul(nz).add(n.z.mul(nx)),n.y,n.z.mul(nz).sub(n.x.mul(nx)))
  const box=way.equal(ways.box),level=n.y.abs().greaterThan(.8)
  // The stone picture is laid on in world metres, before the house is raised.
  const across=select(box.and(level),x,select(n.x.abs().greaterThan(n.z.abs()),p.z,p.x))
  const along=select(level,select(box,z,p.z),y)
  const shade=select(way.equal(ways.relief),
    select(n.z.lessThan(.9),n.y.mul(.5).add(.72),select(p.z.lessThan(.004),float(.8),float(1.1))),float(1))
  return {
    position:Fn(()=>{
      normalLocal.assign(facing)
      return vec3(x,y.add(at.w),z)
    })(),
    uv:varying(vec2(across.div(3).add(at.x.mul(.23)),along.div(3).add(at.z.mul(.13)))),
    // Baked colours are whole steps of 1/255.
    colour:varying(look.xyz.mul(shade).mul(255).add(.5).floor().div(255).min(1)),
    // Nothing shared lies next to an opening, so the two distances stay open.
    finish:vec4(1,1,0,varying(code.x.div(255))),
  }
}
export type PartNodes=ReturnType<typeof partNodes>
