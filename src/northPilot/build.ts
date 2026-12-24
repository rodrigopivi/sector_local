// GEO_08 • Playable comparison of the generated northern lots.
//
// Eleven lots from GEO_06 replace parts of eleven houses. The generated walls
// stand on the existing wall line, so streets, collision, camera, residents
// and saves stay as they are. The house a lot cuts keeps its look on the
// remaining width. Both versions are built once and only visibility changes.
import {DirectionalLight,Group,Mesh,type BufferGeometry,type Material,type MeshStandardMaterial,type Scene} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coursedStone,facadeWriter,streetBatch,windowGlass,type StreetBatch} from '../streetFacade'
import {houseParts,partNodes,sharedParts,type Parts} from '../houseParts'
import {shopSigns} from '../santaCatalina/shops'
import {stream} from '../generative/identity'
import {linkFloor} from '../crossStreets/layout'
import {catalinaFloor} from '../santaCatalina/layout'
import {drawHouse,layoutOf,rules,styles,type Style} from './houses'
import data from './lots.json'

export type Lot=typeof data.lots[number]
type Wall={x:number,z:number,nx:number,nz:number,width:number}
type Signs=ReturnType<typeof shopSigns>
/** Draw the existing house on a wall that may be narrower than its own. */
type Draw=(masonry:StreetBatch,glass:StreetBatch,signs:Signs,wall:Wall)=>void
/** World height of a point the writer placed at y above the wall base. */
type Level=(x:number,y:number,z:number)=>number
const kinds=['stone','glass','signs'] as const
type Side={[K in typeof kinds[number]]:BufferGeometry[]}&{/** One copy of the repeated parts, for houses that stand level. */ shared?:Parts|undefined}

/** A part of a wall, from and to counted from its left end. */
export function part(w:Wall,from:number,to:number):Wall{
  const u=(from+to-w.width)/2
  return {x:w.x+w.nz*u,z:w.z-w.nx*u,nx:w.nx,nz:w.nz,width:to-from}
}

const families=['house','gallery','shop'] as const
const washes=[0xede3d2,0xd9ac65,0xe2b295,0xf5efdf]
/**
 * The GEO_07 rules for one lot, on its wall width without a forecourt.
 * least: storeys of the house it replaces, so a row does not lose its skyline.
 * GEO_12: most houses then take a type and a colour after the photographs.
 * near: houses beside this one. It looks like none of them.
 * most: storeys at most, for a house that has to stay low.
 */
export function design(id:string,width:number,worldSeed:number,least=1,near:readonly {style?:Style|undefined,wash:number}[]=[],most=2){
  const old=plain(id,width,worldSeed,least)
  const rng=stream({generatorVersion:1,worldSeed,packId:'geo.north',recordId:id,feature:'style'})
  // The first look stays in use for one house in five.
  const kept=old.plan.floors<=most&&near.every(h=>h.style)&&rng.range(0,1)<.2
  const open=styles.filter(s=>rules[s].floors===Math.min(most,old.plan.floors)&&width>=rules[s].least&&near.every(h=>h.style!==s))
  const turn=rng.int(1000),shade=rng.int(1000),up=rng.range(0,1),seat=rng.int(1000)
  if(kept||!open.length)return {...old,style:undefined}
  const style=open[turn%open.length]!,{washes,height}=rules[style]
  const free=washes.filter(w=>near.every(h=>h.wash!==w))
  const {bays,at}=layoutOf(style,width),entry=seat%bays
  return {...old,style,wash:(free.length?free:washes)[shade%(free.length||washes.length)]!,height:height[0]+(height[1]-height[0])*up,
    door:at(entry)-width/2,plan:{...old.plan,floors:rules[style].floors,bays,entry,gallery:style==='iron'||style==='timber'}}
}
/** Draw a designed house on its wall, at level zero. */
export function drawDesign(m:StreetBatch,g:StreetBatch,s:Signs,wall:Wall,{style,height,wash,seed,plan}:ReturnType<typeof design>){
  if(style)drawHouse(m,g,s,wall,{style,height,wash,seed,entry:plan.entry})
  else facadeWriter(m,g,true,s,true)(wall.x,wall.z,wall.nx,wall.nz,wall.width,height,seed,true,0,wash,undefined,plan)
}
function plain(id:string,width:number,worldSeed:number,least:number){
  const rng=stream({generatorVersion:1,worldSeed,packId:'geo.north',recordId:id,feature:'frontage'})
  const family=rng.pick(families)
  const floors=Math.max(least,family==='shop'?1:2),bays=Math.max(1,Math.floor(width/2.9)),entry=rng.int(bays)
  let seed=rng.int(10000)
  // The second door is narrower. Keep it off the main bay.
  // A shop with a third bay needs at least one shop window.
  const doors=()=>bays>1&&(seed+2)%bays===entry
  const window=(i:number)=>i!==entry&&i!==(seed+2)%bays&&seed%3!==0&&(i+seed)%2===0
  while(doors()||(family==='house'&&seed%4===1)||
    (family==='shop'&&bays>2&&!Array.from({length:bays},(_,i)=>i).some(window)))seed++
  const wash=rng.pick(washes)
  const height=floors*rng.range(4.1,4.9)
  return {family,seed,wash,height,door:(entry+.5)*width/bays-width/2,
    plan:{id,floors,bays,entry,gallery:family==='gallery',lampInset:.8,shop:{door:2.2,pier:.6}}}
}
const sidewalk=(x:number,z:number)=>linkFloor(x,z)??catalinaFloor(x,z)

export function northPilot(stone:MeshStandardMaterial,mode:'study'|'control',worldSeed=42){
  const waiting=new Map(data.lots.map(l=>[l.house,l]))
  const make=(shared?:Parts):Side=>({stone:[],glass:[],signs:[],shared})
  const sectors=new Map(data.lots.map(l=>[l.sector,{control:make(),study:make(sharedParts()?houseParts():undefined)}]))
  const houses:(ReturnType<typeof design>&{id:string,sector:string,wall:Wall,threshold:number,base:number})[]=[]
  /** `level` follows the slope at every point. A house with a doorstep of its own gives `base` and shares its parts (DCC_26). */
  function add(side:Side,level:Level,draw:(m:StreetBatch,g:StreetBatch,s:Signs)=>void,base?:number){
    const m=streetBatch(true,false,base===undefined?undefined:side.shared),g=streetBatch(false,true),s=shopSigns()
    draw(m,g,s)
    if(base!==undefined)side.shared?.lift(base)
    const geometries:[typeof kinds[number],BufferGeometry|undefined][]=[['stone',m.mesh(undefined as unknown as Material).geometry],
      ['glass',g.mesh(undefined as unknown as Material).geometry],['signs',s.build(()=>0)?.geometry]]
    for(const [kind,geometry] of geometries){
      const p=geometry?.getAttribute('position')
      if(!geometry||!p?.count)continue
      for(let i=0;i<p.count;i++)p.setY(i,level(p.getX(i),p.getY(i),p.getZ(i)))
      side[kind].push(geometry)
    }
  }
  /** Take over one existing house. False leaves it to the caller. */
  function take(house:string,wall:Wall,level:Level,draw:Draw,least=1){
    const lot=waiting.get(house)
    if(!lot)return false
    waiting.delete(house)
    const {control,study}=sectors.get(lot.sector)!
    add(control,level,(m,g,s)=>draw(m,g,s,wall))
    // The table rounds to a millimetre. Close the wall at its real end.
    const to=wall.width-lot.to<.01?wall.width:lot.to
    for(const [a,b] of [[0,lot.from],[to,wall.width]] as const)
      if(b>a)add(study,level,(m,g,s)=>draw(m,g,s,part(wall,a,b)))
    const own=part(wall,lot.from,to),spec=design(lot.id,own.width,worldSeed,least,houses.slice(-1))
    const street=(u:number)=>{
      const x=own.x+own.nz*u+own.nx*.02,z=own.z-own.nx*u+own.nz*.02,y=sidewalk(x,z)
      if(y===undefined)throw Error('No sidewalk before '+lot.id)
      return y
    }
    // The door sill is 12 cm above the base of the wall, 6 cm above the street.
    const threshold=street(spec.door)+.06,base=threshold-.12
    const low=Math.min(street(-own.width/2),street(own.width/2))-base-.3
    add(study,(_x,y)=>y+base,(m,g,s)=>{
      const {nx,nz,x,z,width}=own,{height,wash}=spec
      drawDesign(m,g,s,own,spec)
      // The mass ends 1 cm short, out of the plane of the wall behind the windows (ENV_90).
      m.box(x-4*nx,height/2-.15,z-4*nz,nx,nz,width-.02,height,6,wash,'ashlar')
      // Foundation down to the lower end of the street, flush with the plinth. It stays with the stone of the wall.
      if(low<0)m.box(x-.41*nx,low/2,z-.41*nz,nx,nz,width,-low,1.18,0x998b7a,'surround')
    },base)
    houses.push({...spec,id:lot.id,sector:lot.sector,wall:own,threshold,base})
    return true
  }
  const group=new Group(),versions={control:new Group(),study:new Group()}
  group.name='Piloto norte'
  /** Call once every street is built. */
  function finish(){
    if(waiting.size)throw Error('No house for '+[...waiting.values()].map(l=>l.id))
    const source=stone.clone()
    source.vertexColors=true
    const materials:{stone:Material,glass:Material,signs?:Material}={stone:coursedStone(source),glass:windowGlass()}
    let joinery:Material|undefined
    const sign=shopSigns()
    if(typeof document!=='undefined'){
      sign.add(0,0,0,0,1,1,0)
      materials.signs=sign.build(()=>0)!.material as Material
    }
    for(const [sector,sides] of sectors)for(const version of ['control','study'] as const)for(const kind of kinds){
      const parts=sides[version][kind],material=materials[kind]
      if(!parts.length||!material)continue
      const mesh=new Mesh(mergeGeometries(parts),material)
      mesh.name=`${sector} ${version} ${kind}`
      mesh.receiveShadow=true
      mesh.castShadow=kind!=='signs'
      versions[version].add(mesh)
      const {shared}=sides[version]
      if(kind!=='stone'||!shared?.count)continue
      const fittings=shared.mesh(joinery??=coursedStone(source,partNodes()))
      fittings.name=`${sector} ${version} parts`
      fittings.castShadow=fittings.receiveShadow=true
      mesh.add(fittings)
    }
    group.add(versions.control,versions.study)
    show(mode)
    return group
  }
  let shown=mode
  function show(next:'study'|'control',scene?:Scene){
    shown=next
    versions.study.visible=next==='study'
    versions.control.visible=next==='control'
    if(typeof document!=='undefined')document.body.dataset.north=next
    scene?.traverse(light=>{
      if(light instanceof DirectionalLight)light.shadow.needsUpdate=true
    })
  }
  /** Key N switches between the two versions in place. */
  function listen(scene:Scene){
    window.addEventListener('keydown',e=>{
      if(e.code==='KeyN'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)show(shown==='study'?'control':'study',scene)
    })
  }
  return {take,finish,show,listen,houses,group}
}
export type NorthPilot=ReturnType<typeof northPilot>
