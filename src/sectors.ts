import {Box3,BufferAttribute,BufferGeometry,Mesh,type Object3D,type Scene,type WebGPURenderer} from 'three/webgpu'
import {blocks} from './blocks'

// GEO_09. Keeps the graphics memory of the streets within a budget. A street
// that has not been drawn for a while gives its buffers back, and gets them
// again a little at a time when the player heads there. The geometry itself and
// all collision stay in ordinary memory. A street that is drawn too early for
// that uploads at once, as on a first visit, so nothing can be missing.

// CORE_39. Every piece of the city takes part, and pieces the rules of
// blocks.ts hide go first: turning round cannot bring those back.

// Stable sector IDs, by the name of the piece in the scene. CORE_34 keeps the list in blocks.ts.
// The stone, glass and signs of one street belong together.
export const sectors:Readonly<Record<string,string>>=Object.fromEntries(blocks.map(b=>[b.name,b.sector??b.name.replace(/ (stone|glass|signs)$/,'')]))
export const rules={
  /** Seconds without being drawn before a part may be released. */ idle:8,
  /** Nothing this close to the player is released, in metres. */ near:45,
  /** Seconds of travel to look ahead, and the reach around that line. */ ahead:4,reach:30,
  /** Bytes to upload in one frame. One buffer always may. */ upload:1e6,
}
type Area={min:{x:number,z:number},max:{x:number,z:number}}
type Point={x:number,z:number}
export type Part={sector:string,box:Area,bytes:number,resident:boolean,drawn:number,/** The rules leave it out where the player stands. */ hidden?:boolean}

export const distance=({min,max}:Area,p:Point)=>
  Math.hypot(Math.max(min.x-p.x,0,p.x-max.x),Math.max(min.z-p.z,0,p.z-max.z))

/** What to release, hidden pieces and then the farthest first, and what to bring back, nearest first. */
export function plan<P extends Part>(parts:readonly P[],feet:Point,speed:Point,now:number,budget:number){
  const line=[0,.25,.5,.75,1].map(t=>({x:feet.x+speed.x*rules.ahead*t,z:feet.z+speed.z*rules.ahead*t}))
  const soon=(p:P)=>line.some(at=>distance(p.box,at)<rules.reach)
  const far=(a:P,b:P)=>distance(b.box,feet)-distance(a.box,feet)
  const load=parts.filter(p=>!p.resident&&soon(p)).sort((a,b)=>far(b,a))
  let total=0
  for(const p of parts)if(p.resident)total+=p.bytes
  // Make room for what is coming before it arrives.
  let wanted=total+load.reduce((sum,p)=>sum+p.bytes,0)
  const release:P[]=[]
  const first=(a:P,b:P)=>Number(!!b.hidden)-Number(!!a.hidden)||far(a,b)
  for(const p of parts.filter(p=>p.resident&&now-p.drawn>=rules.idle&&distance(p.box,feet)>rules.near&&!soon(p)).sort(first)){
    if(wanted<=budget)break
    release.push(p);wanted-=p.bytes
  }
  return {release,load,total}
}

type Buffers={has(a:BufferAttribute):boolean,delete(a:BufferAttribute):unknown,update(a:BufferAttribute,type:number):void}
type Street=Part&{geometry:BufferGeometry,meshes:Mesh[]}
const list=(g:BufferGeometry)=>Object.values(g.attributes) as BufferAttribute[]
const all=(g:BufferGeometry)=>g.index?[g.index,...list(g)]:list(g)

/** The same arrays under a new identity. Three r180 skips the upload of an
 * object that has not changed, even after its buffers are gone, so a released
 * geometry must come back as a different one. */
export function renewed(old:BufferGeometry){
  const next=new BufferGeometry()
  const same=(a:BufferAttribute)=>{
    const b=new BufferAttribute(a.array,a.itemSize,a.normalized)
    b.name=a.name;b.usage=a.usage;b.gpuType=a.gpuType
    return b
  }
  for(const [name,a] of Object.entries(old.attributes))next.setAttribute(name,same(a as BufferAttribute))
  if(old.index)next.setIndex(same(old.index))
  next.name=old.name;next.groups=old.groups;next.drawRange=old.drawRange;next.userData=old.userData
  next.boundingBox=old.boundingBox;next.boundingSphere=old.boundingSphere
  return next
}

type Backend={isWebGLBackend?:boolean,gl:WebGL2RenderingContext,vaoCache:Record<string,WebGLVertexArrayObject>
  state:{resetVertexState():void},get(a:BufferAttribute):{id?:number}}

/** WebGL 2 keeps a deleted buffer alive for as long as a vertex array refers to
 * it, and Three r180 never deletes its vertex arrays. Drop those of a release. */
export function dropVertexArrays(backend:Backend,ids:ReadonlySet<string>){
  if(!backend.isWebGLBackend||!ids.size)return
  backend.state.resetVertexState()
  for(const key of Object.keys(backend.vaoCache)){
    if(!key.split(':').some(id=>ids.has(id)))continue
    backend.gl.deleteVertexArray(backend.vaoCache[key]!)
    delete backend.vaoCache[key]
  }
}

/** The street geometry that nothing else in the scene shares. */
export function streetParts(scene:Object3D):Street[]{
  const users=new Map<BufferGeometry,Set<string|undefined>>(),owners=new Map<BufferAttribute,number>()
  const meshes=new Map<BufferGeometry,Mesh[]>()
  const visit=(o:Object3D,sector:string|undefined)=>{
    sector=sectors[o.name]??sector
    const g=(o as Mesh).geometry as BufferGeometry|undefined
    if(g?.attributes){
      if(!users.has(g)){users.set(g,new Set());meshes.set(g,[]);for(const a of all(g))owners.set(a,(owners.get(a)??0)+1)}
      const plain=o instanceof Mesh&&!(o as Mesh&{isInstancedMesh?:boolean,isSkinnedMesh?:boolean}).isInstancedMesh&&!(o as Mesh&{isSkinnedMesh?:boolean}).isSkinnedMesh
      users.get(g)!.add(plain?sector:undefined)
      meshes.get(g)!.push(o as Mesh)
    }
    for(const child of o.children)visit(child,sector)
  }
  visit(scene,undefined)
  scene.updateMatrixWorld()
  const parts:Street[]=[]
  for(const [geometry,use] of users){
    const [sector]=use,kept=all(geometry)
    if(use.size!==1||!sector||Object.keys(geometry.morphAttributes).length)continue
    if(kept.some(a=>!(a instanceof BufferAttribute)||(a as {isInstancedBufferAttribute?:boolean}).isInstancedBufferAttribute||owners.get(a)!==1))continue
    const box=new Box3()
    for(const mesh of meshes.get(geometry)!)box.expandByObject(mesh)
    parts.push({sector,box,geometry,meshes:meshes.get(geometry)!,resident:false,drawn:-Infinity,
      bytes:kept.reduce((sum,a)=>sum+a.array.byteLength,0)})
  }
  return parts
}

export function streamSectors(renderer:WebGPURenderer,scene:Scene,budget:number,report:(text:string)=>void=()=>{}){
  const buffers=(renderer as unknown as {_attributes?:Buffers})._attributes
  if(!buffers?.has||!buffers.delete||!buffers.update)throw Error('This renderer keeps its buffers elsewhere')
  const backend=renderer.backend as unknown as Backend
  if(backend.isWebGLBackend&&(!backend.vaoCache||!backend.state?.resetVertexState))throw Error('This renderer keeps its vertex arrays elsewhere')
  let parts=streetParts(scene),now=0,next=0,last:Point|undefined,queue:Street[]=[]
  let released=0,loaded=0,peak=0
  const speed={x:0,z:0}
  for(const part of parts)for(const mesh of part.meshes){
    const before=mesh.onBeforeRender
    mesh.onBeforeRender=function(...args){part.drawn=now;before.apply(this,args)}
  }
  const shown=(o:Object3D|null):boolean=>!o||(o.visible&&shown(o.parent))
  // WebGL 2 never uploads what a material does not read, so part of it counts.
  const held=(p:Street)=>all(p.geometry).reduce((sum,a)=>sum+(buffers.has(a)?a.array.byteLength:0),0)
  function release(part:Street){
    const old=part.geometry
    part.geometry=renewed(old)
    for(const mesh of part.meshes)mesh.geometry=part.geometry
    const ids=new Set<string>()
    if(backend.isWebGLBackend)for(const a of all(old))if(buffers!.has(a))ids.add(String(backend.get(a).id))
    for(const a of all(old))buffers!.delete(a)
    dropVertexArrays(backend,ids)
    old.dispose()
    part.resident=false
    released++
  }
  /** Upload what comes next, a little per frame. */
  function upload(){
    let sent=0
    while(queue.length){
      const part=queue[0]!
      for(const a of all(part.geometry)){
        if(buffers!.has(a))continue
        if(sent&&sent+a.array.byteLength>rules.upload)return
        buffers!.update(a,a===part.geometry.index?2:1)
        sent+=a.array.byteLength
      }
      part.resident=true;part.drawn=now
      loaded++
      queue.shift()
    }
  }
  return {
    /** Call before drawing. Without a player, as in the tour, nothing changes. */
    update(dt:number,feet:Point|null){
      now+=dt
      if(!feet){last=undefined;queue=[];return}
      if(last&&dt>0){
        const x=(feet.x-last.x)/dt,z=(feet.z-last.z)/dt,k=Math.min(1,dt*4)
        // A jump is not a direction.
        if(Math.hypot(x,z)>30)speed.x=speed.z=0
        else{speed.x+=(x-speed.x)*k;speed.z+=(z-speed.z)*k}
      }
      last={x:feet.x,z:feet.z}
      if(now>=next){
        next=now+.5
        // Someone else replaced it. Leave it alone from now on.
        parts=parts.filter(p=>p.meshes.every(m=>m.geometry===p.geometry))
        for(const p of parts){p.resident=held(p)>0;p.hidden=!p.meshes.some(shown)}
        const todo=plan(parts,feet,speed,now,budget)
        for(const p of todo.release)release(p)
        // Finish what is half sent.
        const sending=queue[0]?.resident?[queue[0]]:[]
        queue=[...sending,...todo.load]
        const by:Record<string,number>={}
        for(const p of parts)if(p.resident)by[p.sector]=(by[p.sector]??0)+held(p)
        const bytes=Object.values(by).reduce((a,b)=>a+b,0)
        peak=Math.max(peak,bytes)
        report(JSON.stringify({parts:parts.length,bytes,peak,released,loaded,by}))
      }
      upload()
    },
  }
}
