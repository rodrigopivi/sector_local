// What a house looks like: storeys, height, colour and openings, from a style.
// A style is data. This file knows no particular town and draws nothing.
import {fail,pointer,streams} from 'gen-core'

export type Range=readonly [least:number,most:number]
export interface Style {
  readonly id:string
  readonly floors:Range
  /** Height of one storey in metres. */
  readonly storey:Range
  /** Wanted width of a bay, from one opening to the next. */
  readonly bay:Range
  /** Narrowest wall this style can stand on. Two bays when left out. */
  readonly least?:number
  /** Widths and heights of openings. `sill` is the height above the floor of the storey. */
  readonly door:{readonly width:number,readonly height:number}
  readonly window:{readonly width:number,readonly height:number,readonly sill:number}
  /** Ground floor bays that become shop windows, as a share of 0 to 1. */
  readonly shop?:{readonly share:number,readonly width:number,readonly height:number,readonly sill:number}
  /** Upper bays that get a balcony, as a share of 0 to 1. */
  readonly balconies?:number
  /** Names of materials or colours. The game decides what they look like. */
  readonly walls:readonly string[]
}
export type OpeningKind='door'|'window'|'shop'|'none'
/** Changes to one opening. Its ID is wall/storey/bay, counted from 0, the bay from the left as seen from the street. */
export interface OpeningRule {readonly kind?:OpeningKind,readonly width?:number,readonly height?:number,readonly sill?:number,readonly balcony?:boolean,
  /** A name for missions and people. The opening then stays even where the ground covers it, or the house is refused. */
  readonly name?:string}
/** What an author has decided about a house. All else comes from the style. */
export interface HouseRule {
  readonly style?:string,readonly floors?:number,readonly height?:number,readonly wall?:string
  /** Bay of the main door, on the widest wall. */
  readonly entry?:number
  readonly openings?:{readonly [id:string]:OpeningRule}
  /** A model that stands here instead, such as a landmark. The lot keeps its ground and its door. */
  readonly model?:string
  readonly source?:string
}
export interface Opening {
  readonly id:string,readonly wall:number,readonly floor:number,readonly bay:number
  readonly kind:'door'|'window'|'shop'
  /** Metres from the left end of the wall seen from the street, and above the floor of the house. */
  readonly left:number,readonly right:number,readonly bottom:number,readonly top:number
  readonly balcony:boolean
  readonly name?:string
}
export interface HouseDesign {
  readonly id:string
  readonly style:string
  readonly model?:string
  readonly wall:string
  readonly floors:number
  /** From the floor of the house to its top. */
  readonly height:number
  readonly storey:number
  /** Widths of the street walls and the number of bays in each. */
  readonly walls:readonly {readonly width:number,readonly bays:number}[]
  /** ID of the main door. */
  readonly entry:string
  readonly openings:readonly Opening[]
  /** Which decisions were an author's. */
  readonly set:readonly string[]
}
export interface HouseInput {
  readonly id:string
  /** Widths of the walls along the street, from the left as seen from the street. More than one where the street bends. */
  readonly walls:readonly number[]
  readonly rule?:HouseRule
  /** The house beside it. Another style is taken if one fits, and else another wall if the style has one. What a rule names stays. */
  readonly unlike?:{readonly style:string,readonly wall:string}
}
export interface Catalogue {readonly styles:readonly Style[],readonly seed:number,readonly generator:number,readonly pack:string
  /** Label of the random streams. Changing it changes every house. */
  readonly label?:string}

/** Wall that stays beside an opening and above it. */
const PIER=.3,LINTEL=.25
const leastOf=(s:Style)=>s.least??s.bay[0]*2
export function checkStyle(s:Style,at='') {
  const range=(r:Range,name:string,least:number)=>{ if (!(r[0]>=least && r[1]>=r[0])) fail('style',at+'/'+name,`${s.id} needs [least, most] from ${least}`) }
  range(s.floors,'floors',1);range(s.storey,'storey',2.2);range(s.bay,'bay',1)
  if (!s.floors.every(Number.isInteger)) fail('style',at+'/floors',`${s.id} needs whole storeys`)
  if (!s.walls.length) fail('style',at+'/walls',`${s.id} needs a wall`)
  const low=s.storey[0]
  for (const [name,o] of [['door',{...s.door,sill:0}],['window',s.window],...s.shop?[['shop',s.shop] as const]:[]] as const) if (!(o.width>0 && o.height>0 && o.sill>=0 && o.width+2*PIER<=s.bay[0]+1e-9 && o.sill+o.height+LINTEL<=low+1e-9)) fail('style',at+'/'+name,`${s.id} needs an opening that fits its narrowest bay and lowest storey, with ${PIER} m of wall beside it and ${LINTEL} m above`)
}

/** The same input always gives the same house, and a rule changes only what it names. */
export function designHouse({id,walls,rule={},unlike}:HouseInput,{styles,seed,generator,pack,label='world-builder/1'}:Catalogue):HouseDesign {
  const say=(path:string,message:string):never=>fail('house',path,`${id}${rule.source?` (${rule.source})`:''} ${message}`)
  styles.forEach((s,i)=>checkStyle(s,pointer('styles',i)))
  const random=streams(label),draw=(feature:string)=>random.stream({generatorVersion:generator,worldSeed:seed,packId:pack,recordId:id,feature})
  if (!walls.length || walls.some(w=>!(w>0))) say('/walls','needs walls with a width')
  const widest=walls.reduce((best,w,i)=>w>walls[best]!+1e-9?i:best,0),wide=walls[widest]!
  const fits=styles.filter(s=>wide>=leastOf(s)),chosen=rule.style===undefined ? undefined : styles.find(s=>s.id===rule.style)??say('/style',`asks for ${rule.style}, which is no style here`)
  if (!chosen && !fits.length) say('/walls',`is ${wide.toFixed(2)} m wide, too narrow for every style`)
  if (chosen && wide<leastOf(chosen)) say('/style',`is ${wide.toFixed(2)} m wide, and ${chosen.id} needs ${leastOf(chosen)}`)
  const others=fits.filter(s=>s.id!==unlike?.style),style=chosen??draw('style').pick(others.length?others:fits),free=style.id===unlike?.style?style.walls.filter(w=>w!==unlike.wall):[],pick=draw('look'),bayWidth=pick.range(...style.bay),storeyDrawn=pick.range(...style.storey),floorsDrawn=style.floors[0]+pick.int(style.floors[1]-style.floors[0]+1),wallDrawn=pick.pick(free.length?free:style.walls)
  const floors=rule.floors??floorsDrawn
  if (!(Number.isInteger(floors) && floors>=1)) say('/floors','needs whole storeys')
  const height=rule.height??Math.round(storeyDrawn*floors*20)/20,storey=height/floors
  const plan=walls.map(width=>{
    // The nearest number of bays that keeps each of them wide enough. A short return may have none.
    const most=Math.floor(width/style.bay[0]+1e-9)
    return {width,bays:Math.min(most,Math.max(1,Math.round(width/bayWidth)))}
  })
  const bays=plan[widest]!.bays,entry=rule.entry??draw('entry').int(bays)
  if (!(Number.isInteger(entry) && entry>=0 && entry<bays)) say('/entry',`has bays 0 to ${bays-1}`)
  const main=`${widest}/0/${entry}`,rules=rule.openings??{},openings:Opening[]=[],used=new Set<string>()
  plan.forEach(({width,bays},wall)=>{
    for (let floor=0;floor<floors;floor++) for (let bay=0;bay<bays;bay++) {
      const key=`${wall}/${floor}/${bay}`,at='/openings'+pointer(key),own=rules[key],luck=draw('opening '+key),isShop=luck.range(0,1)<(style.shop?.share??0),hasBalcony=luck.range(0,1)<(style.balconies??0),step=width/bays,centre=(bay+.5)*step
      used.add(key)
      const kind=own?.kind??(key===main?'door':!floor && isShop?'shop':'window')
      if (key===main && kind!=='door') say(at,'is the main door. Move it with entry')
      if (kind==='none') { if (own?.name) say(at,'has a name but no opening');continue }
      if (kind==='shop' && !style.shop) say(at,`asks for a shop window, which ${style.id} has not`)
      const usual=kind==='door'?{...style.door,sill:0}:kind==='shop'?style.shop!:style.window,o={width:own?.width??usual.width,height:own?.height??usual.height,sill:own?.sill??usual.sill}
      if (kind==='door' && floor===0 && o.sill!==0) say(at,'is a door on the ground and needs no sill')
      if (!(o.width>0 && o.width+2*PIER<=step+1e-9)) say(at,`is ${o.width} m wide in a bay of ${step.toFixed(2)} m`)
      if (!(o.height>0 && o.sill>=0 && o.sill+o.height+LINTEL<=storey+1e-9)) say(at,`does not fit a storey of ${storey.toFixed(2)} m`)
      const balcony=floor>0 && (own?.balcony??hasBalcony)
      openings.push({id:key,wall,floor,bay,kind,left:centre-o.width/2,right:centre+o.width/2,bottom:floor*storey+o.sill,top:floor*storey+o.sill+o.height,balcony,...own?.name?{name:own.name}:{}})
    }
  })
  for (const key of Object.keys(rules)) if (!used.has(key)) say('/openings'+pointer(key),'is no opening of this house')
  return {id,style:style.id,...rule.model?{model:rule.model}:{},wall:rule.wall??wallDrawn,floors,height,storey,walls:plan,entry:main,openings,set:[...(['style','floors','height','wall','entry','model'] as const).filter(k=>rule[k]!==undefined),...Object.keys(rules).map(k=>'openings/'+k)]}
}
