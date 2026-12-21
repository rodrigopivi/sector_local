// GEN_04 • Stable identities and deterministic per-ID random streams.
//
// Pure functions only: no renderer, no clock, no global Math.random. Every
// stream is derived from its key text, never from declaration order or an
// iteration index, so reordering records or inserting an unrelated one
// cannot change existing results.
//
// Algorithm, stream version 1 (pinned by content/fixtures/gen04/vectors.json):
//   key   = "aqp-stream/1" NUL generatorVersion NUL worldSeed NUL packId NUL
//           recordId NUL feature NUL (seed | "-")       UTF-8, decimal integers
//   hash  = FNV-1a 32 over the key bytes, then the murmur3 fmix32 finalizer
//   state = four successive SplitMix32 outputs from that hash
//   draw  = SFC32 (Chris Doty-Humphrey's small fast counter), 32-bit output
// An absent optional seed is "-", so it never collides with seed 0.

export const STREAM_VERSION = 1

export interface StreamKey {
  /** The pack's generatorVersion. Content revisions do not reshuffle streams. */
  readonly generatorVersion:number
  /** The pack seed. */
  readonly worldSeed:number
  readonly packId:string
  readonly recordId:string
  /** What the stream is for, such as "stock" or "face". */
  readonly feature:string
  /** The record's own optional seed. Absent and zero differ. */
  readonly seed?:number | undefined
}

export interface Stream {
  /** Next unsigned 32-bit integer. */
  next():number
  /** Uniform in [0, 1) with 32 bits of resolution. */
  float():number
  /** Uniform in [min, max). */
  range(min:number,max:number):number
  /** Uniform integer in [0, n). */
  int(n:number):number
  pick<T>(items:readonly T[]):T
}

export class IdentityError extends Error {
  readonly code='identity'
}

const uint32=(v:unknown):v is number=>Number.isInteger(v) && (v as number)>=0 && (v as number)<=0xffffffff
const id=(v:unknown):v is string=>typeof v==='string' && v.length>0 && v.length<=64 && !v.includes('\0')

/** The exact text a stream is derived from. */
export function streamKey(key:StreamKey):string {
  const {generatorVersion,worldSeed,packId,recordId,feature,seed}=key
  if (!uint32(generatorVersion) || generatorVersion<1) throw new IdentityError('Invalid generator version')
  if (!uint32(worldSeed)) throw new IdentityError('Invalid world seed')
  if (seed!==undefined && !uint32(seed)) throw new IdentityError('Invalid record seed')
  for (const [name,value] of [['pack',packId],['record',recordId],['feature',feature]] as const)
    if (!id(value)) throw new IdentityError('Invalid '+name+' ID')
  return ['aqp-stream/'+STREAM_VERSION,generatorVersion,worldSeed,packId,recordId,feature,seed===undefined?'-':seed].join('\0')
}

/** FNV-1a 32 over UTF-8, finished with fmix32 so nearby keys spread. */
export function hash32(text:string):number {
  let h=0x811c9dc5
  for (const byte of new TextEncoder().encode(text)) {
    h^=byte
    h=Math.imul(h,0x01000193)
  }
  h^=h>>>16
  h=Math.imul(h,0x85ebca6b)
  h^=h>>>13
  h=Math.imul(h,0xc2b2ae35)
  h^=h>>>16
  return h>>>0
}

/** The 32-bit seed of one stream. */
export function streamSeed(key:StreamKey):number {
  return hash32(streamKey(key))
}

function splitmix32(seed:number) {
  let s=seed>>>0
  return ()=>{
    s=(s+0x9e3779b9)>>>0
    let z=s
    z=Math.imul(z^(z>>>16),0x85ebca6b)
    z=Math.imul(z^(z>>>13),0xc2b2ae35)
    return (z^(z>>>16))>>>0
  }
}

/** A private generator. Nothing is shared between streams or with Math.random. */
export function stream(key:StreamKey):Stream {
  const init=splitmix32(streamSeed(key))
  let a=init(),b=init(),c=init(),d=init()
  // Discard the first outputs, as SFC32 recommends, so similar seeds diverge.
  const next=()=>{
    const t=(((a+b)>>>0)+d)>>>0
    d=(d+1)>>>0
    a=b^(b>>>9)
    b=(c+(c<<3))>>>0
    c=((c<<21)|(c>>>11))>>>0
    c=(c+t)>>>0
    return t
  }
  for (let i=0;i<12;i++) next()
  const float=()=>next()/4294967296
  return {
    next,
    float,
    range:(min,max)=>{
      if (!Number.isFinite(min) || !Number.isFinite(max) || max<min) throw new IdentityError('Invalid range')
      return min+(max-min)*float()
    },
    int:n=>{
      if (!Number.isInteger(n) || n<1 || n>0x100000000) throw new IdentityError('Invalid count')
      return Math.floor(float()*n)
    },
    pick:items=>{
      if (!items.length) throw new IdentityError('Nothing to pick')
      return items[Math.floor(float()*items.length)]!
    },
  }
}

export interface Identity {
  /** Stable across content revisions: the same actor in revision 1 and 2. */
  readonly stable:string
  /** Qualified by revision, for caches and prepared resources. */
  readonly revision:string
}

/** Identity of one record in one pack. IDs are opaque: dots are never split. */
export function identity(pack:{readonly cityId:string,readonly id:string,readonly contentVersion:number},recordId:string):Identity {
  if (!id(pack.cityId) || !id(pack.id) || !id(recordId)) throw new IdentityError('Invalid identity ID')
  if (!uint32(pack.contentVersion) || pack.contentVersion<1) throw new IdentityError('Invalid content version')
  const stable=JSON.stringify([pack.cityId,pack.id,recordId])
  return {stable,revision:JSON.stringify([pack.cityId,pack.id,pack.contentVersion,recordId])}
}
