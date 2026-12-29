import {
  BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, DoubleSide, Group, InstancedMesh,
  Matrix4, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Flocks of rock pigeons on open plaza paving (ART_04). The simulation is pure
// and seeded, driven only by the paced frame time, so captures stay
// deterministic. Distances in metres, Y up, as in tasks/evidence/REF_01.

export interface Home{readonly x:number,readonly z:number,readonly radius:number,readonly count:number}
/** Player or camera position and horizontal speed in m/s. */
export interface Threat{readonly x:number,readonly z:number,readonly speed:number}
/** SL_24. A bird that is shot falls (`down`), lies still for a moment and is then `gone`. Only a mission does that. */
export type BirdState='ground'|'flee'|'away'|'land'|'down'|'gone'

// Open paving disks clear of every collider by at least 0.4 m, at pavement
// height 0.055 m and outside the nave (see tests/pigeons.test.mjs).
export const HOMES:readonly (Home & {readonly id:string})[]=Object.freeze([
  {id:'south',x:0,z:18,radius:2.2,count:9},
  {id:'west',x:-15,z:0,radius:2.2,count:7},
  {id:'east',x:18,z:-15,radius:2.2,count:8},
  {id:'north',x:0,z:-24,radius:2.2,count:6},
].map(h=>Object.freeze(h)))
export const PAVING=.055

/** Scatter distances: a walk alarms birds nearby, a run or sprint from farther away. */
export const ALARM={walk:3,run:5.5,speed:3}

export interface Bird{
  home:number
  state:BirdState
  x:number,y:number,z:number
  /** Facing, as Object3D.rotation.y: 0 faces −Z. */
  yaw:number
  /** Seconds left in the current action. */
  timer:number
  /** Ground action: 0 idle, 1 peck, 2 walk. */
  action:number
  tx:number,tz:number
  /** Flight: orbit angle and radius around the home, altitude and landing start. */
  angle:number,orbit:number,altitude:number
  fx:number,fy:number,fz:number,progress:number
  /** Animation phases. */
  wing:number,peck:number
}

export function seeded(seed:number){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6D2B79F5)>>>0
    let t=a
    t=Math.imul(t^t>>>15,t|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
}

const TAU=Math.PI*2
const facing=(dx:number,dz:number)=>Math.atan2(-dx,-dz)
const turnToward=(from:number,to:number,rate:number)=>{
  const d=Math.atan2(Math.sin(to-from),Math.cos(to-from))
  return from+Math.max(-rate,Math.min(rate,d))
}

export function flockSimulation({homes=HOMES,seed=48,reduced=()=>false,rest=6}:{homes?:readonly Home[],seed?:number,reduced?:()=>boolean,rest?:number}={}){
  const random=seeded(seed)
  const spot=(h:Home)=>{
    const a=random()*TAU,r=Math.sqrt(random())*h.radius
    return [h.x+Math.cos(a)*r,h.z+Math.sin(a)*r] as const
  }
  const birds:Bird[]=[]
  homes.forEach((h,home)=>{
    for(let i=0;i<h.count;i++){
      const [x,z]=spot(h)
      birds.push({home,state:'ground',x,y:PAVING,z,yaw:random()*TAU,timer:random()*2,action:0,tx:x,tz:z,
        angle:0,orbit:0,altitude:0,fx:0,fy:0,fz:0,progress:0,wing:random(),peck:0})
    }
  })
  // Leave the threat behind, then circle for `rest` seconds up to twice that above the home until it is safe.
  function flee(b:Bird,fromX:number,fromZ:number){
    if(b.state!=='ground' && b.state!=='land')return false
    const low=reduced()
    const away=Math.atan2(b.z-fromZ,b.x-fromX)+(random()-.5)*.9
    b.state='flee'
    b.timer=low?.9:1.4+random()*.5
    b.angle=away
    b.orbit=low?3+random()*1.5:7+random()*5
    b.altitude=low?1.4+random()*.6:9+random()*5
    b.yaw=facing(Math.cos(away),Math.sin(away))
    return true
  }
  function ground(b:Bird,dt:number){
    b.timer-=dt
    if(b.timer<=0){
      const h=homes[b.home]!,r=random()
      b.action=r<.45?1:r<.8?2:0
      b.timer=b.action===2?1.2+random()*1.5:.8+random()*2.2
      if(b.action===2){
        const [x,z]=spot(h)
        b.tx=x;b.tz=z
      }else b.yaw+=(random()-.5)*1.2
    }
    if(b.action===2){
      const dx=b.tx-b.x,dz=b.tz-b.z,d=Math.hypot(dx,dz)
      if(d>.03){
        b.yaw=turnToward(b.yaw,facing(dx,dz),dt*6)
        const step=Math.min(d,dt*.28)
        b.x+=dx/d*step;b.z+=dz/d*step
      }else b.action=0
    }
    b.peck=b.action===1?b.peck+dt:0
    b.y=PAVING
  }
  /** SL_25. Birds of a finished flock, on their way out of the plaza. */
  const leaving=new Set<Bird>()
  function fly(b:Bird,dt:number,threat:Threat|null,low:boolean){
    const h=homes[b.home]!
    b.wing+=dt*(low?3:b.state==='away'?5:9)
    if(b.state==='flee' || b.state==='away'){
      // Climb out along the escape bearing, then orbit the home.
      const speed=low?2.2:b.state==='flee'?6:5
      b.angle+=dt*speed/Math.max(b.orbit,1)*(b.state==='away'?1:.35)
      const cx=h.x+Math.cos(b.angle)*b.orbit,cz=h.z+Math.sin(b.angle)*b.orbit
      const dx=cx-b.x,dz=cz-b.z,d=Math.hypot(dx,dz)
      const move=Math.min(d,dt*speed)
      if(d>1e-6){b.x+=dx/d*move;b.z+=dz/d*move;b.yaw=turnToward(b.yaw,facing(dx,dz),dt*4)}
      b.y+=(b.altitude-b.y)*(1-Math.exp(-dt*(low?2.2:1.6)))
      b.timer-=dt
      if(b.state==='flee' && b.timer<=0){b.state='away';b.timer=low?2.5+random()*1.5:rest+random()*rest}
      else if(b.state==='away' && b.timer<=0){
        // Land once the player is beyond alarm range of every spot in the home,
        // with a metre to spare, so a landing never triggers a new scatter.
        const range=threat && threat.speed>=ALARM.speed?ALARM.run:ALARM.walk
        const safe=!threat || Math.hypot(threat.x-h.x,threat.z-h.z)>h.radius+range+1
        if(!safe){b.timer=1+random()*2;return}
        const [x,z]=spot(h)
        b.state='land';b.tx=x;b.tz=z;b.fx=b.x;b.fy=b.y;b.fz=b.z;b.progress=0
      }
      return
    }
    // Glide down to a fresh spot in the home, easing in over the last metre.
    const duration=low?1.4:2.6
    b.progress=Math.min(1,b.progress+dt/duration)
    const t=b.progress,ease=1-(1-t)**2
    const x=b.fx+(b.tx-b.fx)*ease,z=b.fz+(b.tz-b.fz)*ease
    if(Math.hypot(x-b.x,z-b.z)>1e-6)b.yaw=turnToward(b.yaw,facing(x-b.x,z-b.z),dt*5)
    b.x=x;b.z=z
    b.y=PAVING+(b.fy-PAVING)*(1-t)**1.6
    if(t>=1){b.state='ground';b.y=PAVING;b.action=0;b.timer=.5+random();b.peck=0}
  }
  /** Advance by dt seconds. Returns true while any bird is visibly moving. */
  function update(dt:number,threat:Threat|null){
    const step=Math.min(Math.max(dt,0),.1)
    if(!step)return false
    const low=reduced()
    if(threat){
      const range=threat.speed>=ALARM.speed?ALARM.run:ALARM.walk
      for(const b of birds){
        if(b.state!=='ground' && b.state!=='land')continue
        // The player can return during the glide. Check the landing spot
        // before the bird touches down, even if it is still high above it.
        const x=b.state==='land'?b.tx:b.x,z=b.state==='land'?b.tz:b.z
        if(Math.hypot(x-threat.x,z-threat.z)<range)scatterFlock(b.home,threat.x,threat.z)
      }
    }
    for(const b of birds){
      if(b.state==='gone')continue
      if(b.state==='down')fall(b,step)
      else if(leaving.has(b))depart(b,step)
      else if(b.state==='ground')ground(b,step)
      else fly(b,step,threat,low)
    }
    return true
  }
  // One bird taking off alarms the rest of its flock.
  function scatterFlock(home:number,x:number,z:number){
    let n=0
    for(const b of birds)if(b.home===home && flee(b,x,z))n++
    return n
  }
  /** Scatter every grounded or landing bird, for example on a tremor. Returns the number that took off. */
  function scatter(origin?:{x:number,z:number}){
    let n=0
    for(const b of birds){
      const h=homes[b.home]!
      if(flee(b,origin?.x??h.x+(random()-.5),origin?.z??h.z+(random()-.5)))n++
    }
    return n
  }
  /** SL_24. A bird that was hit drops to the paving. The others of its flock take off. */
  function drop(index:number,from:Pick<Threat,'x'|'z'>){
    const b=birds[index]
    if(!b||b.state==='down'||b.state==='gone')return false
    b.state='down';b.timer=1.6;b.progress=0
    scatterFlock(b.home,from.x,from.z)
    return true
  }
  function fall(b:Bird,dt:number){
    if(b.y>PAVING){
      b.progress+=dt*9.8
      b.y=Math.max(PAVING,b.y-b.progress*dt)
      b.yaw+=dt*5
    }else{
      b.timer-=dt
      if(b.timer<=0)b.state='gone'
    }
  }
  /** Straight out over the roofs, and gone. */
  function depart(b:Bird,dt:number){
    b.wing+=dt*9
    b.x+=Math.sin(b.angle)*dt*11;b.z+=Math.cos(b.angle)*dt*11
    b.y+=dt*5
    b.yaw=turnToward(b.yaw,facing(Math.sin(b.angle),Math.cos(b.angle)),dt*6)
    b.timer-=dt
    if(b.timer<=0){b.state='gone';leaving.delete(b)}
  }
  /** SL_24, SL_25. A finished flock leaves for good, also the birds that are in the air. */
  function dismiss(home:number,from:Pick<Threat,'x'|'z'>){
    for(const b of birds){
      if(b.home!==home||b.state==='down'||b.state==='gone')continue
      b.state='flee';b.timer=5+random()
      b.angle=Math.atan2(b.x-from.x,b.z-from.z)+(random()-.5)*.8
      leaving.add(b)
    }
  }
  return {birds,update,scatter,alarm:scatterFlock,drop,dismiss}
}

// ---------- Rendering ----------

const BODY=new Color(0x7c838c)
export const PLUMAGE=[0x7c838c,0x6d737b,0x8f9499,0x575c63,0xa6a8a6,0x7a7470].map(c=>new Color(c))

function bodyGeometry(){
  const body=new SphereGeometry(1,16,12).scale(.085,.075,.15).translate(0,.13,0)
  const head=new SphereGeometry(.045,12,8).translate(0,.235,-.12)
  const neck=new SphereGeometry(1,8,6).scale(.05,.06,.05).translate(0,.19,-.09)
  const beak=new ConeGeometry(.012,.04,5).rotateX(-Math.PI/2).translate(0,.232,-.175)
  const tail=new PlaneGeometry(.09,.13).rotateX(-Math.PI/2-.25).translate(0,.12,.19)
  const legs=new ConeGeometry(.012,.07,4).translate(0,.035,0)
  const parts=[body,head,neck,beak,tail,legs].map(g=>g.index?g.toNonIndexed():g)
  for(const p of parts){p.deleteAttribute('uv')}
  const merged=mergeGeometries(parts)!
  merged.computeVertexNormals()
  return merged
}
// A tapered, swept wing hinged at its root on local X = 0, spanning +X in the
// XZ plane. Half-span 0.26 m, as for a rock pigeon. −Z is the leading edge.
function wingGeometry(){
  const rf=[0,0,-.055],rb=[0,0,.075],mf=[.13,0,-.045],mb=[.12,0,.08],tip=[.26,0,.1]
  const positions=new Float32Array([...rf,...rb,...mb, ...rf,...mb,...mf, ...mf,...mb,...tip])
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(positions,3))
  g.computeVertexNormals()
  return g
}
function shadowTexture(){
  const size=32
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):undefined
  if(!canvas)return undefined
  canvas.width=canvas.height=size
  const g=canvas.getContext('2d')!
  const gradient=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2)
  gradient.addColorStop(0,'rgba(0,0,0,0.55)')
  gradient.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=gradient
  g.fillRect(0,0,size,size)
  return new CanvasTexture(canvas)
}

/**
 * Instanced flocks: one draw call for bodies, one for wings and one for soft
 * contact shadows. Shadow maps stay static between camera moves, so birds use
 * blob shadows rather than casting into them.
 */
export function pigeons(options:Parameters<typeof flockSimulation>[0]={}){
  const sim=flockSimulation(options)
  const n=sim.birds.length
  const root=new Group()
  root.name='pigeons'
  const material=new MeshStandardMaterial({color:0xffffff,roughness:.85,metalness:0})
  const bodies=new InstancedMesh(bodyGeometry(),material,n)
  const wings=new InstancedMesh(wingGeometry(),new MeshStandardMaterial({color:0xffffff,roughness:.9,side:DoubleSide}),n*2)
  const map=shadowTexture()
  const shadows=new InstancedMesh(new CircleGeometry(.16,12).rotateX(-Math.PI/2),
    new MeshBasicMaterial({color:0x000000,transparent:true,opacity:map?1:.25,depthWrite:false,...(map?{map}:{})}),n)
  const random=seeded(7)
  sim.birds.forEach((_,i)=>{
    const c=PLUMAGE[Math.floor(random()*PLUMAGE.length)]??BODY
    bodies.setColorAt(i,c)
    wings.setColorAt(2*i,c);wings.setColorAt(2*i+1,c)
  })
  for(const mesh of [bodies,wings,shadows]){
    mesh.frustumCulled=false
    mesh.castShadow=false
    mesh.receiveShadow=mesh!==shadows
    root.add(mesh)
  }
  shadows.renderOrder=1
  const o=new Object3D(),w=new Object3D(),m=new Matrix4()
  function draw(){
    const low=options.reduced?.()??false
    sim.birds.forEach((b,i)=>{
      const airborne=b.state!=='ground'&&b.state!=='down',shown=b.state!=='gone'
      // Pecking dips the whole bird; flight pitches it into the climb.
      const peck=b.state==='ground' && b.action===1 && !low?Math.max(0,Math.sin(b.peck*9))*.5:0
      o.position.set(b.x,b.y,b.z)
      // A fallen bird lies on its side.
      o.rotation.set(airborne?-.18:-peck,b.yaw,b.state==='down'?1.45:0,'YXZ')
      if(b.state==='down')o.position.y+=.05
      o.scale.setScalar(shown?1:0)
      o.updateMatrix()
      bodies.setMatrixAt(i,o.matrix)
      const flap=airborne?Math.sin(b.wing*TAU)*(low?.35:1.05):0
      for(const side of [-1,1]){
        w.position.set(side*.06,.17,-.01)
        // Folded wings are part of the body silhouette. Flat wings appear only
        // in flight and beat about the body axis.
        w.rotation.set(0,0,side*flap,'YXZ')
        w.scale.set(airborne?side:0,airborne?1:0,airborne?1:0)
        w.updateMatrix()
        m.multiplyMatrices(o.matrix,w.matrix)
        wings.setMatrixAt(2*i+(side>0?1:0),m)
      }
      const lift=b.y-PAVING
      const s=Math.max(.15,1-lift/4)
      o.position.set(b.x,PAVING+.004,b.z)
      o.rotation.set(0,0,0)
      o.scale.setScalar(lift>12||!shown?0:s)
      o.updateMatrix()
      o.scale.setScalar(1)
      shadows.setMatrixAt(i,o.matrix)
    })
    for(const mesh of [bodies,wings,shadows])mesh.instanceMatrix.needsUpdate=true
  }
  draw()
  if(bodies.instanceColor)bodies.instanceColor.needsUpdate=true
  if(wings.instanceColor)wings.instanceColor.needsUpdate=true
  return {
    root,
    birds:sim.birds,
    scatter:sim.scatter,
    alarm:sim.alarm,
    drop:sim.drop,
    dismiss:sim.dismiss,
    /** Advance the flocks and refresh the instances. */
    update(dt:number,threat:Threat|null){
      const moving=sim.update(dt,threat)
      if(moving)draw()
      return moving
    },
    dispose(){
      root.removeFromParent()
      for(const mesh of [bodies,wings,shadows]){
        mesh.geometry.dispose()
        ;(mesh.material as MeshStandardMaterial).map?.dispose()
        ;(mesh.material as MeshStandardMaterial).dispose()
        mesh.dispose()
      }
    },
  }
}
