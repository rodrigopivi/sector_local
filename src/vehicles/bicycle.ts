// A city bicycle on the plaza floor (VEH_01). Kinematic single-track model:
// the rear contact follows the heading, the front wheel's steering angle
// sets the turn radius R = wheelbase / tan(steer), and the rider leans into
// the turn so tan(lean) = v²/(g·R). Pedal force comes from rider power,
// limited by crank force at low speed; rolling and air drag set the coast
// down. Pure arithmetic: no renderer, so tools and tests can run it.
import {createGrid} from '../engine/spatial/grid'
import {radius as walkerRadius,type Block} from '../traversal'
import {SURFACES,surfaceAt} from './surface'
import type {Ground,Point,RideControls,Stop,Surface,Vehicle,VehicleSpec,VehicleState} from './types'

const g=9.81
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))

export const BICYCLE={
  kind:'bicycle',
  wheelbase:1.05,
  // 700 × 35 mm tyre.
  wheelRadius:.34,
  // Rider 70 kg, bicycle 15 kg.
  mass:85,
  halfWidth:.3,
  /**
   * Speed the rider settles at on smooth paving, metres per second (29 and
   * 40 km/h). A brisk game pace rather than a commuter's: the walker runs at
   * 6.4 and sprints at 8, and the bicycle must clearly outpace both (VEH_03).
   */
  target:{cruise:8,sprint:11},
  /** Peak power while getting up to speed, watts, and the largest force at the tyre. */
  power:{cruise:1100,sprint:2000},
  force:{cruise:260,sprint:380},
  /** Riders slow on cobbles for comfort; grass is hard going. */
  comfort:{paving:1,cobbles:.85,grass:.5},
  /** Air drag area Cd·A, square metres, upright city rider. */
  dragArea:.55,
  air:1.2,
  /** Hand brakes: deceleration at full lever, metres per second squared. */
  brake:6,
  /** A planted foot stopping a backward roll before pedalling, metres per second squared (VEH_04). */
  plant:8,
  /** Largest steering angle at walking pace, and its rate, radians per second. */
  steerMax:.6,steerRate:2.4,
  /** Largest lean, radians, and the time constant for the rider to follow the turn. */
  leanMax:Math.PI/6,leanLag:.22,
  /** Gear: wheel turns per crank turn, a tall 52/14, so cruise spins about 60 rpm and a sprint about 85. */
  gear:52/14,
  /** Paving speed limit near pedestrians, metres per second (about 13 km/h). */
  walkway:3.6,
  /** Highest single edge the bicycle rides over, at any speed (VEH_05). Sidewalks reach 18 cm. */
  kerb:.2,
  /** Two or more steps in a row up to this height together are still ridden over; higher is a flight. */
  treads:.125,
  /** Steps no higher than this, and no steeper than the slope, are ridden too, however many (VEH_06). */
  lowStep:.13,lowSlope:.25,
  /** Steepest climb over the wheelbase before it counts as a flight of steps. */
  steepest:.28,
  /** Below this speed the rider puts a foot down. */
  footDown:.7,
  /** With a foot down: walking the bicycle backwards, and turning it on the spot. */
  backward:.6,pivot:1.1,
  /** Smallest handlebar angle drawn for full input at speed, radians (VEH_04). */
  barsMin:.26,
  /** Speed into a wall or person above which the bicycle stops dead. */
  crash:2.2,
} as const satisfies VehicleSpec & Record<string,unknown>

export interface BicycleOptions{
  ground:Ground
  blocks:readonly Block[]
  start:Point & {yaw?:number}
  /** Positions of people to avoid, sampled each step. */
  people?:()=>readonly Point[]
  /** Apply the walkway speed limit on paving. Defaults to true. */
  walkways?:boolean
  /** Surface classifier; defaults to the plaza and street map. */
  surface?:(p:Point,ground:number)=>Surface
}

export function createBicycle({ground,blocks,start,people,walkways=true,surface=surfaceAt}:BicycleOptions):Vehicle{
  const spec=BICYCLE
  const state:VehicleState={x:start.x,y:0,z:start.z,yaw:start.yaw??0,speed:0,steer:0,bars:0,lean:0,pitch:0,
    wheel:0,crank:0,cadence:0,standing:false,footDown:true,surface:'paving',bump:0,stopped:null,impact:0}
  let travelled=0,shock=0,holding=0
  // What is left of a jump in height at an edge, and the height it began from (VEH_05).
  const ease={y:0,pitch:0},floor={y:NaN,pitch:0}
  // The discs reach 30 cm, less than the grid's half metre.
  const grid=createGrid<Block>()
  // Out of the saddle while sprinting up to speed; sits again near the
  // target, with hysteresis so the rider does not bob in and out (VEH_03).
  let rising=false
  const half=spec.wheelbase/2
  // Collision discs sit so their fronts meet the tyres' leading edges.
  const reach=half+spec.wheelRadius-spec.halfWidth
  const forward=()=>({x:-Math.sin(state.yaw),z:-Math.cos(state.yaw)})
  const contact=(x:number,z:number,yaw:number,sign:number)=>({x:x-Math.sin(yaw)*reach*sign,z:z-Math.cos(yaw)*reach*sign})

  /** The wheels meet an edge at once. Tyres, arms and legs take it up over a few hundredths of a second. */
  function soften(h:number){
    const {y,pitch}=state,dy=y-floor.y,turn=pitch-floor.pitch
    // Ordinary slopes change less than this in one substep.
    if(Math.abs(dy)>.012)ease.y=clamp(ease.y-dy,-spec.kerb,spec.kerb)
    if(Math.abs(turn)>.012)ease.pitch=clamp(ease.pitch-turn,-.25,.25)
    floor.y=y;floor.pitch=pitch
    const k=Math.exp(-h/.05)
    ease.y=Math.abs(ease.y)<1e-4?0:ease.y*k
    ease.pitch=Math.abs(ease.pitch)<1e-4?0:ease.pitch*k
    state.y+=ease.y;state.pitch+=ease.pitch
  }
  function settle(){
    const f=forward()
    const front=ground({x:state.x+f.x*half,z:state.z+f.z*half})
    const rear=ground({x:state.x-f.x*half,z:state.z-f.z*half})
    const mid=ground(state)
    // The frame rides on its two tyres, even where it overhangs a lawn kerb.
    const ys=[front,rear].filter((v):v is number=>v!==undefined)
    if(ys.length)state.y=ys.reduce((a,b)=>a+b,0)/ys.length
    else if(mid!==undefined)state.y=mid
    state.pitch=front!==undefined && rear!==undefined?Math.atan2(front-rear,spec.wheelbase):0
    state.surface=surface(state,mid??state.y)
  }

  function solid(p:Point){
    for(const b of grid.near(p.x,p.z)){
      const dx=p.x-b.x,dz=p.z-b.z
      if(Math.abs(b.c*dx-b.s*dz)<=b.w && Math.abs(b.s*dx+b.c*dz)<=b.d)return true
    }
    return false
  }
  // Bicycle body: two discs reaching the tyres' leading edges, pushed out of
  // the oriented collision boxes as the player capsule is.
  function push(x:number,z:number){
    let nx=0,nz=0,depth=0
    for(const sign of [1,-1]){
      const c=contact(x,z,state.yaw,sign)
      for(const b of grid.near(c.x,c.z)){
        const dx=c.x-b.x,dz=c.z-b.z
        const u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz
        const r=spec.halfWidth
        if(Math.abs(u)>=b.w+r || Math.abs(v)>=b.d+r)continue
        const a=u-clamp(u,-b.w,b.w),h=v-clamp(v,-b.d,b.d)
        const d=Math.hypot(a,h)
        if(d>=r)continue
        if(!d){
          // The contact's centre is inside the box, as for a bicycle parked
          // against a lamp post (VEH_02): out through the shallowest face.
          const pu=b.w+r-Math.abs(u),pv=b.d+r-Math.abs(v)
          const su=Math.sign(u)||1,sv=Math.sign(v)||1
          if(pu<=pv){if(pu>depth){depth=pu;nx=b.c*su;nz=-b.s*su}}
          else if(pv>depth){depth=pv;nx=b.s*sv;nz=b.c*sv}
          continue
        }
        if(r-d>depth){depth=r-d;nx=(b.c*a+b.s*h)/d;nz=(b.c*h-b.s*a)/d}
      }
    }
    return {nx,nz,depth}
  }

  // Try to move the midpoint by (dx, dz). Returns the reason it stopped, if any.
  function travel(dx:number,dz:number,h:number):Stop{
    const nextX=state.x+dx,nextZ=state.z+dz
    const f=forward(),dir=Math.sign(state.speed)||1
    // The leading wheel decides steps and kerbs.
    const lead={x:nextX+f.x*half*dir,z:nextZ+f.z*half*dir}
    const trail={x:nextX-f.x*half*dir,z:nextZ-f.z*half*dir}
    // Ground inside a wall says nothing about steps; the collision handles it.
    const at=(d:number)=>{
      const p={x:lead.x+f.x*d*dir,z:lead.z+f.z*d*dir}
      return solid(p)?null:ground(p)
    }
    const there=ground(lead),behind=ground(trail)
    if(there===undefined)return 'stairs'
    if(behind!==undefined && Math.abs(there-behind)>spec.steepest*spec.wheelbase+spec.treads)return 'stairs'
    // Profile ahead of the leading tyre, every 10 cm from 30 cm behind its
    // contact to a metre ahead. A riser is a run that goes one way and gains
    // 3 cm or more within 10 cm somewhere; without that it is a slope (ENV_87,
    // the climbs from La Marina). One riser is the edge of a sidewalk, and the
    // bicycle rides over it. Several the same way are a flight, however low
    // each tread.
    const profile:number[]=[]
    for(let d=-.3;d<=1.0001;d+=.1){
      const y=at(d)
      if(y===undefined)return 'stairs'
      profile.push(y??profile.at(-1)??there)
    }
    let run=0,steep=false,edge=0,began=0
    const up={n:0,rise:0,high:0,first:0,last:0},down={n:0,rise:0,high:0,first:0,last:0}
    for(let k=1;k<=profile.length;k++){
      const d=k<profile.length?profile[k]!-profile[k-1]!:0
      if(Math.abs(d)>.01 && d*run>=0){run+=d;steep||=Math.abs(d)>=.03;continue}
      if(steep){
        const way=run>0?up:down,rise=Math.abs(run)
        if(!way.n++)way.first=began
        way.last=began;way.rise+=rise;way.high=Math.max(way.high,rise);edge=Math.max(edge,rise)
      }
      run=Math.abs(d)>.01?d:0;steep=Math.abs(d)>=.03;began=k
    }
    // Low and deep steps, as in the passage behind the Cathedral, are ridden like a slope.
    const low=(way:typeof up)=>way.high<=spec.lowStep && way.rise/way.n<=spec.lowSlope*(way.last-way.first)/(way.n-1)*.1+1e-6
    if(edge>spec.kerb || [up,down].some(way=>way.n>1 && way.rise>spec.treads && !low(way)))return 'stairs'
    // Garden beds have hedges and flowers. The way out of one is free.
    if(up.rise>spec.treads){
      const beyond={x:lead.x+f.x*.6*dir,z:lead.z+f.z*.6*dir}
      if(surface(beyond,ground(beyond)??there)==='grass' && state.surface!=='grass')return 'stairs'
    }
    if(edge)shock=Math.max(shock,Math.abs(there-profile[0]!)*.5)
    if(people){
      for(const p of people()){
        if(Math.hypot(lead.x-p.x,lead.z-p.z)<walkerRadius+spec.halfWidth)return 'person'
      }
    }
    const hit=push(nextX,nextZ)
    if(hit.depth===Infinity)return 'wall'
    if(hit.depth>0){
      // Slide: keep the motion along the wall, lose the part into it.
      const into=-(hit.nx*f.x+hit.nz*f.z)*state.speed
      if(into>spec.crash){state.impact=into;return 'wall'}
      state.x=nextX+hit.nx*hit.depth
      state.z=nextZ+hit.nz*hit.depth
      if(push(state.x,state.z).depth>1e-6){state.x-=dx;state.z-=dz;return 'wall'}
      // The front wheel deflects along the wall: the heading turns to the
      // wall's tangent and the speed into the wall is lost once.
      const along=Math.sqrt(Math.max(0,1-(hit.nx*f.x+hit.nz*f.z)**2))
      state.speed*=along
      if(along>.05){
        const dot=hit.nx*f.x+hit.nz*f.z
        state.yaw=Math.atan2(-(f.x-hit.nx*dot),-(f.z-hit.nz*dot))
      }
      travelled+=Math.hypot(dx,dz)
      if(Math.abs(state.speed)<.05){state.impact=into;return 'wall'}
      return null
    }
    state.x=nextX;state.z=nextZ
    travelled+=Math.hypot(dx,dz)
    return null
  }

  function substep(h:number,c:RideControls){
    const drive=clamp(c.drive,0,1),brake=clamp(c.brake,0,1),steer=clamp(c.steer,-1,1)
    const v=state.speed,speed=Math.abs(v)
    const {rolling,roughness}=SURFACES[state.surface]
    const effort=c.sprint && drive>0?'sprint':'cruise'
    const resist=rolling*spec.mass*g+.5*spec.air*spec.dragArea*v*v
    const slope=-spec.mass*g*Math.sin(state.pitch)
    // The rider picks a speed from the effort and the surface, pushes up to
    // it with peak power, limited by crank force at low speed, then holds it.
    // Near pedestrians the rider keeps to a walkway pace.
    const limit=walkways && state.surface==='paving'?spec.walkway:Infinity
    const aim=Math.min(limit,drive*spec.target[effort]*spec.comfort[state.surface])
    const peak=Math.min(spec.force[effort],spec.power[effort]/Math.max(speed,.5))
    const hold=Math.max(0,resist-slope)
    let force=drive>0 && v>=0?(v<aim-.15?peak:v<aim?hold+(peak-hold)*(aim-v)/.15:Math.min(hold,peak)*Math.max(0,1-(v-aim)*4)):0
    force=Math.min(force,peak)
    const sprinting=!!c.sprint && drive>0 && v>0
    rising=sprinting && (rising?v<aim-.6:v<aim-1.5)
    let a=(force+slope)/spec.mass
    // Stopped, brake held on for a moment and no pedalling: the rider
    // walks the bicycle backwards with a foot down, lever released.
    holding=drive===0 && brake>.5 && (speed<.05 || holding>0 && speed<spec.footDown)?holding+h:0
    const walking=holding>=.25
    // Pedalling while rolling backwards: the rider plants a foot and stops
    // the bicycle at once, then pedals off (VEH_04).
    const plant=drive>0 && v<0?spec.plant:0
    const decel=resist/spec.mass+(walking?0:brake*spec.brake)+plant+(speed>limit?Math.min(1.5,(speed-limit)*2):0)
    // Resistance and brakes never reverse the bicycle.
    if(v>0)state.speed=Math.max(0,v+(a-decel)*h)
    else state.speed=Math.min(0,v+(a+decel)*h)
    if(state.speed===0 && a>decel)state.speed=(a-decel)*h
    if(walking)state.speed=Math.max(-spec.backward,Math.min(0,state.speed)-4*h)

    // Steering: the largest angle the rider uses falls with speed so the
    // lateral acceleration stays within the largest lean.
    const u=Math.max(Math.abs(state.speed),.1)
    const reach=Math.min(spec.steerMax,Math.atan(spec.wheelbase*g*Math.tan(spec.leanMax)/(u*u)))
    const target=steer*reach
    state.steer+=clamp(target-state.steer,-spec.steerRate*h,spec.steerRate*h)
    // Drawn bars: the input over at least barsMin, easing like the steering.
    const bars=steer*Math.max(reach,spec.barsMin)
    state.bars+=clamp(bars-state.bars,-spec.steerRate*1.5*h,spec.steerRate*1.5*h)
    // A stationary bicycle can still turn its bars, but does not turn.
    let yawRate=state.speed*Math.tan(state.steer)/spec.wheelbase
    // Foot down, the rider walks the bicycle round: the turn no longer
    // needs speed, as when lining up at a kerb or backing off a flight.
    const slow=1-clamp(Math.abs(state.speed)/spec.footDown,0,1)
    yawRate+=slow*steer*spec.pivot*Math.sign(state.speed||1)*(Math.abs(yawRate)<spec.pivot?1:0)
    // Lean follows the turn with a lag: the rider first steers out, then leans in.
    const leanTarget=clamp(Math.atan(state.speed*state.speed*Math.tan(state.steer)/(spec.wheelbase*g)),-spec.leanMax,spec.leanMax)
    state.lean+=(leanTarget-state.lean)*(1-Math.exp(-h/spec.leanLag))
    const yaw=state.yaw
    state.yaw-=yawRate*h
    const mid=(yaw+state.yaw)/2
    const dx=-Math.sin(mid)*state.speed*h,dz=-Math.cos(mid)*state.speed*h
    const stop=dx||dz?travel(dx,dz,h):null
    // Turning on the spot must not swing a wheel into a wall.
    if(!dx && !dz && state.yaw!==yaw && push(state.x,state.z).depth>0)state.yaw=yaw
    if(stop){
      if(stop!=='wall' || !state.impact)state.impact=Math.abs(state.speed)
      state.stopped=stop
      state.speed=0
      state.yaw=yaw
      shock=Math.max(shock,Math.min(.04,state.impact*.01))
    }else if(Math.abs(state.speed)>.5)state.stopped=null
    settle()
    soften(h)

    state.wheel+=state.speed/spec.wheelRadius*h
    // Freewheel: the cranks turn while the rider pedals forward. Holding the
    // pedal, the legs keep spinning at the wheel's pace even where little or
    // no force is needed, so cadence does not flicker at the target speed.
    const pedalling=c.drive>0 && state.speed>0
    const crankRate=pedalling?state.speed/spec.wheelRadius/spec.gear:0
    state.crank+=crankRate*h
    state.cadence=crankRate*60/(2*Math.PI)
    state.standing=pedalling && (rising || state.pitch>.06)
    state.footDown=Math.abs(state.speed)<spec.footDown
    // Surface texture: a smooth deterministic ripple on distance travelled,
    // plus decaying kerb shocks.
    shock*=Math.exp(-h*9)
    const ripple=Math.sin(travelled*23.1)*.6+Math.sin(travelled*57.7+1.3)*.4
    state.bump=ripple*roughness*Math.min(1,Math.abs(state.speed)/3)+shock*Math.sin(travelled*40)
  }

  function step(dt:number,controls:RideControls){
    // Fixed 240 Hz substeps keep 30 and 60 Hz frames on the same path.
    const time=clamp(dt,0,.15),steps=Math.ceil(time*240-1e-9)
    grid.update(blocks)
    for(let i=0;i<steps;i++)substep(time/steps,controls)
  }
  function place(x:number,z:number,yaw:number){
    Object.assign(state,{x,z,yaw,speed:0,steer:0,bars:0,lean:0,cadence:0,standing:false,footDown:true,bump:0,stopped:null,impact:0})
    shock=0;holding=0;rising=false
    grid.update(blocks)
    // Never start inside a wall: step out along the contact normal.
    for(let i=0;i<8;i++){
      const hit=push(state.x,state.z)
      if(!(hit.depth>0))break
      state.x+=hit.nx*(hit.depth+1e-4);state.z+=hit.nz*(hit.depth+1e-4)
    }
    settle()
    ease.y=ease.pitch=0;floor.y=state.y;floor.pitch=state.pitch
  }
  function footprint():Block{
    return {x:state.x,z:state.z,top:state.y+1.1,c:Math.cos(state.yaw),s:Math.sin(state.yaw),
      w:spec.halfWidth,d:half+spec.wheelRadius}
  }
  function beside(clearance=.32){
    grid.update(blocks)
    const r={x:Math.cos(state.yaw),z:-Math.sin(state.yaw)}
    const off=spec.halfWidth+clearance+.08,room=clearance*1.5
    for(const side of [1,-1] as const){
      const p={x:state.x+r.x*off*side,z:state.z+r.z*off*side}
      const y=ground(p)
      if(y===undefined || Math.abs(y-state.y)>spec.kerb)continue
      const clear=grid.region(p.x-room,p.z-room,p.x+room,p.z+room,[]).every(b=>{
        const dx=p.x-b.x,dz=p.z-b.z
        return Math.abs(b.c*dx-b.s*dz)>b.w+clearance || Math.abs(b.s*dx+b.c*dz)>b.d+clearance
      })
      if(clear)return {...p,y,side}
    }
    return null
  }
  place(state.x,state.z,state.yaw)
  return {spec,state,step,place,footprint,beside}
}
