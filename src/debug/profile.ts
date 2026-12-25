// ENG_11. What grows, what loads and what is asked, beside the frame times. Development only.
import type {WebGPURenderer} from 'three/webgpu'

export type Counts=Readonly<Record<string,number>>
const sources=new Map<string,()=>Counts>()
/** Show more numbers in the profile, such as the stats of a worker queue. Guard the call with import.meta.env.DEV. */
export function watch(name:string,read:()=>Counts){
  sources.set(name,read)
  return ()=>{if(sources.get(name)===read)sources.delete(name)}
}

/** Changes over the last samples, one each second. Fixed memory. */
export function growth(names:readonly string[],capacity=120){
  const rows=names.map(()=>new Float64Array(capacity)),times=new Float64Array(capacity)
  let count=0,next=0
  return {
    add(now:number,values:readonly number[]){
      times[next]=now
      rows.forEach((row,i)=>{row[next]=values[i]!})
      next=(next+1)%capacity
      if(count<capacity)count++
    },
    /** Change per minute, or undefined before half a minute has passed. */
    perMinute():Record<string,number>|undefined{
      if(!count)return
      const first=(next-count+capacity)%capacity,last=(next-1+capacity)%capacity,minutes=(times[last]!-times[first]!)/60000
      if(minutes<.5)return
      return Object.fromEntries(names.map((n,i)=>[n,(rows[i]![last]!-rows[i]![first]!)/minutes]))
    },
    reset(){count=0;next=0},
  }
}

const kept=['geometries','textures','materials','heap'] as const
export interface ProfileReport{
  readonly resources:Record<typeof kept[number],number>
  readonly perMinute:Record<string,number>|undefined
  /** Prepared for the graphics chip during the last second. */
  readonly prepared:number
  readonly sectors:{readonly parts:number,readonly resident:number,readonly bytes:number,readonly loaded:number,readonly released:number}|null
  readonly obstacles:{readonly all:number,readonly within5m:number}|null
  readonly watched:Record<string,Counts>
}
type Box={readonly x:number,readonly z:number,readonly c:number,readonly s:number,readonly w:number,readonly d:number}
type Ground={readonly blocks:readonly Box[],readonly feet:{readonly x:number,readonly z:number}}

export function createProfile(renderer:WebGPURenderer,player:()=>Ground|undefined){
  // Three r180 keeps each prepared combination of material and shape in this map.
  const caches=(renderer as unknown as {_pipelines?:{caches?:{readonly size:number}}})._pipelines?.caches
  const history=growth(kept)
  let last=-Infinity,materials=0,prepared=0
  const resources=()=>({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,materials:caches?.size??0,
    // Only Chrome tells. In MB.
    heap:((performance as unknown as {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??0)/1048576})
  function obstacles(){
    const p=player()
    if(!p)return null
    let within5m=0
    for(const b of p.blocks){
      const x=p.feet.x-b.x,z=p.feet.z-b.z,u=Math.max(0,Math.abs(b.c*x-b.s*z)-b.w),v=Math.max(0,Math.abs(b.s*x+b.c*z)-b.d)
      if(u*u+v*v<25)within5m++
    }
    return {all:p.blocks.length,within5m}
  }
  function sectors():ProfileReport['sectors']{
    const text=renderer.domElement.dataset.sectors
    if(!text)return null
    try{
      const {parts,bytes,loaded,released,by}=JSON.parse(text)
      return {parts,bytes,loaded,released,resident:Object.keys(by).length}
    }catch{return null}
  }
  function report():ProfileReport{
    return {resources:resources(),perMinute:history.perMinute(),prepared,sectors:sectors(),obstacles:obstacles(),
      watched:Object.fromEntries([...sources].map(([name,read])=>[name,read()]))}
  }
  return {
    report,
    /** Once per frame. Does something once a second. */
    frame(now:number){
      if(now-last<1000)return
      const r=resources()
      prepared=last===-Infinity?0:r.materials-materials
      materials=r.materials;last=now
      history.add(now,kept.map(k=>r[k]))
    },
    reset(){history.reset();last=-Infinity;prepared=0},
    text(){
      const {resources:r,perMinute:g,sectors:s,obstacles:o,watched}=report(),by=(k:typeof kept[number],n=0)=>g?` (${g[k]!<0?'':'+'}${g[k]!.toFixed(n)}/min)`:''
      return [
        `materiales listos ${r.materials}${by('materials')} · último segundo ${prepared}`,
        `geometrías ${r.geometries}${by('geometries')} · texturas ${r.textures}${by('textures')}`,
        r.heap?`memoria JS ${r.heap.toFixed(0)} MB${by('heap',1)}`:'',
        s?`calles ${s.resident} zonas · ${(s.bytes/1048576).toFixed(0)} MB · cargas ${s.loaded} · descargas ${s.released}`:'',
        o?`obstáculos ${o.within5m} a 5 m de ${o.all}`:'',
        ...Object.entries(watched).map(([name,v])=>name+' '+Object.entries(v).map(([k,n])=>k+' '+n).join(' · ')),
      ].filter(Boolean).join('\n')
    },
  }
}
