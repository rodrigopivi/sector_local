import type {GroundSampler} from '../footPlant'

// GEN_51 • Finds a way over the city's own collision and ground data. Pure
// arithmetic: no three.js, clock or random state. A search runs in slices, so
// the host decides how much of a frame it may take. The grid is read lazily
// and remembered, because the city's furniture does not move.

export interface Point {readonly x:number,readonly z:number}
/** Someone to go round: metres to keep from their middle. */
export interface Avoid extends Point {readonly r:number}
export interface Terrain {
  readonly ground:GroundSampler
  /** Metres to the nearest solid, or less. Never more, because walkable() trusts it for the way ahead. */
  readonly clear:(x:number,z:number)=>number
  readonly bounds:{readonly x0:number,readonly x1:number,readonly z0:number,readonly z1:number}
}
export interface Options {
  /** Metres the ground may change between samples. */
  readonly climb?:number
  /** Cells to look at before giving up. */
  readonly most?:number
  /** How much a metre here counts: 1 on the best ground, more elsewhere. Without it all ground is equal. */
  readonly cost?:(x:number,z:number)=>number
}
export interface Search {
  /** Look at up to n more cells. A path without its start, null when there is no way, or undefined while searching. */
  advance(n:number):readonly Point[]|null|undefined
}
export interface Navigation {
  search(from:Point,to:Point,avoid?:readonly Avoid[]):Search
  /** True when a walker can go straight from a to b. */
  walkable(a:Point,b:Point):boolean
  /** The nearest cell with room to stand, joined to p by a straight step that step() accepts. */
  near(p:Point,step?:(a:Point,b:Point)=>boolean):Point|undefined
}
/**
 * Metres: room around a walker, cell size, most the ground may change between
 * samples, and distance between samples. CLIMB admits kerbs and refuses lawns
 * and stairs. A cell needs WIDE, so that the way between two cells has ROOM
 * without looking at it.
 */
export const ROOM=.32,WIDE=.5,CELL=.4,CLIMB=.09,SAMPLE=.1
/** Metres to look for open ground and to cut a corner. */
const SNAP=1.3,CUT=.7

export function createNavigation({ground,clear,bounds}:Terrain,{climb=CLIMB,most=20000,cost:worth}:Options={}):Navigation {
  const {x0,z0}=bounds,nx=Math.floor((bounds.x1-x0)/CELL)+1,nz=Math.floor((bounds.z1-z0)/CELL)+1
  // Height of an open cell, NaN when closed. Read once.
  const known=new Uint8Array(nx*nz),height=new Float32Array(nx*nz),price=worth&&new Float32Array(nx*nz)
  const at=(i:number):Point=>({x:x0+(i%nx)*CELL,z:z0+Math.floor(i/nx)*CELL})
  function cell(x:number,z:number) {
    const u=Math.round((x-x0)/CELL),v=Math.round((z-z0)/CELL)
    return u<0 || v<0 || u>=nx || v>=nz?-1:v*nx+u
  }
  function open(i:number) {
    if(!known[i]){
      known[i]=1
      const p=at(i)
      height[i]=clear(p.x,p.z)>=WIDE?ground(p)??NaN:NaN
      if(price)price[i]=worth(p.x,p.z)
    }
    return !Number.isNaN(height[i]!)
  }
  /** The ground stays level between two neighbouring cells. Their centres alone would miss the corner of a lawn. */
  function level(i:number,j:number) {
    const a=at(i),b=at(j)
    let last=height[i]!
    if(Math.abs(height[j]!-last)>climb)return false
    for(const t of [.25,.5,.75]){
      const y=ground({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})
      if(y===undefined || Math.abs(y-last)>climb)return false
      last=y
    }
    return true
  }
  function walkable(a:Point,b:Point) {
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/SAMPLE))
    const pace=Math.hypot(b.x-a.x,b.z-a.z)/n
    let last=ground(a),spare=0
    if(last===undefined)return false
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=ground({x,z})
      if(y===undefined || Math.abs(y-last)>climb)return false
      last=y
      // With this much room to spare the next steps cannot meet a solid either.
      if((spare-=pace)>1e-6)continue
      spare=clear(x,z)-(ROOM-.02)
      if(spare<0)return false
    }
    return true
  }
  function near(p:Point,step=walkable) {
    const r=Math.ceil(SNAP/CELL),found:{q:Point,d:number}[]=[]
    for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
      const i=cell(p.x+u*CELL,p.z+v*CELL)
      if(i<0 || !open(i))continue
      const q=at(i),d=Math.hypot(q.x-p.x,q.z-p.z)
      if(d<=SNAP)found.push({q,d})
    }
    return found.sort((a,b)=>a.d-b.d).find(({q})=>step(p,q))?.q
  }

  function search(from:Point,to:Point,avoid:readonly Avoid[]=[]):Search {
    // From a tight spot, such as beside a bench, any way that does not get tighter will do.
    const tight=clear(from.x,from.z)
    const first=near(from)??near(from,(a,b)=>{
      const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/SAMPLE))
      let last=ground(a)
      for(let i=1;i<=n;i++){
        const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=ground({x,z})
        if(y===undefined || last===undefined || Math.abs(y-last)>climb || clear(x,z)<Math.min(tight,ROOM)-.02)return false
        last=y
      }
      return true
    }),last=near(to)
    if(!first || !last)return {advance:()=>null}
    const start=cell(first.x,first.z),goal=cell(last.x,last.z),end=at(goal)
    // Someone already too close may only be left behind, never approached.
    const free=(x:number,z:number)=>avoid.every(o=>{const d=Math.hypot(x-o.x,z-o.z);return d>=o.r || d>=Math.hypot(from.x-o.x,from.z-o.z)})
    // Somebody stands where we are going, so there is no point in looking.
    if(!free(end.x,end.z))return {advance:()=>null}
    const cost=new Map([[start,0]]),came=new Map<number,number>(),done=new Set<number>()
    const heap:[number,number][]=[]
    function push(f:number,i:number) {
      let k=heap.push([f,i])-1
      while(k){const up=(k-1)>>1;if(heap[up]![0]<=heap[k]![0])break;[heap[up],heap[k]]=[heap[k]!,heap[up]!];k=up}
    }
    function pop() {
      const top=heap[0]!,tail=heap.pop()!
      if(heap.length){
        heap[0]=tail
        for(let k=0;;){
          let c=2*k+1
          if(c>=heap.length)break
          if(c+1<heap.length && heap[c+1]![0]<heap[c]![0])c++
          if(heap[k]![0]<=heap[c]![0])break
          ;[heap[k],heap[c]]=[heap[c]!,heap[k]!];k=c
        }
      }
      return top[1]
    }
    push(0,start)
    /** Straight over remembered cells, and no dearer than the way found. Cheap, so walkable() has the last word. */
    function sees(a:Point,b:Point) {
      const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(CELL/2))
      let last=height[cell(a.x,a.z)]!,left=price?cost.get(cell(b.x,b.z))!-cost.get(cell(a.x,a.z))!+.001:Infinity
      for(let i=1;i<=n;i++){
        const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,j=cell(x,z)
        if(j<0 || !open(j) || Math.abs(height[j]!-last)>climb || !free(x,z))return false
        if(price && (left-=Math.hypot(b.x-a.x,b.z-a.z)/n*price[j]!)<0)return false
        last=height[j]!
      }
      return true
    }
    function finish() {
      const cells:Point[]=[]
      for(let i:number|undefined=goal;i!==undefined;i=came.get(i))cells.push(at(i))
      cells.reverse()
      // Pull the path straight, then round its corners where there is room.
      const path=[cells[0]!]
      for(let i=0;i<cells.length-1;){
        let j=cells.length-1
        while(j>i+1 && !(sees(cells[i]!,cells[j]!) && walkable(cells[i]!,cells[j]!)))j=j-i>8?i+((j-i)>>1):j-1
        path.push(cells[j]!);i=j
      }
      if(Math.hypot(to.x-end.x,to.z-end.z)>.01)path.push({x:to.x,z:to.z})
      return round([from,...path])
    }
    function round(path:readonly Point[]) {
      const out:Point[]=[]
      for(let i=1;i<path.length;i++){
        const b=path[i]!,a=path[i-1]!,c=path[i+1]
        if(!c){out.push(b);break}
        const ab=Math.hypot(b.x-a.x,b.z-a.z),bc=Math.hypot(c.x-b.x,c.z-b.z),cut=Math.min(CUT,ab/2,bc/2)
        if(cut<.05){out.push(b);continue}
        const p={x:b.x+(a.x-b.x)*cut/ab,z:b.z+(a.z-b.z)*cut/ab},q={x:b.x+(c.x-b.x)*cut/bc,z:b.z+(c.z-b.z)*cut/bc}
        const bend=[0,.25,.5,.75,1].map(t=>({x:(1-t)**2*p.x+2*t*(1-t)*b.x+t*t*q.x,z:(1-t)**2*p.z+2*t*(1-t)*b.z+t*t*q.z}))
        if(bend.every((s,k)=>free(s.x,s.z) && (!k || walkable(bend[k-1]!,s))))out.push(...bend)
        else out.push(b)
      }
      return out
    }
    return {advance(n) {
      while(n-->0){
        if(!heap.length || done.size>most)return null
        const i=pop()
        if(done.has(i)){n++;continue}
        done.add(i)
        if(i===goal)return finish()
        const u=i%nx,v=Math.floor(i/nx),here=cost.get(i)!
        for(let dv=-1;dv<=1;dv++)for(let du=-1;du<=1;du++){
          if(!du && !dv || u+du<0 || v+dv<0 || u+du>=nx || v+dv>=nz)continue
          const j=(v+dv)*nx+u+du
          if(done.has(j) || !open(j) || du && dv && !(open(i+du) && open(i+dv*nx)))continue
          const p=at(j),step=CELL*Math.hypot(du,dv),g=here+(price?step*price[j]!:step)
          if(g>=(cost.get(j)??Infinity) || !free(p.x,p.z))continue
          if(!level(i,j))continue
          cost.set(j,g);came.set(j,i)
          const dx=Math.abs(p.x-end.x),dz=Math.abs(p.z-end.z)
          push(g+Math.max(dx,dz)+(Math.SQRT2-1)*Math.min(dx,dz),j)
        }
      }
      return undefined
    }}
  }
  return {search,walkable,near}
}
