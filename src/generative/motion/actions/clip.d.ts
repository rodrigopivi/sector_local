// Types for the shared clip decoder (GEN_41), which is plain JavaScript so
// that the offline compiler and the browser run the same file.
declare module '*/clips/clip.mjs' {
  export type Quat=[number,number,number,number]
  export interface Clip {
    readonly id:string,readonly rate:number,readonly frames:number,readonly seconds:number,readonly loop:boolean
    readonly root:{readonly policy:'fixed'|'yaw'|'distance',readonly metres?:number}
    readonly contacts:{readonly L:readonly (readonly [number,number])[],readonly R:readonly (readonly [number,number])[]}
    readonly markers:readonly {readonly name:string,readonly at:number}[]
  }
  export interface Manifest {
    readonly library:string
    readonly pack:{readonly file:string,readonly bytes:number,readonly sha256:string}
    readonly clips:{readonly [id:string]:{readonly offset:number,readonly bytes:number}}
  }
  export class ClipError extends Error {readonly code:string;readonly at:string;readonly detail:string}
  export const CLIP_VERSION:number
  export const ROLES:readonly string[]
  export const LIMITS:{readonly clips:number,readonly packBytes:number,readonly manifestBytes:number}
  export function validateLibrary(manifest:unknown,pack:Uint8Array,options:{
    rig:{readonly id:string,readonly rigMapVersion:number},digest:(bytes:Uint8Array)=>string,source?:string}):Manifest
  export function decode(manifest:Manifest,pack:Uint8Array,id:string):Clip
  export function sample(clip:Clip,seconds:number):{pose:{hips:[number,number,number],turns:{[role:string]:Quat}},yaw:number}
  export function markersBetween(clip:Clip,from:number,to:number):{name:string,at:number}[]
}
