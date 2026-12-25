// GEN_04, MOD_04 • The identities and streams of this game. The rules are in packages/gen-core.
import {identity as identify,streams,type Identity} from 'gen-core'
export {hash32,type Identity,type Stream} from 'gen-core'

/** Pinned by content/fixtures/gen04/vectors.json. */
export const STREAM_VERSION = 1
/** Part of every result. Another text would redraw houses, shops and people. */
export const {streamKey,streamSeed,stream}=streams('aqp-stream/'+STREAM_VERSION)

/** Identity of one record in one pack of a city. */
export const identity=(pack:{readonly cityId:string,readonly id:string,readonly contentVersion:number},recordId:string):Identity=>
  identify([pack.cityId,pack.id],pack.contentVersion,recordId)
