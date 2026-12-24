// CORE_37. Drops show within 30 m of the camera, so only the ground around it
// needs any. The city is cut into squares of 16 m. Each always gets the same
// drops, and the shower keeps the squares near the camera in a fixed number of
// places of one buffer. Its cost does not grow with the city.
import {BufferAttribute,BufferGeometry} from 'three/webgpu'

/** A part of the city with rain of one kind: where drops may start, and how many per square metre. */
export type Shower={x0:number,x1:number,z0:number,z1:number,often:number,falls:(x:number,z:number)=>boolean}
type Point={x:number,z:number}
export const field={
  /** Side of a square, in metres. */ cell:16,
  /** Drops are kept this far ahead of the camera, in metres. */ reach:44,
  /** Beyond this no drop shows. The rain waits for squares this near before it starts. */ seen:32,
  /** Squares kept, and drops in one. */ places:48,most:1100,
}
const size=field.cell,key=(i:number,j:number)=>i+','+j

/** The squares of a set of showers, each with the pieces that rain on it. */
export function squares(showers:readonly Shower[]){
  const all=new Map<string,{i:number,j:number,parts:(Shower&{id:number})[]}>()
  showers.forEach((s,id)=>{
    for(let i=Math.floor(s.x0/size);i*size<s.x1;i++)for(let j=Math.floor(s.z0/size);j*size<s.z1;j++){
      const part={...s,id,x0:Math.max(s.x0,i*size),x1:Math.min(s.x1,(i+1)*size),z0:Math.max(s.z0,j*size),z1:Math.min(s.z1,(j+1)*size)}
      const at=key(i,j)
      if(!all.has(at))all.set(at,{i,j,parts:[]})
      all.get(at)!.parts.push(part)
    }
  })
  return all
}
type Square=ReturnType<typeof squares> extends Map<string,infer S>?S:never

/** The drops of one square, in steps. Each drop is a line between two points. */
export function* fill(square:Square,floor:(x:number,z:number)=>number){
  const position:number[]=[],drop:number[]=[]
  let tried=0
  for(const s of square.parts){
    let seed=Math.imul(square.i+4099,73856093)^Math.imul(square.j+4099,19349663)^Math.imul(s.id+417,83492791)
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    for(let k=0;k<4;k++)random()
    const n=Math.floor((s.x1-s.x0)*(s.z1-s.z0)*s.often+random())
    for(let k=0;k<n;k++){
      if(++tried%64===0)yield
      const x=s.x0+random()*(s.x1-s.x0),z=s.z0+random()*(s.z1-s.z0)
      if(!s.falls(x,z))continue
      // Both ends fall at the same speed, so a drop that starts again cannot stretch.
      const phase=random(),speed=5.7+random()*2.2,length=.062+random()*.135,offset=floor(x,z)
      for(const tip of [0,1]){position.push(x,phase,z);drop.push(speed,tip*length,tip,offset)}
    }
  }
  return {position,drop}
}

const away=({i,j}:Square,p:Point)=>Math.hypot(Math.max(i*size-p.x,0,p.x-(i+1)*size),Math.max(j*size-p.z,0,p.z-(j+1)*size))

/** The drops around a point. `step` places the next few and says whether all that can be seen are there. */
export function rainfall(showers:readonly Shower[],floor:(x:number,z:number)=>number){
  const all=squares(showers),span=field.most*2
  const position=new BufferAttribute(new Float32Array(field.places*span*3),3)
  const drop=new BufferAttribute(new Float32Array(field.places*span*4),4)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',position);geometry.setAttribute('drop',drop)
  const free=Array.from({length:field.places},(_,i)=>i),held=new Map<string,number>()
  let work:{at:string,square:Square,steps:ReturnType<typeof fill>}|undefined
  function next(p:Point){
    let best:Square|undefined,least=field.reach
    const r=Math.ceil(field.reach/size),ci=Math.floor(p.x/size),cj=Math.floor(p.z/size)
    for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){
      const at=key(i,j),square=held.has(at)?undefined:all.get(at)
      if(!square)continue
      const d=away(square,p)
      if(d<least){least=d;best=square}
    }
    return best&&{square:best,d:least}
  }
  function place(at:string,made:{position:number[],drop:number[]},p:Point){
    let slot=free.pop()
    if(slot===undefined){
      let far=''
      for(const k of held.keys())if(!far||away(all.get(k)!,p)>away(all.get(far)!,p))far=k
      slot=held.get(far)!
      held.delete(far)
    }
    held.set(at,slot)
    for(const [a,from] of [[position,made.position],[drop,made.drop]] as const){
      const start=slot*span*a.itemSize,length=span*a.itemSize,to=(a.array as Float32Array).subarray(start,start+length)
      // What is left over is lines without length.
      to.fill(0)
      to.set(from.length>length?from.slice(0,length):from)
      a.addUpdateRange(start,length)
      a.needsUpdate=true
    }
  }
  return {
    geometry,squares:all,
    get held():ReadonlyMap<string,number>{return held},
    step(p:Point,ms:number){
      const end=performance.now()+ms
      for(;;){
        if(work&&away(work.square,p)>field.reach+size)work=undefined
        if(!work){
          const todo=next(p)
          if(!todo)return true
          work={at:key(todo.square.i,todo.square.j),square:todo.square,steps:fill(todo.square,floor)}
        }
        for(;;){
          const s=work.steps.next()
          if(s.done){place(work.at,s.value,p);work=undefined;break}
          if(performance.now()>=end)return away(work.square,p)>field.seen
        }
        if(performance.now()>=end){const todo=next(p);return !todo||todo.d>field.seen}
      }
    },
  }
}
