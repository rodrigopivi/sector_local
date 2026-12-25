// MOD_02 • A sketch of the public interface of packages/world-builder, with the smallest street that proves it. Not shipped.
// Metres. +X east, +Y up, −Z north. Yaw 0 looks to −Z. Triangles turn counter-clockwise seen from outside.
// No renderer, page, clock or shared state: the same call works on the page, in a worker and in Node.
import {stream} from '../../../src/generative/identity.ts'
import type {Json,Kind,Pack,Record_} from './core.ts'

type Point=readonly [x:number,z:number]
/** Fresh arrays. The caller owns them and may transfer their buffers. The builder keeps nothing. */
export interface Mesh{readonly feature:string,/** A name from the style catalogue. The game chooses the material. */ readonly material:string,
  /** Relative to `origin`, so that 32-bit numbers stay exact far from zero. */ readonly position:Float32Array,readonly normal:Float32Array,readonly index:Uint32Array}
/** Something that blocks: a flat ring between two heights. */
export interface Block{readonly feature:string,readonly ring:readonly Point[],readonly from:number,readonly to:number}
/** Something to stand on. Several may lie over one place, such as a bridge over a river bank. */
export interface Floor{readonly feature:string,readonly surface:string,readonly corners:readonly (readonly [x:number,y:number,z:number])[]}
export interface Built{
  readonly origin:readonly [number,number,number]
  readonly bounds:{readonly min:readonly [number,number,number],readonly max:readonly [number,number,number]}
  readonly meshes:readonly Mesh[]
  readonly blocks:readonly Block[]
  readonly floors:readonly Floor[]
  /** Named places for people, doors and missions. */
  readonly anchors:{readonly [id:string]:{readonly x:number,readonly y:number,readonly z:number,readonly yaw:number}}
  /** What each lot became, to print and to pin. */
  readonly lots:{readonly [id:string]:Lot}
}
export interface Lot{readonly from:number,readonly to:number,readonly style:string,readonly height:number,readonly door:number,readonly pinned:readonly string[]}

const num=(lo:number,hi:number)=>(v:Json)=>typeof v==='number'&&v>=lo&&v<=hi,text=(v:Json)=>typeof v==='string'&&v.length>0
const pair=(lo:number,hi:number)=>(v:Json)=>Array.isArray(v)&&v.length===2&&v.every(num(lo,hi))&&v[0]<=v[1]
/** The kinds this package handles. The game adds its own beside them. */
export const kinds:readonly Kind[]=[
  {kind:'street',fields:{
    line:{need:true,say:'at least two points [x, z, height]',test:v=>Array.isArray(v)&&v.length>1&&v.every(p=>Array.isArray(p)&&p.length===3&&p.every(num(-1e4,1e4)))},
    road:{need:true,say:'a width of 2 to 40 m',test:num(2,40)},walks:{need:true,say:'two widths [left, right] of 0 to 12 m',test:v=>Array.isArray(v)&&v.length===2&&v.every(num(0,12))},
    kerb:{say:'a height of 0 to 0.3 m',test:num(0,.3)},surface:{need:true,say:'a surface of the style catalogue',test:text},source:{say:'where the line comes from',test:text}}},
  {kind:'row',fields:{
    street:{need:true,say:'a street',test:text},side:{need:true,say:'left or right',test:v=>v==='left'||v==='right'},
    from:{need:true,say:'metres along the street',test:num(0,1e4)},to:{need:true,say:'metres along the street',test:num(0,1e4)},
    widths:{need:true,say:'[least, most] of 3 to 40 m',test:pair(3,40)},heights:{need:true,say:'[least, most] of 2.5 to 40 m',test:pair(2.5,40)},depth:{need:true,say:'3 to 60 m',test:num(3,60)},
    styles:{need:true,say:'a list of styles',test:v=>Array.isArray(v)&&v.length>0&&v.every(text)}},
    refs:r=>[{path:'/street',id:String(r.street),kinds:['street']}]},
  {kind:'lot',fields:{
    of:{need:true,say:'a lot such as row/2',test:text},style:{say:'a style',test:text},height:{say:'2.5 to 40 m',test:num(2.5,40)},door:{say:'0 to 1 along the front',test:num(0,1)},
    model:{say:'an asset that replaces the generated house',test:text},basis:{need:true,say:'photo, survey or guess',test:v=>v==='photo'||v==='survey'||v==='guess'},source:{say:'where it comes from',test:text}},
    refs:r=>[{path:'/of',id:String(r.of),kinds:['row'],within:true},...typeof r.model==='string'?[{path:'/model',id:r.model,kinds:['asset']}]:[]]},
]

/** Place, height and direction at a distance along a line. `left` points to the left of the direction of the line. */
function along(line:readonly (readonly [number,number,number])[],s:number){
  let i=0,start=0,length=0
  for(;;i++){
    const a=line[i]!,b=line[i+1]!
    length=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(s<=start+length+1e-9||i===line.length-2)break
    start+=length
  }
  const a=line[i]!,b=line[i+1]!,t=Math.min(1,Math.max(0,(s-start)/length)),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
  return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t,left:[dz,-dx] as const}
}
const measure=(line:readonly (readonly [number,number,number])[])=>line.slice(1).reduce((all,b,i)=>[...all,all[i]!+Math.hypot(b[0]-line[i]![0],b[1]-line[i]![1])],[0])
/** Direction to the left at a corner, long enough that both sides keep their width. */
function mitre(line:readonly (readonly [number,number,number])[],i:number){
  const way=(a:number)=>{const p=line[a]!,q=line[a+1]!,l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,-(q[0]-p[0])/l] as const}
  const u=way(Math.max(0,i-1)),v=way(Math.min(line.length-2,i)),x=u[0]+v[0],z=u[1]+v[1],k=2/(x*x+z*z)
  return [x*k,z*k] as const
}

export function buildWorld(pack:Pack):Built{
  const meshes:Mesh[]=[],blocks:Block[]=[],floors:Floor[]=[],anchors:Record<string,Built['anchors'][string]>={},lots:Record<string,Lot>={}
  const streets=pack.records.filter(r=>r.kind==='street'),first=streets[0]?.line as readonly (readonly [number,number,number])[]|undefined,origin=first?[first[0]![0],first[0]![2],first[0]![1]] as const:[0,0,0] as const
  const pins=new Map(pack.records.filter(r=>r.kind==='lot').map(r=>[String(r.of),r]))
  type P=readonly [x:number,y:number,z:number]
  function mesh(feature:string,material:string,quads:readonly (readonly [P,P,P,P])[]){
    const position=new Float32Array(quads.length*12),normal=new Float32Array(quads.length*12),index=new Uint32Array(quads.length*6)
    quads.forEach((q,k)=>{
      const [a,b,c]=q,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]] as const,v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]] as const
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]] as const,l=Math.hypot(...n)
      q.forEach((p,i)=>{position.set([p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]],k*12+i*3);normal.set(n.map(e=>e/l),k*12+i*3)})
      index.set([0,1,2,0,2,3].map(i=>i+k*4),k*6)
    })
    meshes.push({feature,material,position,normal,index})
  }
  for(const street of streets){
    const line=street.line as unknown as (readonly [number,number,number])[],road=street.road as number,walks=street.walks as [number,number],kerb=(street.kerb as number|undefined)??.14
    const edge=(i:number,out:number,lift:number):P=>{const m=mitre(line,i),p=line[i]!;return [p[0]+m[0]*out,p[2]+lift,p[1]+m[1]*out]}
    const strip=(name:string,surface:string,right:number,left:number,lift:number)=>{
      if(left-right<1e-6)return
      const quads=line.slice(1).map((_,i)=>[edge(i,right,lift),edge(i+1,right,lift),edge(i+1,left,lift),edge(i,left,lift)] as const)
      mesh(street.id+'/'+name,surface,quads)
      for(const corners of quads)floors.push({feature:street.id+'/'+name,surface,corners})
    }
    strip('road',street.surface as string,-road/2,road/2,0)
    strip('left','walk',road/2,road/2+walks[0],kerb)
    strip('right','walk',-road/2-walks[1],-road/2,kerb)
    for(const row of pack.records.filter(r=>r.kind==='row'&&r.street===street.id)){
      const [least,most]=row.widths as [number,number],[low,high]=row.heights as [number,number],sign=row.side==='left'?1:-1,front=road/2+walks[sign>0?0:1]
      const end=Math.min(row.to as number,measure(line).at(-1)!),cut=stream({generatorVersion:pack.generator,worldSeed:pack.seed,packId:pack.id,recordId:row.id,feature:'lots'})
      for(let s=row.from as number,n=1;end-s>=least;n++){
        const width=end-s<least+most?Math.min(most,end-s):cut.range(least,most),id=row.id+'/'+n,pin=pins.get(id)
        // Each lot has a stream of its own, so a pinned neighbour changes nothing here.
        const rng=stream({generatorVersion:pack.generator,worldSeed:pack.seed,packId:pack.id,recordId:row.id,feature:'lot '+n})
        const drawn={style:rng.pick(row.styles as string[]),height:Math.round(rng.range(low,high)*20)/20,door:rng.range(.2,.8)}
        const {style,height,door}={...drawn,...Object.fromEntries(['style','height','door'].flatMap(k=>pin?.[k]===undefined?[]:[[k,pin[k]]]))} as typeof drawn
        lots[id]={from:s,to:s+width,style,height,door,pinned:pin?['style','height','door','model'].filter(k=>pin[k]!==undefined):[]}
        const at=(along_:number,out:number)=>{const p=along(line,along_);return {x:p.x+p.left[0]*sign*out,z:p.z+p.left[1]*sign*out,y:p.y+kerb,left:p.left}}
        const a=at(s,front),b=at(s+width,front),c=at(s+width,front+(row.depth as number)),d=at(s,front+(row.depth as number)),floor=Math.min(a.y,b.y),top=Math.max(a.y,b.y)+height
        const ring=(sign>0?[a,b,c,d]:[d,c,b,a]).map(p=>[p.x,p.z] as const),gate=at(s+width*door,front-.4)
        blocks.push({feature:id,ring,from:floor,to:top})
        anchors[id+'/door']={x:gate.x,y:gate.y,z:gate.z,yaw:Math.atan2(gate.left[0]*sign,gate.left[1]*sign)}
        if(pin?.model===undefined)mesh(id,style,[...ring.map((p,i)=>{const q=ring[(i+1)%4]!;return [[p[0],floor,p[1]],[q[0],floor,q[1]],[q[0],top,q[1]],[p[0],top,p[1]]] as const}),
          ring.map(p=>[p[0],top,p[1]] as const) as unknown as readonly [P,P,P,P]])
        s+=width
      }
    }
  }
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  for(const {position} of meshes)position.forEach((v,i)=>{const k=i%3,w=v+origin[k]!;min[k]=Math.min(min[k]!,w);max[k]=Math.max(max[k]!,w)})
  return {origin,bounds:{min:min as [number,number,number],max:max as [number,number,number]},meshes,blocks,floors,anchors,lots}
}
/** Every array of a result, for postMessage(result, buffers(result)). Afterwards the sender has none of them. */
export const buffers=(b:Built)=>b.meshes.flatMap(m=>[m.position.buffer,m.normal.buffer,m.index.buffer])
export type {Record_}
