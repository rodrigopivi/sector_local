import {FACES,castLook,misfits,seeded,type Build,type Cast,type Dress,type Look,type Misfit,type Style} from '../../residentLooks'
import type {Identity} from '../identity'
import type {Pack} from '../contracts'
import type {ResolvedAnchor,ResolvedScene} from '../resolve'
import {PackError} from '../validate'

// GEN_07 resident adapter. Pure data: no three.js, DOM or global random
// state, so it runs in Node tests and before any asset loads. It turns one
// resolved resident record plus a city-owned casting file into a ResidentSpec
// that src/residents/pilot.ts assembles on the shared bodies and atlases.
//
// The casting file (content/pilot/keeper.json) holds the record as authored,
// the portrait and build, and every registered outfit the city installs.
// A pack names an outfit by catalog resource; only registered sources with a
// casting entry can dress a resident. A dress that does not fit the body is
// replaced by the declared fallback, or rejected in strict mode.

/** Outfit entry as written in JSON: colours are "#rrggbb". */
export interface DressEntry {
  readonly outfit:string,readonly shoes:string,readonly hat:string|null,readonly hair:string|null
  readonly style:Style,readonly top:string,readonly bottom:string,readonly hairColour?:string
}
export interface Casting {
  /** Portrait and build. Without a cast the face stream picks a fitting adult portrait. */
  readonly cast?:Cast
  /** Registered outfit key → dress. */
  readonly wardrobe:{readonly [key:string]:DressEntry}
  /** Registered key worn when the requested dress does not fit this body. */
  readonly fallback?:string
}
export interface ResidentSpec {
  readonly id:string
  readonly identity:Identity
  readonly anchor:string
  /** Feet on the ground at the resolved anchor, facing −Z at yaw 0. */
  readonly transform:{readonly x:number,readonly y:number,readonly z:number,readonly yaw:number}
  /** Authored eye-level anchor (<id>.gaze) for cameras and dialogue, if the pack declares one. */
  readonly gaze:ResolvedAnchor|null
  readonly look:Look
  readonly portrait:string
  readonly outfit:{
    /** Catalog resource and registered key the pack asked for. */
    readonly resource:string,readonly requested:string
    /** Registered key actually worn. */
    readonly worn:string
    /** Why the requested dress was replaced, or null. */
    readonly substituted:readonly Misfit[]|null
  }
  readonly gesture:'none'|'nod'|'wave'
  readonly idleLook:boolean
  /** uint32 seeds of the resident's own streams (GEN_04). */
  readonly seeds:{readonly body:number,readonly face:number,readonly idle:number}
}
export interface BindOptions {
  /** Reject an unfitting dress instead of wearing the fallback. */
  readonly strict?:boolean
  /** Require an authored <id>.gaze anchor, as for a dialogue or camera target. */
  readonly gaze?:boolean
}

const fail=(code:string,at:string,detail:string):never=>{throw new PackError(code,at,detail)}
const GESTURES=['none','nod','wave'] as const
const STYLES=['plain','diamonds','bands','scarf','pack']
const DRESS_KEYS=new Set(['outfit','shoes','hat','hair','style','top','bottom','hairColour'])
const BUILD_KEYS=new Set(['height','weight','muscle','proportions','jaw','nose','mouth','chin','eyeSpacing'])
const colour=(v:unknown,at:string)=>typeof v==='string' && /^#[0-9a-f]{6}$/.test(v)?parseInt(v.slice(1),16):fail('format',at,'Expected #rrggbb')
const text=(v:unknown,at:string,nullable=false)=>typeof v==='string' && v.length>0 && v.length<=64 || nullable && v===null?v as string|null:fail('type',at,'Expected a name')

function object(v:unknown,at:string):Record<string,unknown> {
  return v && typeof v==='object' && !Array.isArray(v)?v as Record<string,unknown>:fail('type',at,'Expected an object')
}
function dress(entry:unknown,at:string):Dress {
  const e=object(entry,at)
  for(const k of Object.keys(e))if(!DRESS_KEYS.has(k))fail('unknown',at+'/'+k,'Unknown dress field')
  if(!STYLES.includes(e.style as string))fail('variant',at+'/style','Unknown style')
  return Object.freeze({outfit:text(e.outfit,at+'/outfit') as string,shoes:text(e.shoes,at+'/shoes') as string,
    hat:text(e.hat,at+'/hat',true),hair:text(e.hair,at+'/hair',true),style:e.style as Style,
    top:colour(e.top,at+'/top'),bottom:colour(e.bottom,at+'/bottom'),
    ...e.hairColour===undefined?{}:{hairColour:colour(e.hairColour,at+'/hairColour')}})
}
export const residentAppearance={FACES,castLook,misfits,seeded}

function cast(v:unknown,at:string,FACES:typeof residentAppearance.FACES):Cast {
  const c=object(v,at)
  for(const k of Object.keys(c))if(k!=='portrait' && k!=='build')fail('unknown',at+'/'+k,'Unknown cast field')
  const portrait=text(c.portrait,at+'/portrait') as string
  if(!FACES.some(f=>f.id===portrait))fail('missing',at+'/portrait','Unknown portrait '+portrait)
  if(c.build===undefined)return {portrait}
  const b=object(c.build,at+'/build')
  for(const [k,x] of Object.entries(b)){
    if(!BUILD_KEYS.has(k))fail('unknown',at+'/build/'+k,'Unknown build control')
    if(typeof x!=='number' || !Number.isFinite(x))fail('type',at+'/build/'+k,'Expected a number')
  }
  return {portrait,build:b as Build}
}

/** Check a casting file. Every dress is checked against the cast body too. */
export function readCasting(json:unknown,at='/casting',appearance=residentAppearance):{cast?:Cast,wardrobe:ReadonlyMap<string,Dress>,fallback?:string} {
  const {FACES,misfits}=appearance
  const c=object(json,at)
  for(const k of Object.keys(c))if(!['record','cast','wardrobe','fallback'].includes(k))fail('unknown',at+'/'+k,'Unknown casting field')
  const wardrobe=new Map(Object.entries(object(c.wardrobe,at+'/wardrobe')).map(([k,v])=>[k,dress(v,at+'/wardrobe/'+k)]))
  if(!wardrobe.size)fail('missing',at+'/wardrobe','Declare at least one outfit')
  const fallback=c.fallback===undefined?undefined:text(c.fallback,at+'/fallback') as string
  if(fallback!==undefined && !wardrobe.has(fallback))fail('missing',at+'/fallback','Fallback is not in the wardrobe')
  const who=c.cast===undefined?undefined:cast(c.cast,at+'/cast',FACES)
  if(who){
    const face=FACES.find(f=>f.id===who.portrait)
    if(fallback!==undefined){
      const problems=misfits(face,wardrobe.get(fallback)!)
      if(problems.length)fail('outfit',at+'/wardrobe/'+fallback,'The fallback must fit: '+problems.map(p=>p.reason).join('; '))
    }
  }
  return {...who?{cast:who}:{},wardrobe,...fallback===undefined?{}:{fallback}}
}

/**
 * Bind one resolved resident. pack is the validated pack the scene was
 * resolved from (for the outfit catalog); casting is readCasting's input.
 */
export function bindResident(pack:Pack,scene:ResolvedScene,id:string,casting:unknown,options:BindOptions={},appearance=residentAppearance):ResidentSpec {
  const {FACES,castLook,misfits,seeded}=appearance
  if(pack.id!==scene.packId || pack.contentVersion!==scene.contentVersion || pack.cityId!==scene.cityId)
    fail('version','/packId','Scene was not resolved from this pack')
  const {cast:who,wardrobe,fallback}=readCasting(casting,'/casting',appearance)
  const matches=scene.records.filter(r=>r.id===id)
  const r=matches[0]
  const at='/records/'+id
  if(!r || matches.length!==1)fail('missing',at,'Unknown resident')
  if(r!.kind!=='resident' || r!.family!=='adult')fail('kind',at,'Expected an adult resident')
  const rec=r!,t=rec.transform
  if(!rec.anchor || !t)fail('missing',at+'/anchor','A resident stands on an anchor')
  // An authored gaze must hang from this resident at a fixed height; one is optional.
  const named=scene.anchors.filter(a=>a.id===id+'.gaze')
  if(named.length>1 || named[0] && (named[0].owner!==id || named[0].frame!=='local' || named[0].ground!==null))
    fail('anchor','/anchors/'+id+'.gaze','The gaze anchor must belong to the resident, at an absolute height')
  if(options.gaze && !named.length)fail('missing','/anchors/'+id+'.gaze','Expected an eye-level gaze anchor')
  const p=rec.params
  const gesture=GESTURES.includes(p.gesture as typeof GESTURES[number])?p.gesture as ResidentSpec['gesture']:fail('variant',at+'/gesture','Unknown gesture')
  const idleLook=typeof p.idleLook==='boolean'?p.idleLook:fail('type',at+'/idleLook','Expected boolean')
  const heightM=typeof p.heightM==='number' && Number.isFinite(p.heightM)?p.heightM:fail('type',at+'/heightM','Expected metres')
  const stream=(k:'body'|'face'|'idle')=>{
    const v=rec.seeds[k]
    return Number.isInteger(v)?v!:fail('missing',at+'/seeds/'+k,'Family must declare the '+k+' stream')
  }
  const seeds={body:stream('body'),face:stream('face'),idle:stream('idle')}

  // Outfit: catalog resource → registered key → casting entry.
  const resource=pack.catalog.resources.find(x=>x.id===p.outfit)
  if(!resource || resource.kind!=='outfit')fail('kind',at+'/outfit','Expected a catalog outfit')
  const src=resource!.source
  if(src.type!=='registered')fail('asset',at+'/outfit','Only registered outfits from the shared atlas are supported')
  const requested=(src as {key:string}).key
  const wanted=wardrobe.get(requested) ?? fail('missing',at+'/outfit','No casting entry for registered outfit '+requested)

  // Portrait: cast, or a fitting adult chosen by the resident's face stream.
  let portrait=who?.portrait
  if(portrait===undefined){
    const fitting=FACES.filter(f=>!misfits(f,wanted).length)
    if(!fitting.length)fail('outfit',at+'/outfit','No portrait fits '+requested)
    portrait=fitting[seeds.face%fitting.length]!.id
  }
  const face=FACES.find(f=>f.id===portrait)
  let worn=requested,dressed=wanted,substituted:Misfit[]|null=null
  const problems=misfits(face,wanted)
  if(problems.length){
    if(options.strict || fallback===undefined || fallback===requested)
      fail('outfit',at+'/outfit',requested+' does not fit '+portrait+': '+problems.map(m=>m.field+' '+m.reason).join('; '))
    substituted=problems
    worn=fallback!
    dressed=wardrobe.get(fallback!)!
  }
  const look=castLook({portrait:portrait!,...who?.build?{build:who.build}:{}},dressed,seeded(seeds.body),heightM)
  return deepFreeze({id,identity:rec.identity,anchor:rec.anchor!,transform:{x:t!.x,y:t!.y,z:t!.z,yaw:t!.yaw},gaze:named[0]??null,
    look:{...look,features:[...look.features]},portrait:portrait!,
    outfit:{resource:resource!.id,requested,worn,substituted},gesture,idleLook,seeds})
}

function deepFreeze<T>(v:T):T {
  if(v && typeof v==='object' && !Object.isFrozen(v)){
    for(const x of Object.values(v))deepFreeze(x)
    Object.freeze(v)
  }
  return v
}
