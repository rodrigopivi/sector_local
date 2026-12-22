import {Quaternion,Vector3,type Object3D,type SkinnedMesh} from 'three/webgpu'
import {markersBetween,sample,ROLES,type Clip,type Quat} from '../../../../tools/generative/clips/clip.mjs'
import type {ResourceRegistry} from '../../resources.ts'
import type {ResolvedScene} from '../../resolve.ts'
import type {Preparation} from '../../session.ts'
import {PackError} from '../../validate.ts'
import {libraryKey,type ClipLibrary} from './library.ts'
import {ACTIONS,readMotion,resolveMotion,type MotionRequest} from './resolve.ts'

// GEN_42 optional resident adapter. The resident (src/residents/pilot.ts)
// poses itself completely every frame. A performer then blends clip poses over
// that pose, so stopping or releasing it leaves nothing behind.
//
// It never moves an actor. A walk advances by the metres navigation reports.
// A turn keeps the resident's own heading and steps, which pause for each
// planted foot, and adds only the clip's arms. Markers go to one presentation
// callback and have no route to a mission. The host decides
// when to play and stop: a performer never reads dialogue lines.

/** What a performer needs from a resident. createResident satisfies it. */
export interface Actor {
  readonly id:string
  readonly root:Object3D
  readonly mesh:SkinnedMesh
  attend(point:{readonly x:number,readonly y:number,readonly z:number}|null):void
  greet():void
  update(dt:number):void
  readonly state:{readonly yaw:number,readonly gesture:number}
}
export interface Marker {readonly actor:string,readonly request:string,readonly clip:string,readonly name:string}
export interface PerformerOptions {
  readonly reduced?:()=>boolean
  readonly onMarker?:(marker:Marker)=>void
}
export interface Playback {
  /** The clip being played, or null when the resident's own motion stands in. */
  readonly clip:string|null
  /** Why the resident's own motion stands in, or null. */
  readonly reason:string|null
  readonly active:boolean
  /** Feet the clip has on the ground now, and how far it is blended in. Null unless walking. GEN_43 corrects these. */
  readonly contact:{readonly L:boolean,readonly R:boolean,readonly weight:number}|null
  /** Blend out. Safe to call twice. The resident's own gesture always finishes. */
  stop():void
}
export interface Performer {
  /** True when walking has a clip. Without one, navigation should leave the resident standing. */
  walks(id:string):boolean
  /** Start a request. Null while the resident is already gesturing. */
  play(id:string):Playback|null
  /** Update the resident, then the clips. travelled is metres moved by navigation since the last call. */
  update(dt:number,travelled?:number):void
  release():void
}
export interface Motion {
  readonly requests:readonly MotionRequest[]
  /** Requests that will use the resident's own motion, with the reason. */
  readonly fallbacks:ReadonlyMap<string,string>
  /** Bind while preparing. The preparation releases the performer. */
  bind(actor:Actor,options?:PerformerOptions):Performer
}

/** Reference body of the clip library, before scale (content/fixtures/gen39/resident.rig.json). */
export const REFERENCE=Object.freeze({reach:.853483,ankle:.0726001,scale:.9428571})
/** Smaller turns, in radians, are a glance or a short step without a clip. */
export const LEAST_TURN=.6
/** Clips whose hand rests on the body. A partial arm would leave it hovering, so style and reduced motion shape only trunk and head. */
const TOUCHING:ReadonlySet<string>=new Set(['greet.bow'])
/** Share of the left foot's first contact at which a walk opens. Here the feet pass each other as they stand (GEN_43). */
const OPENING=.35
const FADE=.25,REDUCED=.6,STILL=.05,LONGEST_STEP=2,LAYERS=4
const LEGS=['thighL','shinL','footL','thighR','shinR','footR'],ARMS=['armL','elbowL','armR','elbowR']

const wrap=(a:number)=>a-Math.PI*2*Math.round(a/(Math.PI*2))
const ease=(t:number)=>t*t*(3-2*t)
const flip=(role:string)=>role.endsWith('L')?role.slice(0,-1)+'R':role.endsWith('R')?role.slice(0,-1)+'L':role

interface Layer {
  readonly request:MotionRequest,readonly clip:Clip,readonly mirror:boolean
  time:number,weight:number,stopping:boolean,done:boolean
}

function rigOf(actor:Actor) {
  const bones=new Map(actor.mesh.skeleton.bones.map(b=>[b.name,b as Object3D]))
  const bone=(role:string)=>bones.get(role)??(()=>{throw new PackError('rig','/actors/'+actor.id,'The resident has no '+role+' joint')})()
  const root=bone('root')
  for(const role of ROLES){
    const parent=role==='hips'?'root':role==='chest' || role.startsWith('thigh')?'hips':role.startsWith('shin')?'thigh'+role.slice(-1):
      role.startsWith('foot')?'shin'+role.slice(-1):role.startsWith('elbow')?'arm'+role.slice(-1):'chest'
    if(bone(role).parent!==bone(parent))throw new PackError('rig','/actors/'+actor.id,`Expected ${role} below ${parent}`)
  }
  const length=(role:string)=>(bone(role+'L').position.length()+bone(role+'R').position.length())/2
  // One foot is always planted, and its ankle gives the sole's thickness.
  actor.root.updateWorldMatrix(true,true)
  const height=(b:Object3D)=>actor.root.worldToLocal(b.getWorldPosition(new Vector3())).y
  const scale=root.scale.x,ankle=(Math.min(height(bone('footL')),height(bone('footR')))-height(root))/scale
  return {bone,root,ankle,k:(length('shin')+length('foot'))/REFERENCE.reach,scale}
}

function perform(actor:Actor,requests:ReadonlyMap<string,MotionRequest>,clips:ReadonlyMap<string,Clip>,fallbacks:ReadonlyMap<string,string>,options:PerformerOptions):Performer {
  const {bone,root,ankle,k,scale}=rigOf(actor)
  const stature=k*scale/REFERENCE.scale
  let layers:Layer[]=[],released=false
  const calmNow=()=>options.reduced?.()?REDUCED:1
  let calm=calmNow()
  const q=new Quaternion(),trunk=new Quaternion(),rest=new Quaternion(),v=new Vector3()

  function find(id:string) {
    return requests.get(id)??(()=>{throw new PackError('missing','/requests',`${actor.id} has no request ${id}`)})()
  }
  const finish=(l:Layer)=>{l.stopping=true}
  function stand(reason:string):Playback {
    return Object.freeze({clip:null,reason,active:false,contact:null,stop(){}})
  }

  function advance(l:Layer,dt:number,metres:number) {
    const {clip,request}=l,before=l.time
    let wanted=!l.stopping
    if(request.action==='walk'){
      l.time+=metres/(clip.root.metres!*stature)*clip.seconds
      // Standing still blends back to the resident's own stance.
      wanted&&=metres/dt>STILL
    }else l.time+=dt*request.tempo
    if(!clip.loop && l.time>=clip.seconds-FADE){finish(l);wanted=false}
    l.weight=Math.min(1,Math.max(0,l.weight+(wanted?dt:-dt)/FADE))
    l.done=l.stopping && l.weight===0
    return markersBetween(clip,before,l.time)
  }

  function apply(l:Layer) {
    const {pose}=sample(l.clip,l.time),w=ease(l.weight),gain=w*l.request.gain*calm
    const turn=(role:string)=>{
      const [x,y,z,s]=pose.turns[l.mirror?flip(role):role] as Quat
      return l.mirror?q.set(x,-y,-z,s):q.set(x,y,z,s)
    }
    if(l.request.action==='greet'){
      // Feet stay planted: the clip's pelvis turn is taken up by the chest.
      // Trunk and head add to the resident's own, which keeps its attention.
      trunk.copy(turn('hips')).multiply(turn('chest'))
      bone('chest').quaternion.multiply(rest.identity().slerp(trunk,gain))
      bone('head').quaternion.multiply(rest.identity().slerp(turn('head'),gain))
    }else if(l.request.action==='walk'){
      const [x,y,z]=pose.hips
      bone('hips').position.lerp(v.set(x*k,ankle+(y-REFERENCE.ankle)*k,z*k),w)
      bone('hips').quaternion.slerp(turn('hips'),w)
      for(const role of LEGS)bone(role).quaternion.slerp(turn(role),w)
      bone('chest').quaternion.slerp(turn('chest'),gain)
    }
    const arms=TOUCHING.has(l.clip.id)?w:gain
    for(const role of ARMS)bone(role).quaternion.slerp(turn(role),arms)
  }

  return {
    walks:id=>find(id).action==='walk' && clips.has(id),
    play(id) {
      const request=find(id),{action,anchor}=request,clip=clips.get(id)
      if(released)return null
      if(action==='greet'){
        if(actor.state.gesture>=0 || layers.some(l=>l.request.action==='greet'))return null
        if(!clip){actor.greet();return stand(fallbacks.get(id)!)}
      }
      let mirror=false
      if(action==='turn'){
        // The host may have moved the resident's group, so work inside it.
        actor.root.updateWorldMatrix(true,false)
        const point=actor.root.worldToLocal(new Vector3(anchor!.x,anchor!.y,anchor!.z))
        const span=wrap(Math.atan2(root.position.x-point.x,root.position.z-point.z)-actor.state.yaw)
        // An anchor sits on the ground. Look across at head height.
        point.y=root.position.y+1.55*scale
        actor.attend(point)
        if(!clip)return stand(fallbacks.get(id)!)
        if(Math.abs(span)<LEAST_TURN)return stand('The angle is too small for a clip')
        mirror=span<0
      }
      if(!clip)return stand(fallbacks.get(id)!)
      // One walk or turn at a time. A greeting can play over either.
      if(action!=='greet')for(const l of layers)if(l.request.action!=='greet')finish(l)
      // A walk starts from standing, so open it with one foot under the body and the other passing.
      const first=action==='walk'?clip.contacts.L[0]:undefined,time=first?first[0]+(first[1]-first[0])*OPENING:0
      const layer:Layer={request,clip,mirror,time,weight:0,stopping:false,done:false}
      layers=[...layers.slice(1-LAYERS),layer]
      return {clip:clip.id,reason:null,get active(){return !layer.stopping && layers.includes(layer)},get contact(){
        if(action!=='walk' || !layers.includes(layer))return null
        const t=layer.time%clip.seconds
        const down=(side:'L'|'R')=>clip.contacts[side].some(([a,b])=>t>=a && t<=b)
        return {L:down('L'),R:down('R'),weight:ease(layer.weight)}
      },stop(){
        if(layer.stopping || released)return
        finish(layer)
        if(action==='turn')actor.attend(null)
      }}
    },
    update(dt,travelled=0) {
      if(released)return
      actor.update(dt)
      // A zero step leaves the resident's last pose in place, clips included.
      if(!(dt>0) || !Number.isFinite(dt))return
      dt=Math.min(dt,.1)
      calm+=(calmNow()-calm)*(1-Math.exp(-8*dt))
      const metres=Number.isFinite(travelled)?Math.min(LONGEST_STEP,Math.max(0,travelled)):0
      const passed:Marker[]=[]
      for(const l of layers){
        // The resident's own gesture, such as a dialogue cue, comes first.
        if(l.request.action==='greet' && actor.state.gesture>=0)finish(l)
        const markers=advance(l,dt,metres)
        if(l.weight>0)apply(l)
        if(!l.stopping)for(const m of markers)passed.push(Object.freeze({actor:actor.id,request:l.request.id,clip:l.clip.id,name:m.name}))
      }
      if(layers.length)root.updateMatrixWorld(true)
      layers=layers.filter(l=>!l.done)
      for(const m of passed)options.onMarker?.(m)
    },
    release(){released=true;layers=[]},
  }
}

/**
 * Check a motion document against a resolved scene, then lease the clips it
 * needs. Authoring mistakes reject the preparation. Missing motion does not.
 */
export async function prepareMotion(text:string,scene:ResolvedScene,registry:ResourceRegistry<ClipLibrary>,scope:Preparation):Promise<Motion> {
  const doc=readMotion(text),requests=resolveMotion(doc,scene)
  const library=requests.length?await scope.use(registry,libraryKey(doc.library)):undefined
  scope.signal.throwIfAborted()
  // Every listed clip is checked, not only the chosen ones, so that a new seed cannot expose a bad entry.
  for(const [style,actions] of doc.styles)for(const [action,{clips}] of actions)for(const id of clips.keys()){
    const policy=library?.clip(id)?.root.policy
    if(policy && policy!==ACTIONS[action].root)throw new PackError('action',`/styles/${style}/${action}/clips/${id}`,`A ${action} needs a clip with a ${ACTIONS[action].root} root`)
  }
  const clips=new Map<string,Clip>(),fallbacks=new Map<string,string>()
  for(const r of requests){
    const clip=library!.clip(r.clip)
    if(clip)clips.set(r.id,clip)
    else fallbacks.set(r.id,library!.unavailable??`The library has no usable ${r.clip}`)
  }
  return Object.freeze({requests,fallbacks,bind(actor:Actor,options:PerformerOptions={}){
    const own=new Map(requests.filter(r=>r.actor===actor.id).map(r=>[r.id,r]))
    const performer=perform(actor,own,clips,fallbacks,options)
    scope.defer(performer.release)
    return performer
  }})
}
