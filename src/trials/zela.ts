// GEN_57 • A trial, on its own branch. Calle Zela between Simón Bolívar and Villalba, planned by world-builder from
// content/trials/zela and drawn by the game's own houses. T switches between it and the street of today.
import {hash32,readPack} from 'gen-core'
import {buildWorld,worldKinds,type PlacedHouse,type World,type XYZ} from 'world-builder'
import type {Group,MeshStandardMaterial,Object3D} from 'three/webgpu'
import {houses as today} from '../bolivar/build'
import {height,inside,street,walls} from '../bolivar/layout'
import {drawStreets,type House} from '../jerusalen/street'
import {layoutOf,styles,type Style} from '../northPilot/houses'
import {relight} from '../fixtureLight'
import head from '../../content/trials/zela/pack.json'
import streets from '../../content/trials/zela/streets.json'
import rules from '../../content/trials/zela/houses.json'

export const name='zela-villalba',title='Zela a Villalba'
/** The world of the data files, or every mistake with its file and place. */
export function plan(files:{head:unknown,streets:unknown,houses:unknown}={head,streets,houses:rules}):World{
  const {pack,diagnostics}=readPack(files.head,{'streets.json':files.streets,'houses.json':files.houses},worldKinds)
  const built=pack?buildWorld(pack):{world:undefined,diagnostics}
  if(!built.world)throw Error(built.diagnostics.map(d=>`${d.file}${d.at} ${d.message}`).join('\n'))
  return built.world
}
/** A house of world-builder in the words of the game's drawing. world-builder decides the lot, type, colour, height and
 * door. The drawing decides the windows by its own rules, so single openings of the data file do not show here. */
export function dressed(h:PlacedHouse,left:boolean,right:boolean):House<typeof name>{
  const {design}=h,style=design.style as Style
  if(!styles.includes(style))throw Error(`${h.id}: the game cannot draw ${style}`)
  // The two walls of a lot in the slight bend are drawn as one.
  // A row of world-builder ends up to 70 cm before the corner of its street. The house there goes on to the game's corner.
  const row=walls.filter(w=>w.street===name&&(w.side==='left')===h.id.includes('/left/')),end=(from:'a'|'b',p:XYZ):XYZ=>{
    const w=row.reduce((m,w)=>Math.hypot(w[from].x-p[0],w[from].z-p[2])<Math.hypot(m[from].x-p[0],m[from].z-p[2])?w:m)
    return [w[from].x,p[1],w[from].z]
  }
  const a=left?end('b',h.walls[0]!.left):h.walls[0]!.left,b=right?end('a',h.walls.at(-1)!.right):h.walls.at(-1)!.right,width=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/width,dz=(b[2]-a[2])/width
  const wall={x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,nx:-dz,nz:dx,width}
  // Doors keep their place as closely as the bays of the drawing allow.
  const [w,,bay]=design.entry.split('/').map(Number) as [number,number,number],before=design.walls.slice(0,w).reduce((s,q)=>s+q.width,0),own=design.walls[w]!
  const wanted=before+(bay+.5)*own.width/own.bays,{bays,at}=layoutOf(style,width)
  const entry=Array.from({length:bays},(_,i)=>i).reduce((best,i)=>Math.abs(at(i)-wanted)<Math.abs(at(best)-wanted)?i:best,0)
  return {id:h.id,street:name,wall,left,right,style,family:'house',seed:hash32(h.id)%10000,wash:Number.parseInt(design.wall.slice(1),16),height:design.height,
    door:at(entry)-width/2,plan:{id:h.id,floors:design.floors as 1|2,bays,entry,gallery:style==='iron'||style==='timber',lampInset:.8,shop:{door:2.2,pier:.6}}}
}
export function built(world=plan()){
  return (['left','right'] as const).flatMap(side=>{
    const row=world.houses.filter(h=>h.id.startsWith(`zela/0/${side}/`)).sort((a,b)=>Number(a.id.split('/')[3])-Number(b.id.split('/')[3]))
    return row.map((h,i)=>dressed(h,i===0,i===row.length-1))
  })
}

type Lamps={x:number,z:number}[]
/** Adds the second version beside the first and gives the switch. `lights` are the street lamps of the whole grid. */
export function compareZela(grid:Group,source:MeshStandardMaterial,lights:readonly {x:number,z:number}[]){
  const of=(s:string)=>s===name||s==='villalba-2',kept=today.filter(h=>h.street==='villalba-2')
  const draw=(houses:readonly House<string>[])=>drawStreets(source,'',houses,walls,[{title,has:of}],(x,z)=>inside(x,z)?height(x,z):street(x,z),(z,x)=>street(x,z))
  const began=performance.now(),next=draw([...built(),...kept]),ms=performance.now()-began
  const old=grid.children.filter(c=>c.name.startsWith(title+' ')),pieces=[...next.group.children] as Object3D[]
  for(const piece of pieces){
    const twin=old.find(o=>o.name===piece.name)!
    piece.name=piece.name.replace(title,'Zela de prueba')
    // Shown from the same places as its twin, whose rule stands in blocks.ts.
    let chosen=false
    const rule=Object.getOwnPropertyDescriptor(twin,'visible')!.value as boolean
    let seen=rule
    Object.defineProperty(twin,'visible',{get:()=>seen&&!chosen,set(v:boolean){seen=v},configurable:true})
    Object.defineProperty(piece,'visible',{get:()=>seen&&chosen,set(){},configurable:true})
    piece.userData.choose=(on:boolean)=>{chosen=on}
    grid.add(piece)
  }
  // Only the lamps of these houses move. The posts of the rest of the grid stay.
  const mine=draw(today.filter(h=>of(h.street))).lights,near=(l:{x:number,z:number})=>mine.some(m=>Math.hypot(m.x-l.x,m.z-l.z)<.01)
  const lamps:Record<'today'|'built',Lamps>={today:lights.filter(near),built:next.lights}
  const label=document.createElement('div')
  label.style.cssText='position:fixed;z-index:40;left:50%;bottom:14px;transform:translateX(-50%);padding:6px 12px;border-radius:6px;background:rgba(14,16,20,.82);color:#fff;font:13px/1.4 system-ui;pointer-events:none'
  let on=false
  const set=(want:boolean)=>{
    if(want!==on){
      relight(lamps[on?'built':'today'],lamps[want?'built':'today'])
      on=want
      for(const p of pieces)(p.userData.choose as (on:boolean)=>void)(on)
    }
    label.textContent=`Calle Zela: ${on?'NUEVA (world-builder)':'ACTUAL'} · T cambia`
    return on
  }
  set(false)
  document.body.append(label)
  window.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)set(!on)})
  // ?play&zela begins in the street.
  if(new URLSearchParams(location.search).has('zela')){
    const wait=setInterval(()=>{
      const debug=(window as unknown as {__aqpDebug?:{state():{walking:boolean},go(place:'zela'):unknown}}).__aqpDebug
      if(debug?.state().walking){clearInterval(wait);debug.go('zela')}
    },200)
  }
  const api={set,get on(){return on},ms,label,lamps,cost:()=>Object.fromEntries((['old','new'] as const).map(k=>[k,(k==='old'?old:pieces).map(m=>{
    let triangles=0,bytes=0
    m.traverse(o=>{const g=(o as unknown as {geometry?:{index:{count:number,array:{byteLength:number}}|null,attributes:Record<string,{array:{byteLength:number}}>,instanceCount?:number}}).geometry
      if(!g)return
      const many=Number.isFinite(g.instanceCount)?g.instanceCount!:1
      triangles+=(g.index?.count??0)/3*many;bytes+=(g.index?.array.byteLength??0)+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)})
    return {name:m.name,triangles,bytes}
  })]))}
  ;(window as unknown as {__zela:typeof api}).__zela=api
  return api
}
