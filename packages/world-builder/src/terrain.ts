// The height of the ground from a grid of heights, whatever it was read from.
// A missing height stays missing until somebody asks for it to be filled.
import {fail,pointer} from 'gen-core'

/** Where numbers come from. It travels with them. */
export interface Source {
  readonly name:string
  readonly licence:string
  /** survey: measured on the spot. map: from a map or satellite. guess: chosen by an author. */
  readonly basis:'survey'|'map'|'guess'
}
export interface HeightGrid {
  readonly source:Source
  /** Metres, growing. They need not be evenly spaced. */
  readonly x:readonly number[]
  readonly z:readonly number[]
  /** One row for each z. null where nothing is known. */
  readonly heights:readonly (readonly (number|null)[])[]
  /** Likely error of a height in metres, or null when nobody knows. */
  readonly error:number|null
  /** Heights that `fillGaps` made up, as [row, column]. */
  readonly filled?:readonly (readonly [number,number])[]
}
export interface Ground {
  readonly y:number
  /** Metres up for each metre east and south. */
  readonly slope:readonly [x:number,z:number]
  readonly error:number|null
  /** True when a made-up height took part. */
  readonly filled:boolean
}

const growing=(list:readonly number[],at:string)=>{
  if (list.length<2) fail('terrain',at,'Expected at least two lines')
  list.forEach((v,i)=>{ if (!Number.isFinite(v) || (i>0 && v<=list[i-1]!)) fail('terrain',at+pointer(i),'Expected growing numbers') })
}
export function checkGrid(g:HeightGrid,at='') {
  growing(g.x,at+'/x');growing(g.z,at+'/z')
  if (g.heights.length!==g.z.length) fail('terrain',at+'/heights',`Expected ${g.z.length} rows`)
  g.heights.forEach((row,j)=>{
    if (row.length!==g.x.length) fail('terrain',at+pointer('heights',j),`Expected ${g.x.length} heights`)
    row.forEach((v,i)=>{ if (v!==null && !Number.isFinite(v)) fail('terrain',at+pointer('heights',j,i),'Expected a height or null') })
  })
  if (g.error!==null && !(g.error>=0)) fail('terrain',at+'/error','Expected metres or null')
}

/** undefined outside the grid and where a height is missing. Nothing is guessed. */
export function terrain(g:HeightGrid):(x:number,z:number)=>Ground|undefined {
  checkGrid(g)
  const made=new Set(g.filled?.map(([j,i])=>j*g.x.length+i))
  const cell=(list:readonly number[],v:number)=>{
    let lo=0,hi=list.length-1
    while (hi-lo>1) { const m=(lo+hi)>>1; if (list[m]!<=v) lo=m; else hi=m }
    return lo
  }
  return (x,z)=>{
    if (!(x>=g.x[0]! && x<=g.x.at(-1)! && z>=g.z[0]! && z<=g.z.at(-1)!)) return undefined
    const i=cell(g.x,x),j=cell(g.z,z),w=g.x[i+1]!-g.x[i]!,d=g.z[j+1]!-g.z[j]!,u=(x-g.x[i]!)/w,v=(z-g.z[j]!)/d
    // A corner without weight does not matter: a known edge beside a gap is known.
    const weights=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v],spots=[[j,i],[j,i+1],[j+1,i],[j+1,i+1]] as const
    const h=spots.map(([a,b],k)=>weights[k]===0?0:g.heights[a]![b]!)
    if (h.some(v=>v===null)) return undefined
    const [a,b,c,e]=spots.map(([p,q])=>g.heights[p]![q]!) as [number|null,number|null,number|null,number|null],y=h.reduce((sum,v,k)=>sum+v*weights[k]!,0)
    const slope=(p:number|null,q:number|null,r:number|null,s:number|null,t:number,size:number)=>{
      const one=p===null||q===null?undefined:(q-p)/size,two=r===null||s===null?undefined:(s-r)/size
      return one===undefined ? two??0 : two===undefined ? one : one+(two-one)*t
    }
    return {y,slope:[slope(a,b,c,e,v,w),slope(a,c,b,e,u,d)],error:g.error,filled:made.size>0 && spots.some(([p,q],k)=>weights[k]!==0 && made.has(p*g.x.length+q))}
  }
}

/**
 * Fills missing heights from the known ones around them, nearer ones counting
 * more. Only gaps with a known height within `reach` metres are filled, and
 * the result says which. The input stays as it is.
 */
export function fillGaps(g:HeightGrid,reach:number):HeightGrid {
  checkGrid(g)
  const known=g.heights.flatMap((row,j)=>row.flatMap((y,i)=>y===null?[]:[{x:g.x[i]!,z:g.z[j]!,y}])),filled:[number,number][]=[]
  const heights=g.heights.map((row,j)=>row.map((y,i)=>{
    if (y!==null) return y
    let sum=0,weight=0
    for (const k of known) {
      const d=Math.hypot(k.x-g.x[i]!,k.z-g.z[j]!)
      if (d>reach) continue
      sum+=k.y/(d*d);weight+=1/(d*d)
    }
    if (!weight) return null
    filled.push([j,i])
    return sum/weight
  }))
  return {...g,heights,filled:[...g.filled??[],...filled]}
}
