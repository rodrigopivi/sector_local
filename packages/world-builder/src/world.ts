// A whole place from a pack of records: streets, blocks, lots, houses and their shapes.
import {PackError,collect,pointer,type Diagnostic,type Entry,type Kind,type Pack,type Rule} from 'gen-core'
import {overlap} from './areas.ts'
import {cutLots,formBlocks,lean,type Block,type Conflict,type CutLot,type CutOptions,type Gap,type Reserved,type SetLot} from './blocks.ts'
import {placeHouse,wallsOf,type PlacedHouse} from './frontage.ts'
import {checkStyle,designHouse,type HouseDesign,type HouseRule,type Style} from './houses.ts'
import {line} from './line.ts'
import {sectorAt,sectorId,sectorOrigin,split,type Sector} from './sectors.ts'
import {sculptor,shapeHouse,type Sculptor,type Shapes} from './shapes.ts'
import {buildStreets,type Street,type StreetPlan} from './streets.ts'
import type {XYZ,XZ} from './units.ts'

const num=(minimum:number,maximum:number):Rule=>({type:'number',minimum,maximum}),int=(minimum:number,maximum:number):Rule=>({type:'integer',minimum,maximum}),text=(maxLength=200):Rule=>({type:'string',minLength:1,maxLength})
const list=(items:Rule,minItems:number,maxItems:number):Rule=>({type:'array',items,minItems,maxItems}),pair=(items:Rule)=>list(items,2,2),far=num(-100000,100000)
const object=(properties:Record<string,Rule>,required:string[]=Object.keys(properties)):Rule=>({type:'object',properties,required})
const ring=list(pair(far),3,1000),basis:Rule={enum:['photo','survey','map','guess']},opening=object({kind:{enum:['door','window','shop','none']},width:num(.2,20),height:num(.2,20),sill:num(0,20),balcony:{enum:[true,false]},name:text(64)},[])
const str=(v:unknown)=>String(v)

/** The kinds of record this library builds. A game adds its own beside them. */
export const worldKinds:readonly Kind[]=[
  {kind:'street',fields:{name:{rule:text(64)},line:{need:true,rule:list(list(far,3,3),2,2000)},road:{need:true,rule:num(.5,60)},walks:{need:true,rule:pair(num(0,20))},widths:{rule:list(object({at:num(0,100000),road:num(.5,60),walks:pair(num(0,20))}),1,200)},kerb:{rule:num(0,.4)},surface:{need:true,rule:text(64)},walkSurface:{rule:text(64)},
    stairs:{rule:list(object({from:num(0,100000),to:num(0,100000)}),1,50)},basis:{need:true,rule:basis},source:{rule:text()}}},
  {kind:'style',fields:{floors:{need:true,rule:pair(int(1,20))},storey:{need:true,rule:pair(num(2,10))},bay:{need:true,rule:pair(num(1,20))},least:{rule:num(1,100)},door:{need:true,rule:object({width:num(.5,10),height:num(1.5,8)})},
    window:{need:true,rule:object({width:num(.2,10),height:num(.2,8),sill:num(0,8)})},shop:{rule:object({share:num(0,1),width:num(.5,10),height:num(.5,8),sill:num(0,3)})},balconies:{rule:num(0,1)},walls:{need:true,rule:list(text(64),1,50)}}},
  // Ground that no generated lot may touch.
  {kind:'site',fields:{use:{need:true,rule:{enum:['landmark','access','building']}},ring:{need:true,rule:ring},holes:{rule:list(ring,1,50)},basis:{need:true,rule:basis},source:{need:true,rule:text()}}},
  // How lots are cut. Without `along` it holds for every block. With it, for a street that closes no block: one side of one part, or all that `part` and `side` leave open.
  // `corners`: a row along an open street reaches the corners of its street, as blocks always do. `apart`: two houses side by side differ in style, or else in wall.
  {kind:'row',fields:{along:{rule:object({street:text(64),part:int(0,999),side:{enum:['left','right']}},['street'])},width:{rule:num(2,200)},least:{rule:num(1,200)},depths:{rule:list(num(1,200),1,20)},flat:{rule:num(0,1)},corners:{rule:{enum:[true,false]}},apart:{rule:{enum:[true,false]}},styles:{need:true,rule:list(text(64),1,50)}},
    needs:r=>[...(r.styles as string[]).map((id,i)=>({at:'/styles/'+i,id,kinds:['style']})),...r.along?[{at:'/along/street',id:(r.along as {street:string}).street,kinds:['street']}]:[]]},
  // A lot in a place of the author's choice. `side` is street/part/left or right.
  {kind:'lot',fields:{side:{need:true,rule:text(100)},from:{need:true,rule:num(0,100000)},to:{need:true,rule:num(0,100000)},depth:{need:true,rule:num(1,200)},basis:{need:true,rule:basis},source:{need:true,rule:text()}},needs:r=>[{at:'/side',id:str(r.side),kinds:['street'],inside:true}]},
  // Decisions about one house. `of` is the ID of a lot.
  {kind:'house',fields:{of:{need:true,rule:text(120)},style:{rule:text(64)},floors:{rule:int(1,20)},height:{rule:num(2,100)},wall:{rule:text(64)},entry:{rule:int(0,200)},model:{rule:text(64)},basis:{need:true,rule:basis},source:{rule:text()},
    openings:{rule:list(object({at:text(20),set:opening}),1,400)}},needs:r=>[{at:'/of',id:str(r.of),kinds:['street','lot'],inside:true},...r.style===undefined?[]:[{at:'/style',id:str(r.style),kinds:['style']}]]},
]

export interface Anchor {readonly at:XYZ,/** Direction to walk in. */ readonly yaw:number,/** A place on the sidewalk before it. */ readonly approach:XYZ}
export interface World {
  readonly plan:StreetPlan
  readonly blocks:readonly Block[]
  readonly lots:readonly CutLot[]
  readonly houses:readonly PlacedHouse[]
  /** Lots without a house, because no style of their row fits, and why. */
  readonly empty:readonly {readonly id:string,readonly why:string}[]
  /** Pieces of front without a lot, and why. */
  readonly gaps:readonly Gap[]
  /** The main door of a lot is `lot/door`. A door with a name has that name too. */
  readonly anchors:{readonly [id:string]:Anchor}
  readonly sectors:readonly {readonly id:string,readonly shapes:Shapes}[]
  /** Known things that disagree. The world was built, and the author should look. */
  readonly conflicts:readonly Conflict[]
}
export interface WorldOptions {/** Size of a sector in whole metres. */ readonly sector?:number}
interface RowRecord extends CutOptions {readonly id:string,readonly corners?:boolean,readonly apart?:boolean,readonly styles:readonly string[],readonly along?:{readonly street:string,readonly part?:number,readonly side?:'left'|'right'}}

/** Builds everything or nothing. The order of records and files does not matter. */
export function buildWorld(pack:Pack,{sector=64}:WorldOptions={}):{readonly world:World|undefined,readonly diagnostics:readonly Diagnostic[]} {
  const diagnostics:Diagnostic[]=[],by=(kind:string)=>pack.entries.filter(e=>e.record.kind===kind).sort((a,b)=>a.record.id<b.record.id?-1:1)
  const failed={world:undefined,diagnostics},streets=by('street'),styles=by('style'),sites=by('site'),rows=by('row'),set=by('lot'),rules=by('house')
  /** Paths of the builders start with the place in a list. Turn it into the place in the file. */
  const placed=<T>(entries:readonly Entry[],prefix:string,call:()=>T):T|undefined=>{
    try { return call() }
    catch (e) {
      if (!(e instanceof PackError)) throw e
      const [,i,rest]=e.at.startsWith(prefix) ? /^\/(\d+)(.*)$/.exec(e.at.slice(prefix.length))??[] : [],entry=i===undefined?undefined:entries[+i]
      diagnostics.push({file:entry?.file??'',at:entry?entry.at+rest:'',code:e.code,message:e.message})
      return undefined
    }
  }
  for (const e of styles) collect(diagnostics,e,()=>checkStyle(e.record as unknown as Style))
  const plan=placed(streets,'',()=>buildStreets(streets.map(e=>e.record as unknown as Street)))
  if (!plan || diagnostics.length) return failed
  const blocks=placed([],'',()=>formBlocks(plan))
  if (!blocks) return failed

  // Which land is cut by which rule.
  const general=rows.filter(e=>!e.record.along),lands:{block:Block,row:RowRecord}[]=[]
  general.slice(1).forEach(e=>diagnostics.push({file:e.file,at:e.at,code:'duplicate',message:`${e.record.id} and ${general[0]!.record.id} both hold for every block`}))
  if (general[0]) for (const block of blocks) lands.push({block,row:general[0].record as unknown as RowRecord})
  for (const e of rows) {
    const row=e.record as unknown as RowRecord
    if (!row.along) continue
    const {street,part,side}=row.along,tell=(message:string)=>{ diagnostics.push({file:e.file,at:e.at+'/along',code:'missing',message}) }
    const edges=plan.edges.filter(x=>x.street===street && (part===undefined || x.id.split('/').at(-2)===String(part)) && (side===undefined || x.side===side))
    if (!edges.length) { tell(`${street}/${part??0}/${side??'left'} is no side of a street`);continue }
    for (const edge of edges) {
      const {id}=edge
      if (blocks.some(b=>b.sides.some(s=>s.id===id))) { tell(`${id} belongs to a block`);continue }
      const deep=(row.depths??[14])[0]!,left=edge.side==='left'
      /** The corner at one end of the edge, and the next point of the edge around it. */
      const around=(end:0|1):{at:XYZ,next:XYZ}|undefined=>{
        const c=row.corners?plan.crossings.flatMap(c=>c.corners).find(c=>[c.leaves,c.arrives].some(e=>e.edge===id && e.end===end)):undefined
        if (!c) return undefined
        const other=c.leaves.edge===id && c.leaves.end===end?c.arrives:c.leaves,way=plan.edges.find(x=>x.id===other.edge)!.points,far=(other.end?[...way].reverse():way).find(p=>Math.hypot(p[0]-c.at[0],p[2]-c.at[2])>1)
        return far&&{at:c.at,next:far}
      }
      const [a,b]=left?[around(0),around(1)]:[around(1),around(0)],apartFrom=(p:XYZ|undefined,q:XYZ)=>p && Math.hypot(p[0]-q[0],p[2]-q[2])>.01?[p]:[]
      const plain=left?edge.points:[...edge.points].reverse(),points=[...apartFrom(a?.at,plain[0]!),...plain,...apartFrom(b?.at,plain.at(-1)!)]
      const ways=[lean(points[0],a?.next,points[0]!,points[1]!),lean(points.at(-1),b?.next,points.at(-2)!,points.at(-1)!)] as const
      const land=collect(diagnostics,e,()=>{ const l=line(points.map(p=>[p[0],p[2],p[1]] as const));return [...points.map(p=>[p[0],p[2]] as XZ),...points.map((p,i)=>{const w=i===0?ways[0]:i===points.length-1?ways[1]:undefined,c=l.corner(i,deep+.01);return w?[p[0]+w[0]*(deep+.01),p[2]+w[1]*(deep+.01)] as XZ:[c[0],c[2]] as XZ}).reverse()] })
      if (land) lands.push({block:{id:'row:'+row.id+(edges.length>1?':'+id:''),ring:land,sides:[{id,points,...a||b?{beside:[a?.next,b?.next] as const}:{}}]},row})
    }
  }
  const reserved=sites.map((e):Reserved=>{ const r=e.record as unknown as {id:string,use:Reserved['kind'],ring:readonly XZ[],holes?:readonly (readonly XZ[])[],source:string};return {id:r.id,kind:r.use,source:r.source,ring:r.ring,...r.holes?{holes:r.holes}:{}} })
  const lots:{lot:CutLot,row:RowRecord}[]=[],conflicts:Conflict[]=[],gaps:Gap[]=[]
  for (const {block,row} of lands) {
    const mine=set.filter(e=>block.sides.some(s=>s.id===e.record.side)),near=reserved.map((r,i)=>({r,e:sites[i]!})).filter(({r})=>overlap(r,{ring:block.ring})>0)
    // Rows on open land may meet each other. What was cut before stays.
    const before=lots.filter(l=>overlap(l.lot,{ring:block.ring})>0).map((l):Reserved=>({id:l.lot.id,kind:'building',source:'cut before',ring:l.lot.ring}))
    const options:CutOptions={...row.width===undefined?{}:{width:row.width},...row.least===undefined?{}:{least:row.least},...row.depths?{depths:row.depths}:{},...row.flat===undefined?{}:{flat:row.flat},reserved:[...near.map(n=>n.r),...before],set:mine.map(e=>e.record as unknown as SetLot)}
    const result=placed(mine,'/set',()=>cutLots(block,options))
    if (!result) continue
    lots.push(...result.lots.map(lot=>({lot,row})));gaps.push(...result.gaps);conflicts.push(...result.conflicts.filter(c=>!before.some(b=>b.id===c.id || b.id===c.with)))
  }
  const used=new Set(lands.flatMap(l=>l.block.sides.map(s=>s.id)))
  for (const e of set) if (!used.has(str(e.record.side))) diagnostics.push({file:e.file,at:e.at+'/side',code:'missing',message:`No row cuts lots along ${str(e.record.side)}`})
  if (diagnostics.length) return failed

  const own=new Map<string,Entry>()
  for (const e of rules) {
    const of=str(e.record.of),other=own.get(of)
    if (other) diagnostics.push({file:e.file,at:e.at+'/of',code:'duplicate',message:`${other.record.id} already decides about ${of}`})
    else if (!lots.some(l=>l.lot.id===of)) diagnostics.push({file:e.file,at:e.at+'/of',code:'missing',message:`${of} is no lot. Lots of this pack begin with ${lots.slice(0,3).map(l=>l.lot.id).join(', ')}`})
    else own.set(of,e)
  }
  const catalogue=new Map(styles.map(e=>[e.record.id,e.record as unknown as Style])),houses:PlacedHouse[]=[],empty:{id:string,why:string}[]=[],anchors:Record<string,Anchor>={}
  // The neighbours are kept apart as if no author had decided anything, so a decision never reaches the next house.
  const drawn=(lot:CutLot,row:RowRecord,rule:HouseRule|undefined,unlike:HouseDesign|undefined,names=row.styles)=>designHouse({id:lot.id,walls:wallsOf(lot),...rule?{rule}:{},...unlike?{unlike}:{}},{styles:names.map(n=>catalogue.get(n)!),seed:pack.head.seed,generator:pack.head.generator,pack:pack.head.id})
  const beside=new Map<string,HouseDesign>(),ordered=lots.filter(l=>l.row.apart).sort((a,b)=>a.lot.side<b.lot.side?-1:a.lot.side>b.lot.side?1:a.lot.from-b.lot.from)
  let last:{lot:CutLot,design:HouseDesign}|undefined
  for (const {lot,row} of ordered) {
    const before:HouseDesign|undefined=last && last.lot.side===lot.side && lot.from-last.lot.to<1?last.design:undefined
    if (before) beside.set(lot.id,before)
    try { last={lot,design:drawn(lot,row,undefined,before)} }
    catch (error) { if (!(error instanceof PackError)) throw error;last=undefined }
  }
  for (const {lot,row} of lots) {
    const e=own.get(lot.id),record=e?.record as (Omit<HouseRule,'openings'>&{openings?:readonly {at:string,set:NonNullable<HouseRule['openings']>[string]}[]})|undefined
    const rule:HouseRule|undefined=record&&{...record,openings:Object.fromEntries((record.openings??[]).map(o=>[o.at,o.set]))}
    // A style an author asks for need not be one of the row.
    const names=[...new Set([...row.styles,...rule?.style?[rule.style]:[]])]
    const make=()=>placeHouse(lot,drawn(lot,row,rule,beside.get(lot.id),rule?.style?names:row.styles))
    let house:PlacedHouse|undefined
    try { house=make() }
    catch (error) {
      if (!(error instanceof PackError)) throw error
      if (!e) { empty.push({id:lot.id,why:error.message});continue }
      // Openings are a list in the file and named by their place in the house.
      const at=record?.openings?.findIndex(o=>error.at==='/openings'+pointer(o.at))??-1
      diagnostics.push({file:e.file,at:e.at+(at>=0?`/openings/${at}`:error.at),code:error.code,message:error.message})
    }
    if (!house) continue
    houses.push(house)
    for (const d of house.doors) {
      const anchor={at:d.at,yaw:d.yaw,approach:d.approach}
      if (d.id===`${lot.id}/${house.design.entry}`) anchors[lot.id+'/door']=anchor
      if (d.name) {
        if (anchors[d.name]) diagnostics.push({file:e!.file,at:e!.at+'/openings',code:'duplicate',message:`Two doors are called ${d.name}`})
        anchors[d.name]=anchor
      }
    }
  }
  if (diagnostics.length) return failed

  const parts=new Map<string,Sculptor>(),of=(s:Sector)=>{ const id=sectorId(s),old=parts.get(id);if (old) return old;const made=sculptor(sectorOrigin(s));parts.set(id,made);return made }
  for (const f of plan.floors) for (const p of split(f.corners,sector)) of(p.sector).piece(f.surface,f.feature,p.corners)
  const middle=(ps:readonly (readonly number[])[],k:number)=>ps.reduce((sum,p)=>sum+p[k]!,0)/ps.length
  for (const f of plan.faces) of(sectorAt(middle(f.corners,0),middle(f.corners,2),sector)).piece(f.surface,f.feature,f.corners)
  for (const h of houses) shapeHouse(of(sectorAt(middle(h.solid.ring,0),middle(h.solid.ring,1),sector)),h)
  return {diagnostics,world:{plan,blocks,lots:lots.map(l=>l.lot),houses,empty,gaps,anchors,conflicts,sectors:[...parts].sort((a,b)=>a[0]<b[0]?-1:1).map(([id,s])=>({id,shapes:s.finish()}))}}
}
