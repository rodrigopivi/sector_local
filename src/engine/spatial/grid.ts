// A grid over boxes that stand on a plane, for "what is near this point?".
//
// Plain numbers in metres. A box lies at any angle in the plane of x and z.
// The grid gives candidates and never decides: measure them as you would
// measure the whole list. Boxes keep their identity and the order of the list.

/** Half sizes `w` and `d` along the box's own axes. `c` and `s` are the cosine and sine of its turn. */
export interface Box{x:number,z:number,c:number,s:number,w:number,d:number}

export interface Grid<B extends Box>{
  /**
   * Take over a list. Call it again after boxes were added, removed, moved or
   * turned, also when that happened inside the same array. Only changes cost
   * more than a comparison. Changes unseen since the last call are not in the answers.
   */
  update(boxes:readonly B[]):void
  /**
   * Every box which holds the point when grown by `reach` on all sides, and a
   * few more, in the order of the list. The answer is the grid's own: read it
   * before the next update and do not change it. No memory is taken.
   */
  near(x:number,z:number):readonly B[]
  /** Every box that touches a rectangle, and a few more, once each, added to `out`. Not in order. */
  region(x0:number,z0:number,x1:number,z1:number,out:B[]):B[]
}

type Cell<B>={boxes:B[],order:number[]}
/** A box as it was at the last update. */
type Seen<B>={box:B,order:number,x:number,z:number,c:number,s:number,w:number,d:number}
/** Columns further than this from the middle would share a key. */
const span=1<<20

export function createGrid<B extends Box>({cell=4,reach=.5}:{/** Side of a cell. */cell?:number,reach?:number}={}):Grid<B>{
  const cells=new Map<number,Cell<B>>(),none:readonly B[]=[]
  let seen:Seen<B>[]=[],next=0
  const at=(v:number)=>Math.floor(v/cell),key=(i:number,j:number)=>i*span+j
  function each(e:Seen<B>,run:(k:number)=>void){
    const c=Math.abs(e.c),s=Math.abs(e.s),w=e.w+reach,d=e.d+reach,X=c*w+s*d,Z=s*w+c*d
    // Half a cell seen along either axis of the box. A little more hides rounding.
    const half=cell/2*(c+s)+1e-6
    for(let i=at(e.x-X-1e-6),I=at(e.x+X+1e-6);i<=I;i++)for(let j=at(e.z-Z-1e-6),J=at(e.z+Z+1e-6);j<=J;j++){
      const x=(i+.5)*cell-e.x,z=(j+.5)*cell-e.z
      if(Math.abs(e.c*x-e.s*z)<=w+half&&Math.abs(e.s*x+e.c*z)<=d+half)run(key(i,j))
    }
  }
  function add(e:Seen<B>){
    each(e,k=>{
      let own=cells.get(k)
      if(!own)cells.set(k,own={boxes:[],order:[]})
      let i=own.order.length
      while(i&&own.order[i-1]!>e.order)i--
      own.boxes.splice(i,0,e.box);own.order.splice(i,0,e.order)
    })
  }
  function remove(e:Seen<B>){
    each(e,k=>{
      const own=cells.get(k)!,i=own.order.indexOf(e.order)
      own.boxes.splice(i,1);own.order.splice(i,1)
      if(!own.order.length)cells.delete(k)
    })
  }
  const read=(box:B,order:number):Seen<B>=>({box,order,x:box.x,z:box.z,c:box.c,s:box.s,w:box.w,d:box.d})
  const same=(e:Seen<B>,b:B)=>e.x===b.x&&e.z===b.z&&e.c===b.c&&e.s===b.s&&e.w===b.w&&e.d===b.d
  return {
    update(boxes){
      // Boxes that left the list are skipped. What remains keeps its order, and
      // everything new follows. A box put in the middle renews all behind it.
      let kept=0
      for(let i=0;i<seen.length;i++){
        const e=seen[i]!,b=boxes[kept]
        if(e.box!==b){remove(e);continue}
        if(same(e,b))seen[kept]=e
        else{remove(e);add(seen[kept]=read(b,e.order))}
        kept++
      }
      seen.length=kept
      for(let i=kept;i<boxes.length;i++){const e=read(boxes[i]!,next++);seen.push(e);add(e)}
    },
    near:(x,z)=>cells.get(key(at(x),at(z)))?.boxes??none,
    region(x0,z0,x1,z1,out){
      const from=out.length
      for(let i=at(x0);i<=at(x1);i++)for(let j=at(z0);j<=at(z1);j++)
        for(const b of cells.get(key(i,j))?.boxes??none)if(out.indexOf(b,from)<0)out.push(b)
      return out
    },
  }
}
