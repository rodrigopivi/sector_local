// Bicycle riding in play (CORE_13). Finds a parked bicycle near the player,
// mounts it with the rider clip (ANIM_09), steps the vehicle (VEH_01) from
// the player's controls and leaves it parked where the rider gets off. The
// ridden bicycle is a separate model; its parked copy is hidden and its
// collider moves with it. Nothing here is saved: a new walk starts with
// every bicycle back in its stand, except those moved in this session.
import type { Object3D, Scene } from 'three/webgpu'
import { createBicycle } from './vehicles/bicycle'
import { bicycleMaterial, bicycleModel, showParked } from './vehicles/bicycleModel'
import { KICKSTAND_LEAN, parkedBicycles, parkedBlock, type ParkedBicycle } from './vehicles/parking'
import type { RideControls, Vehicle, VehicleState } from './vehicles/types'
import { currentThreshold, groundSampler, type Block } from './traversal'
import { besideOffset, createRider, TIMING, type RiderPose } from './riding'
import type { protagonist } from './protagonist'

type Actor=ReturnType<typeof protagonist>
type Feet={x:number,y:number,z:number}

/** How close the player's feet must be to a bicycle's centre to get on. */
export const REACH=1.6
/**
 * Below this speed, astride with a foot down, the rider may get off: it
 * covers walking the bicycle backwards with the brake held.
 */
const STOPPED=.6
/** Seconds to ease into getting on, and out of getting off (ANIM_11). */
const EASE=.25

interface Bike{
  spec:ParkedBicycle
  /** Where it stands now, and the collider there. */
  x:number,y:number,z:number,yaw:number,block:Block
  /** The original collider, which the layout still holds until moved. */
  home:Block
  model?:ReturnType<typeof bicycleModel>
  moved:boolean
}

const right=(yaw:number)=>({x:Math.cos(yaw),z:-Math.sin(yaw)})
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const sameBlock=(a:Block,b:Block)=>Math.abs(a.x-b.x)<1e-6 && Math.abs(a.z-b.z)<1e-6 && Math.abs(a.c-b.c)<1e-6 && Math.abs(a.s-b.s)<1e-6

export function createRideControl(scene:Scene){
  const sample=groundSampler()
  // ENV_77. The bicycle's own height tells the bridge from the road under it.
  let level:number|undefined
  const ground=(p:{x:number,z:number})=>sample({x:p.x,z:p.z,y:level})
  const material=bicycleMaterial()
  const bikes:Bike[]=parkedBicycles.map(spec=>{
    const home=parkedBlock(spec)
    return {spec,x:spec.x,y:0,z:spec.z,yaw:spec.yaw,block:home,home,moved:false}
  })
  for(const b of bikes)b.y=ground(b)??.055
  let blocks:Block[]=[]
  let active:{bike:Bike,vehicle:Vehicle,rider:ReturnType<typeof createRider>,from:Feet,seen:{x:number,z:number},turn:number,shift:{x:number,z:number},clock:number,tilt:number,swing:number}|undefined

  function parkedMesh(id:string){
    let found:Object3D|undefined
    // The plaza mesh keeps its ranges in a Map (parkedBicyclesMesh).
    scene.traverse(o=>{if(!found && (o.userData as {ranges?:Map<string,unknown>}).ranges?.has?.(id))found=o})
    return found
  }
  function setHomeVisible(bike:Bike,visible:boolean){
    const mesh=parkedMesh(bike.spec.id)
    if(mesh)showParked(mesh as never,bike.spec.id,visible)
  }
  function ensureModel(bike:Bike){
    if(!bike.model){
      bike.model=bicycleModel({frame:bike.spec.frame,paint:bike.spec.paint,basket:bike.spec.basket},material)
      bike.model.root.name='Bicicleta '+bike.spec.id
    }
    if(!bike.model.root.parent)scene.add(bike.model.root)
    return bike.model
  }
  /** Show a moved bicycle on its kickstand where it was left. */
  function standModel(bike:Bike,lean=KICKSTAND_LEAN){
    const m=ensureModel(bike)
    m.root.position.set(bike.x,bike.y,bike.z)
    m.root.rotation.set(0,bike.yaw,0)
    m.pose({lean,steer:bike.spec.steer,crank:bike.spec.crank,wheel:0,stand:true})
    m.parts.stand.visible=true
  }

  /**
   * Bind to a new walk's collider list. The layout holds every bicycle at
   * home; move the ones ridden this session, and drop the one being ridden.
   */
  function attach(list:Block[]){
    blocks=list
    for(const b of bikes){
      if(!b.moved && b!==active?.bike)continue
      // A copy of another walk's list may already hold it where it stands now (SL_40).
      for(const old of [b.home,b.block]){const i=list.findIndex(k=>sameBlock(k,old));if(i>=0)list.splice(i,1)}
      if(b!==active?.bike)list.push(b.block)
    }
  }

  function nearest(feet:Feet){
    let best:Bike|undefined,distance=REACH
    for(const b of bikes){
      if(b===active?.bike || Math.abs(b.y-feet.y)>.6)continue
      const d=Math.hypot(feet.x-b.x,feet.z-b.z)
      if(d<distance){distance=d;best=b}
    }
    return best
  }

  /** Get on the nearest bicycle, from the side the player stands on. */
  function mount(feet:Feet,actor:Actor){
    if(active)return false
    const bike=nearest(feet)
    if(!bike)return false
    // The layout built its own copy of the parked collider: match by place.
    const i=blocks.findIndex(k=>sameBlock(k,bike.block))
    if(i>=0)blocks.splice(i,1)
    // The player rides at the VEH_01 cruise and sprint targets. The walkway
    // limit is for a bicycle among pedestrians, and the plaza paving is
    // almost all walkway: applied everywhere, it capped sprinting at 13 km/h.
    level=bike.y
    const vehicle=createBicycle({ground,blocks,start:{x:bike.x,z:bike.z,yaw:bike.yaw},walkways:false})
    const r=right(bike.yaw)
    const side=(feet.x-bike.x)*r.x+(feet.z-bike.z)*r.z>=0?1:-1
    const rider=createRider()
    rider.mount(side)
    // The clip starts standing at the mount point; ease the body there from
    // wherever the player stood.
    const off=besideOffset()
    const at={x:bike.x+r.x*side*off,z:bike.z+r.z*side*off}
    // A bicycle parked against a lamp starts with a tyre inside the post's
    // collider; the vehicle steps it clear (VEH_02). Roll the bicycle and the
    // rider out to there through the mount clip instead of jumping.
    const shift={x:bike.x-vehicle.state.x,z:bike.z-vehicle.state.z}
    active={bike,vehicle,rider,from:{x:feet.x-at.x,y:feet.y-vehicle.state.y,z:feet.z-at.z},
      seen:{x:feet.x-vehicle.state.x,z:feet.z-vehicle.state.z},turn:wrap(actor.root.rotation.y-bike.yaw),shift,clock:0,tilt:0,swing:0}
    if(!bike.moved)setHomeVisible(bike,false)
    ensureModel(bike)
    actor.reset()
    return true
  }

  /** Ask to get off. Refused while moving; the rider must stop astride first. */
  function dismount(){
    if(!active || active.rider.phase!=='riding')return 'none'
    const {vehicle,rider}=active,s=vehicle.state
    if(Math.abs(s.speed)>STOPPED || rider.seated>0)return 'moving'
    // Get off on the other side of the frame if something stands on this one.
    if(!landing(vehicle,rider.side).clear && landing(vehicle,-rider.side as -1|1).clear){
      active.rider=createRider()
      active.rider.mount(-rider.side as -1|1)
      const tilt=active.tilt-active.rider.update(TIMING.mount,{state:s,reduced:true})!.roll
      // The feet change places: ease that and the bicycle's tilt as in getting on.
      Object.assign(active,{from:{x:0,y:0,z:0},seen:{x:0,z:0},turn:0,swing:tilt,clock:0})
    }
    if(!active.rider.dismount())return 'moving'
    // Hold the bicycle still for the clip.
    vehicle.place(s.x,s.z,s.yaw)
    return 'ok'
  }

  /** Where the clip leaves the walker on one side, and whether there is room. */
  function landing(vehicle:Vehicle,side:-1|1){
    const s=vehicle.state,r=right(s.yaw),off=besideOffset()
    const spot={x:s.x+r.x*side*off,z:s.z+r.z*side*off}
    // Step off there if a walker can stand (a kerb up to the walker's own
    // step height is fine).
    const level=ground(spot)
    const clear=level!==undefined && Math.abs(level-s.y)<=.25 && blocks.every(b=>{
      const dx=spot.x-b.x,dz=spot.z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c
      return Math.abs(u)>b.w+.3 || Math.abs(v)>b.d+.3 || s.y>=b.top
    })
    return {spot,clear}
  }
  /** The side of the clip; otherwise wherever beside() finds room. */
  function exit(vehicle:Vehicle,side:-1|1){
    const {spot,clear}=landing(vehicle,side)
    return clear?spot:vehicle.beside()??spot
  }

  /** Leave the bicycle where it is, on its kickstand. Returns where the walker stands. */
  function park(){
    const {bike,vehicle,rider}=active!
    const s=vehicle.state
    bike.x=s.x;bike.y=s.y;bike.z=s.z;bike.yaw=s.yaw
    bike.block=vehicle.footprint()
    bike.moved=true
    blocks.push(bike.block)
    standModel(bike)
    const at=exit(vehicle,rider.side)
    active=undefined
    return {x:at.x,y:ground(at)??s.y,z:at.z,yaw:s.yaw}
  }

  /**
   * Get off at once, wherever the clip is: for teleports, leaving play and
   * anything else that cannot wait. The bicycle stops and is parked.
   */
  function forceOff(){
    if(!active)return undefined
    active.rider.cancel()
    return park()
  }

  /**
   * One frame of riding. Positions the bicycle model and the rider and
   * returns the feet for the camera and the world. When the dismount clip
   * ends it returns where the walker should stand instead.
   */
  function step(dt:number,controls:RideControls,actor:Actor,reduced:boolean,extra?:Block){
    if(!active)return undefined
    const {bike,vehicle,rider}=active
    // During the clips the bars straighten and the bicycle stays put.
    const input=rider.phase==='riding'?controls:{drive:0,brake:0,steer:0}
    if(extra)blocks.push(extra)
    // ENV_60. The strip before an open door is for people on foot.
    const line=currentThreshold(vehicle.state)?.landing
    if(line)blocks.push(line)
    vehicle.step(dt,input)
    level=vehicle.state.y
    ;(blocks as Block[]&{arrange?:(y:number)=>void}).arrange?.(level)
    // A change of level adds walls after these two.
    for(const b of [line,extra])if(b){const i=blocks.lastIndexOf(b);if(i>=0)blocks.splice(i,1)}
    const s=vehicle.state
    const pose=rider.update(dt,{state:s,reduced})
    if(!pose)return {off:park()}
    active.clock+=dt
    // Ease from the pose before, where the player stood and the way they faced,
    // over 0.25 s. At the end of getting off, ease into the stance on foot.
    const k=smooth(1-active.clock/EASE)
    const settle=rider.phase==='mounting' || rider.phase==='riding'?0:smooth(1-rider.progress*TIMING.dismount/EASE)
    pose.roll+=active.swing*k
    active.tilt=pose.roll
    const out=rider.phase==='mounting'?1-smooth(rider.progress):0
    const sx=active.shift.x*out,sz=active.shift.z*out
    place(bike,s,pose,sx,sz)
    actor.root.position.set(s.x+sx,s.y,s.z+sz)
    actor.root.rotation.y=s.yaw
    if(k>0){
      actor.root.position.x+=active.from.x*k
      actor.root.position.y+=active.from.y*k
      actor.root.position.z+=active.from.z*k
      // Turn about the body. The root is on the bicycle, 0.7 m to its side.
      const yaw=s.yaw+active.turn*k,a=right(s.yaw),b=right(yaw),[x,,z]=pose.hips
      actor.root.rotation.y=yaw
      actor.root.position.x+=(a.x-b.x)*x-(a.z-b.z)*z
      actor.root.position.z+=(a.z-b.z)*x+(a.x-b.x)*z
    }
    actor.ride(dt,pose,reduced,k,settle)
    // The camera and the world go over from the player to the bicycle, and back.
    const to=settle?exit(vehicle,rider.side):s
    return {feet:{x:s.x+active.seen.x*k+(to.x-s.x)*settle,y:s.y,z:s.z+active.seen.z*k+(to.z-s.z)*settle}}
  }
  /** What to say when the bicycle points at a door that is only for people on foot. */
  function atDoor(){
    const place=active && currentThreshold(active.vehicle.state),line=place?.landing
    if(!line || !active)return undefined
    const s=active.vehicle.state
    const there=[.3,.9,1.5].some(d=>{
      const x=s.x-Math.sin(s.yaw)*d-line.x,z=s.z-Math.cos(s.yaw)*d-line.z
      return Math.abs(line.c*x-line.s*z)<=line.w+.1 && Math.abs(line.s*x+line.c*z)<=line.d+.1
    })
    return there?place.onFoot:undefined
  }
  const smooth=(t:number)=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
  function place(bike:Bike,s:Readonly<VehicleState>,pose:RiderPose,sx=0,sz=0){
    const m=ensureModel(bike)
    m.root.position.set(s.x+sx,s.y,s.z+sz)
    m.root.rotation.set(0,s.yaw,0)
    m.pose({lean:pose.roll,steer:s.bars,crank:s.crank,wheel:s.wheel,stand:false})
    // The folded stand is hidden under the chain stay: skip its draws.
    m.parts.stand.visible=false
  }

  /** SL_40. Where every bicycle is, and which one is being ridden, for `recall`. */
  function mark(){
    const now=active?.vehicle.state
    return {ridden:active?.bike.spec.id,bikes:bikes.map(b=>{
      const {x,y,z,yaw}=b===active?.bike&&now?now:b
      return {x,y,z,yaw,moved:b.moved||b===active?.bike}
    })}
  }
  /** Put them all back there. Returns where the rider of the one that was ridden stands. Call `attach` afterwards. */
  function recall(m:ReturnType<typeof mark>){
    forceOff()
    let stand:{x:number,z:number}|undefined
    for(const [i,b] of bikes.entries()){
      const {x,y,z,yaw,moved}=m.bikes[i]!
      if(b.moved!==moved)setHomeVisible(b,!moved)
      if(!moved)b.model?.root.removeFromParent()
      Object.assign(b,{x,y,z,yaw,moved,block:moved?parkedBlock({...b.spec,x,z,yaw}):b.home})
      if(moved)standModel(b)
      if(b.spec.id!==m.ridden)continue
      const state={state:{x,y,z,yaw}} as Vehicle,left=landing(state,-1),right=landing(state,1)
      stand=left.clear||!right.clear?left.spot:right.spot
    }
    return stand
  }

  /** Put every bicycle back in its stand, as on a fresh load. */
  function reset(){
    forceOff()
    for(const b of bikes){
      if(!b.moved)continue
      b.model?.root.removeFromParent()
      setHomeVisible(b,true)
      Object.assign(b,{x:b.spec.x,z:b.spec.z,yaw:b.spec.yaw,block:b.home,moved:false})
      b.y=ground(b)??.055
    }
  }

  return {attach,nearest,atDoor,mount,dismount,forceOff,mark,recall,step,reset,
    get riding(){return !!active},
    get phase(){return active?.rider.phase??'off'},
    get state():Readonly<VehicleState>|undefined{return active?.vehicle.state},
    get bike(){return active?.bike.spec.id},
    /** Bicycles away from their stands this session, for tooling. */
    get moved(){return bikes.filter(b=>b.moved).map(b=>({id:b.spec.id,x:b.x,z:b.z,yaw:b.yaw}))},
  }
}
