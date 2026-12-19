// Shared vehicle contract (VEH_01). A bicycle implements it now; a motorbike
// can later reuse the same controls, ground and collision rules. Metres,
// seconds and radians in the plaza frame, Y up. Yaw follows the protagonist:
// forward is (-sin yaw, -cos yaw), and positive steer turns right.
import type {Block} from '../traversal'

export type Point={readonly x:number,readonly z:number}
/** Walkable height at a point, or undefined where no wheel may go (stairs). */
export type Ground=(p:Point)=>number|undefined
export type Surface='paving'|'cobbles'|'grass'

/** One frame of rider input. All values are clamped by the vehicle. */
export interface RideControls{
  /** Pedal or throttle effort, 0 to 1. */
  readonly drive:number
  /** Brake lever, 0 to 1. */
  readonly brake:number
  /** Handlebar input, -1 (left) to 1 (right). */
  readonly steer:number
  /** Hard effort: more power, standing on the pedals for a bicycle. */
  readonly sprint?:boolean
}

/** Why the vehicle could not continue on its last step. */
export type Stop='stairs'|'kerb'|'wall'|'person'|null

export interface VehicleState{
  /** Midpoint between the wheel contacts, on the ground. */
  x:number,y:number,z:number,yaw:number
  /** Signed forward speed, metres per second. */
  speed:number
  /** Front wheel steering angle and roll angle, radians. Positive is right. */
  steer:number,lean:number
  /**
   * Handlebar angle as drawn and held, radians, positive right. At speed a
   * real bicycle turns by leaning and steers only a few degrees, invisible
   * from the chase camera, so the bars follow the rider's input further
   * than the physics needs (VEH_04). Equal to steer at walking pace.
   */
  bars:number
  /** Nose-up pitch from the two wheel contacts, radians. */
  pitch:number
  /** Wheel rotation and crank angle, radians, unwrapped. */
  wheel:number,crank:number
  /** Pedalling cadence in revolutions per minute; 0 while coasting. */
  cadence:number
  /** The rider is standing on the pedals. */
  standing:boolean
  /** Slow enough that a rider would put a foot down. */
  footDown:boolean
  surface:Surface
  /** Ride vibration in metres, from the surface and kerbs. */
  bump:number
  /** Last obstruction and the speed into it, metres per second. */
  stopped:Stop,impact:number
}

export interface VehicleSpec{
  readonly kind:'bicycle'|'motorbike'
  /** Distance between the wheel contacts. */
  readonly wheelbase:number
  readonly wheelRadius:number
  /** Rider and vehicle, kilograms. */
  readonly mass:number
  /** Half width at the handlebar, for collisions. */
  readonly halfWidth:number
}

export interface Vehicle{
  readonly spec:VehicleSpec
  readonly state:Readonly<VehicleState>
  step(dt:number,controls:RideControls):void
  /** Put the vehicle at rest at a point, for parking, mounting and tests. */
  place(x:number,z:number,yaw:number):void
  /** Oriented footprint for colliders and mount checks. */
  footprint():Block
  /**
   * Where the rider stands to mount or after dismounting: beside the frame,
   * on the right first, then the left. Null when both sides are blocked,
   * off the floor or a step away.
   */
  beside(clearance?:number):(Point & {y:number,side:1|-1})|null
}
