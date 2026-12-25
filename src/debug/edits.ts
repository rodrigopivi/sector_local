// ENG_12. Changes to placements that already have a definition, as data. No scene here, so tools and tests use it too.
import {canonical,checkShape,fail,parseDocument,pointer,type Rule,type Schema} from 'gen-core'
import {portalDimensions} from '../portalStairs'
import {precinct} from '../sanFrancisco/contracts'
import {collisionLayout,groundSampler,type Block} from '../traversal'
import {BIKE,parkedBicycles,parkedBlock,type ParkedBicycle} from '../vehicles/parking'
import {surfaceAt} from '../vehicles/surface'

/** What may change. The rest of a definition, its ID first of all, stays. */
export type Fields=Pick<ParkedBicycle,'x'|'z'|'yaw'|'steer'|'frame'|'paint'|'basket'>
/** The changed fields of each changed bicycle, by ID. Empty means as defined. */
export type Edits={readonly [id:string]:Partial<Fields>}

const number=(minimum:number,maximum:number):Rule=>({type:'number',minimum,maximum})
const RULES:Record<keyof Fields,Rule>={x:number(-1000,1000),z:number(-1000,1000),yaw:number(-3.1416,3.1416),steer:number(-.6,.6),
  frame:{enum:['diamond','step']},paint:{type:'integer',minimum:0,maximum:0xffffff},basket:{enum:['wicker','wire',null]}}
const object=(properties:Record<string,Rule>,required:string[]=[]):Rule=>({type:'object',properties,required})
const change=object({from:object(RULES),to:object(RULES)},['from','to'])
const SCHEMA:Schema={$defs:{},...object({format:{const:1},kind:{const:'parked-bicycles'},
  changes:object(Object.fromEntries(parkedBicycles.map(b=>[b.id,change])))},['format','kind','changes'])}

const defined=(id:string)=>parkedBicycles.find(b=>b.id===id)!
const places=['x','z','yaw'] as const
const moves=(fields:Partial<Fields>)=>places.some(k=>k in fields)
/** Millimetres, and a tenth of a milliradian. */
const step=(field:string)=>field==='yaw'||field==='steer'?1e4:1e3
const same=(field:string,a:unknown,b:unknown)=>a===b||typeof a==='number'&&typeof b==='number'&&Math.round(a*step(field))===Math.round(b*step(field))
export const edited=(id:string,edits:Edits):ParkedBicycle=>({...defined(id),...edits[id]})

/** The edits with `fields` set on one bicycle. Rounds, and drops what is as defined. */
export function set(edits:Edits,id:string,fields:Partial<Fields>):Edits{
  const base=defined(id) as unknown as Record<string,unknown>,next:Record<string,unknown>={}
  for(const [k,v] of Object.entries({...edits[id],...fields})){
    let value=v
    if(k==='yaw'&&typeof v==='number'){
      value=Math.atan2(Math.sin(v),Math.cos(v))
      // The two names of the half turn are one.
      if(value as number<5e-5-Math.PI)value=Math.PI
    }
    if(!same(k,value,base[k]))next[k]=typeof value==='number'?Math.round(value*step(k))/step(k):value
  }
  const {[id]:_,...rest}=edits
  return canonical(Object.keys(next).length?{...rest,[id]:next as Partial<Fields>}:rest)
}

/** Two boxes on the ground, with a margin between them. */
function touch(a:Block,b:Block,margin:number){
  const x=b.x-a.x,z=b.z-a.z
  return [a,b].every(o=>[[o.c,-o.s],[o.s,o.c]].every(([u,v])=>{
    const half=(k:Block)=>Math.abs(k.c*u!-k.s*v!)*k.w+Math.abs(k.s*u!+k.c*v!)*k.d
    return Math.abs(x*u!+z*v!)<=half(a)+half(b)+margin
  }))
}
let world:{others:Block[],ground:ReturnType<typeof groundSampler>}|undefined
function surroundings(){
  if(world)return world
  const {blocks,bicycles}=collisionLayout(portalDimensions.bays,portalDimensions.floor),own=new Set(bicycles.values())
  return world={others:blocks.filter(b=>!own.has(b)),ground:groundSampler()}
}
/** Throws a PackError at the first edit that the plaza cannot take. The margins are those of the tests of the definitions. */
export function check(edits:Edits){
  const {others,ground}=surroundings()
  for(const [id,fields] of Object.entries(edits)){
    checkShape({$defs:{},...object({changes:object({[id]:object(RULES)})})},[],{changes:{[id]:fields}})
    if(!moves(fields))continue
    const at=pointer('changes',id),base=defined(id),b=edited(id,edits),box=parkedBlock(b)
    if(base.stand==='lamp')fail('lamp',at,'Its place comes from the lamp it leans on')
    if(b.plaza==='main'?Math.max(Math.abs(b.x),Math.abs(b.z))>46:b.z>precinct.south||b.x>precinct.divide)fail('outside',at,'Outside its plaza')
    for(const end of [-1,1]){
      const p={x:b.x+Math.sin(b.yaw)*end*BIKE.wheelbase/2,z:b.z+Math.cos(b.yaw)*end*BIKE.wheelbase/2},y=ground(p)
      if(y===undefined||Math.abs(y-ground(base)!)>.01||surfaceAt(p,y)!=='paving')fail('paving',at,'A wheel is off the paving')
    }
    if(others.some(o=>touch(box,o,.05)))fail('obstacle',at,'Touches an obstacle')
    for(const o of parkedBicycles)if(o.id!==id&&touch(box,parkedBlock(edited(o.id,edits)),.12))fail('bicycle',at,'Touches '+o.id)
  }
}

/** The edits as a patch: only what changed, with the value it replaces. */
export function writePatch(edits:Edits){
  const changes=Object.fromEntries(Object.entries(edits).map(([id,to])=>{
    const base=defined(id)
    return [id,{from:Object.fromEntries(Object.keys(to).map(k=>[k,base[k as keyof Fields]])),to}]
  }))
  return JSON.stringify({format:1,kind:'parked-bicycles',changes},null,1)+'\n'
}
/** Reads a patch whole or throws. A definition that has changed since is a reason to refuse. */
export function readPatch(text:string):Edits{
  const patch=parseDocument(text,65536)
  checkShape(SCHEMA,[],patch)
  let edits:Edits={}
  for(const [id,{from,to}] of Object.entries((patch as {changes:Record<string,{from:Edits[string],to:Edits[string]}>}).changes)){
    const at=pointer('changes',id),base=defined(id)
    if(Object.keys(from).sort().join()!==Object.keys(to).sort().join())fail('patch',at,'"from" and "to" name different fields')
    for(const [k,v] of Object.entries(from))if(v!==base[k as keyof Fields])fail('stale',at+pointer('from',k),'The definition has '+JSON.stringify(base[k as keyof Fields])+' now')
    edits=set(edits,id,to)
  }
  check(edits)
  return edits
}

/** Every state since the start, for undo and redo. States are never changed, only replaced. */
export function history(){
  let states:Edits[]=[{}],at=0
  return {
    get now(){return states[at]!},
    get canUndo(){return at>0},
    get canRedo(){return at<states.length-1},
    push(next:Edits){
      if(JSON.stringify(next)===JSON.stringify(states[at]))return
      states=[...states.slice(0,at+1),next];at++
    },
    undo(){if(at>0)at--},
    redo(){if(at<states.length-1)at++},
  }
}
