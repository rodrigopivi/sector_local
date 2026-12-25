// ENG_03. The trial work: which wall is nearest to each of many points? In TypeScript and in WASM, with equal answers.
import {start} from './load.ts'

/** Five columns of n numbers: ax, az, dx, dz and 1 / length². */
export interface Lines {readonly n:number,readonly data:Float64Array}
/** For each square the lines that can be nearest to a point in it. */
export interface Cells {readonly first:Int32Array,readonly list:Int32Array,readonly x0:number,readonly z0:number,readonly side:number,readonly wide:number}
/** Squared distance and number of the line, for each point. */
export interface Answer {readonly far:Float64Array,readonly which:Int32Array}
export type Way='scan'|'cells'
export interface Kernel {ask(way:Way,points:Float64Array):Answer}
export interface Exports {readonly memory:WebAssembly.Memory,reserve(bytes:number):number,add(a:number,b:number):number,
  scan(lines:number,n:number,points:number,m:number,far:number,which:number):void
  cells(lines:number,n:number,first:number,list:number,x0:number,z0:number,side:number,wide:number,points:number,m:number,far:number,which:number):void}
export const names=['memory','reserve','add','scan','cells'] as const

export function lines(walls:readonly {readonly a:{x:number,z:number},readonly b:{x:number,z:number}}[]):Lines {
  const n=walls.length,data=new Float64Array(5*n)
  walls.forEach(({a,b},i)=>{ const dx=b.x-a.x,dz=b.z-a.z;[a.x,a.z,dx,dz,1/(dx*dx+dz*dz)].forEach((v,c)=>data[c*n+i]=v) })
  return {n,data}
}
/** The same choice as src/engine/spatial/nearest.ts, worked out for a whole field at once. */
export function grid({n,data}:Lines,[x0,z0,x1,z1]:readonly [number,number,number,number],side=8):Cells {
  const wide=Math.floor((x1-x0)/side)+1,high=Math.floor((z1-z0)/side)+1,first=new Int32Array(wide*high+1),list:number[]=[],own=new Float64Array(n)
  for (let c=0;c<wide*high;c++) {
    const x=x0+(c%wide+.5)*side,z=z0+(Math.floor(c/wide)+.5)*side
    let low=Infinity
    for (let i=0;i<n;i++) low=Math.min(low,own[i]=Math.sqrt(away(data,n,i,x,z)))
    for (let i=0;i<n;i++) if (own[i]!<=low+side*Math.SQRT2+1e-6) list.push(i)
    first[c+1]=list.length
  }
  return {first,list:Int32Array.from(list),x0,z0,side,wide}
}
function away(d:Float64Array,n:number,i:number,x:number,z:number) {
  const px=x-d[i]!,pz=z-d[n+i]!,dx=d[2*n+i]!,dz=d[3*n+i]!
  // Faster than two questions when the points are new: nothing to guess.
  const t=Math.max(0,Math.min(1,(px*dx+pz*dz)*d[4*n+i]!))
  const ex=px-t*dx,ez=pz-t*dz
  return ex*ex+ez*ez
}
export function plain({n,data}:Lines,{first,list,x0,z0,side,wide}:Cells):Kernel {
  return {ask(way,points) {
    const m=points.length/2,far=new Float64Array(m),which=new Int32Array(m)
    for (let p=0;p<m;p++) {
      const x=points[2*p]!,z=points[2*p+1]!
      let best=Infinity,won=-1
      if (way==='scan') for (let i=0;i<n;i++) { const e=away(data,n,i,x,z);if (e<best) { best=e;won=i } }
      else {
        const c=Math.trunc((z-z0)/side)*wide+Math.trunc((x-x0)/side)
        for (let j=first[c]!,end=first[c+1]!;j<end;j++) { const i=list[j]!,e=away(data,n,i,x,z);if (e<best) { best=e;won=i } }
      }
      far[p]=best;which[p]=won
    }
    return {far,which}
  }}
}
export async function compiled(module:WebAssembly.Module,{n,data}:Lines,{first,list,x0,z0,side,wide}:Cells):Promise<Kernel&{readonly exports:Exports}> {
  const w=await start<Exports>(module,names),even=(v:number)=>v+15&~15
  // Fixed part: lines and squares. Then room for points and answers.
  const at=w.reserve(0),atFirst=even(at+data.byteLength),atList=even(atFirst+first.byteLength),free=even(atList+list.byteLength)
  const room=(bytes:number)=>{ if (!w.reserve(free-at+bytes)) throw new RangeError('No memory for '+bytes+' bytes') }
  room(0)
  new Float64Array(w.memory.buffer,at,data.length).set(data);new Int32Array(w.memory.buffer,atFirst,first.length).set(first);new Int32Array(w.memory.buffer,atList,list.length).set(list)
  return {exports:w,ask(way,points) {
    const m=points.length/2,far=free+16*m,which=far+8*m
    // Memory that grows gets a new buffer and every older view is empty. So views are made after `room` and never kept.
    room(28*m)
    new Float64Array(w.memory.buffer,free,2*m).set(points)
    if (way==='scan') w.scan(at,n,free,m,far,which)
    else w.cells(at,n,atFirst,atList,x0,z0,side,wide,free,m,far,which)
    return {far:new Float64Array(w.memory.buffer,far,m).slice(),which:new Int32Array(w.memory.buffer,which,m).slice()}
  }}
}
/** Points on the field, the same for the same seed. */
export function scatter(m:number,[x0,z0,x1,z1]:readonly [number,number,number,number],seed=1) {
  let s=seed>>>0
  const r=()=>{ s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296 },out=new Float64Array(2*m)
  for (let i=0;i<m;i++) { out[2*i]=x0+(x1-x0)*r();out[2*i+1]=z0+(z1-z0)*r() }
  return out
}
