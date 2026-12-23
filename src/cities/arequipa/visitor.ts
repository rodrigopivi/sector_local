import {Frustum,Matrix4,Sphere,Vector3,type Object3D,type PerspectiveCamera} from 'three/webgpu'
import {clearance,type pedestrians} from '../../pedestrians'
import {cathedral,collisionLayout,groundSampler,type Block} from '../../traversal'
import {portalDimensions} from '../../portalStairs'
import {castLook,seeded,type Look} from '../../residentLooks'
import {createResident,ownShared,sharedFrom} from '../../residents/pilot'
import {createNavigation} from '../../residents/navigation'
import {gardenPlaces} from '../../residents/places'
import {createVisitor} from '../../residents/visitor'
import type {Data} from '../../residents/model'
import {SceneSession} from '../../generative/session'
import type {ResolvedScene} from '../../generative/resolve'
import {clipRegistry,libraryKey} from '../../generative/motion/actions/library'
import {prepareMotion,type Performer} from '../../generative/motion/actions/resident'
import {createContact} from '../../generative/motion/contact/resident'
import {createSitting} from '../../generative/motion/seating/resident'
import type {Clip} from '../../../tools/generative/clips/clip.mjs'
import library from '../../../content/fixtures/gen41/library.json?url'

// GEN_51 • Casts residents for the plaza with the motion QA_31 adopted.
// GEN_53 • One of them walks up to the player. The others live there too and
// greet whoever comes near. Loaded once the player walks. Anything missing leaves the city as it was.

// Only the library and its pack may ship. The rights record beside them stays in the repository.
const packs=import.meta.glob<string>('../../../content/fixtures/gen41/clips-*.bin',{query:'?url',import:'default',eager:true})
const urls=new Map([['library.json',library],...Object.entries(packs).map(([k,url])=>[k.slice(k.lastIndexOf('/')+1),url] as const)])
const registry=clipRegistry(()=>async file=>{
  const url=urls.get(file)
  if(!url)throw Error('No file '+file)
  const response=await fetch(url)
  if(!response.ok)throw Error('HTTP '+response.status)
  return new Uint8Array(await response.arrayBuffer())
})
const LIBRARY={id:'resident.motion',version:1}
const PACK='plaza.visitor'
const motion=(id:string)=>JSON.stringify({
  motionVersion:1,packId:PACK,contentVersion:1,rig:{id:'resident.mh14',rigMapVersion:1},library:LIBRARY,
  // The bow and turn clips stay on hold (QA_31).
  styles:{warm:{walk:{clips:{'move.walk':1},gain:[.95,1]},greet:{clips:{'greet.wave':1},tempo:[1.05,1.15],gain:[.95,1]}}},
  requests:[{id:'visitor.walk',actor:id,action:'walk',style:'warm'},{id:'visitor.greet',actor:id,action:'greet',style:'warm'}],
})
const scene=(id:string,seeds:Member['seeds']):ResolvedScene=>({cityId:'arequipa',packId:PACK,contentVersion:1,generatorVersion:1,seed:seeds.body,scenario:null,anchors:[],
  records:[{id,kind:'resident',family:'adult',identity:{} as never,anchor:null,transform:null,params:{},sources:{},seeds}]})
const fountain={x:0,z:0}
/** Metres within which the resident joins the player's obstacles. */
const REACH=5
/** Metres from which they walk up to a player once. */
const MEET=40
/** Metres from the player at which they come in, just out of sight, and beyond which they start again nearer if nobody has seen them.  */
const NEAR=8.5,FAR=15,LOST=32,MOVES=3
/** Corners and crossings of the garden paths, and what one sees from them. */
export const stops=[
  {x:14.2,z:13.9,look:fountain},{x:-14.2,z:14.1,look:fountain},{x:-13.9,z:-13.4,look:fountain},{x:13.8,z:-6.5,look:fountain},
  {x:.5,z:-14.2,look:fountain},{x:37.6,z:.4,look:{x:60,z:0}},{x:-37.4,z:-1.2,look:{x:-60,z:0}},
  {x:20.6,z:36.4,look:fountain},{x:-20.2,z:-36.6,look:cathedral.world(0,0)},{x:0,z:-36.5,look:cathedral.world(0,0)},
]
export const bounds={x0:-42.4,x1:42.4,z0:-41,z1:41}
/** Where he stands from the start, on the path ahead of the usual spawn, and that spawn. */
export const first={x:3,z:23},spawn={x:0,z:35}
/** Where they may come in while the player is outside the plaza. */
export const entries=[{x:17.2,z:37},{x:-17.2,z:37},{x:38.4,z:4},{x:-38.4,z:-4},{x:17.2,z:-36.6}]

/** Someone who lives in the plaza. */
export interface Member {
  readonly id:string,readonly seeds:{readonly body:number,readonly face:number,readonly idle:number}
  readonly look:(random:()=>number)=>Look
  /** Metres per second at ease. */
  readonly speed:number
  /** Where they stand when play begins at the usual spawn. */
  readonly home:{readonly x:number,readonly z:number}
  /** Whether they walk up to the player. Only one does. */
  readonly host:boolean
}
export const members:readonly Member[]=[
  {id:'plaza.visitor',seeds:{body:51,face:51,idle:510},speed:1.15,home:first,host:true,
    look:r=>castLook({portrait:'12',build:{weight:.48,muscle:.5}},
      {outfit:'male_casualsuit02',shoes:'shoes02',hat:null,hair:'short02',style:'plain',top:0x4f6f5c,bottom:0x3a3f4a},r)},
  {id:'plaza.student',seeds:{body:61,face:61,idle:613},speed:1.24,home:{x:-3.5,z:15.5},host:false,
    look:r=>castLook({portrait:'01',build:{weight:.4}},
      {outfit:'female_casualsuit01',shoes:'shoes04',hat:null,hair:'ponytail01',style:'pack',top:0xc79a3c,bottom:0x5f7ba6},r,1.58)},
  {id:'plaza.grandfather',seeds:{body:62,face:62,idle:627},speed:.98,home:{x:14.2,z:15.5},host:false,
    look:r=>castLook({portrait:'34',build:{weight:.55,muscle:.4}},
      {outfit:'male_elegantsuit01',shoes:'shoes01',hat:'fedora01',hair:null,style:'plain',top:0x6a5d4d,bottom:0x3d3b38},r,1.68)},
  {id:'plaza.neighbour',seeds:{body:63,face:63,idle:631},speed:1.05,home:{x:-13.5,z:21},host:false,
    look:r=>castLook({portrait:'29',build:{weight:.72}},
      {outfit:'female_elegantsuit01',shoes:'shoes03',hat:null,hair:'short03',style:'scarf',top:0x9a6b8f,bottom:0x7a6a58},r,1.54)},
]

/** The plaza as the residents see it. Shared with the tests. */
export function plaza() {
  const ground=groundSampler(),{blocks:all}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
  const blocks=all.filter(b=>{const r=Math.hypot(b.w,b.d)+2;return b.x+r>bounds.x0 && b.x-r<bounds.x1 && b.z+r>bounds.z0 && b.z-r<bounds.z1})
  const holds=(b:Block,x:number,z:number)=>{const dx=x-b.x,dz=z-b.z;return Math.abs(b.c*dx-b.s*dz)<=b.w && Math.abs(b.s*dx+b.c*dz)<=b.d}
  const without=new Map(gardenPlaces.map(s=>[s.id,blocks.filter(b=>!holds(b,s.x,s.z))]))
  const clear=(x:number,z:number,seat?:string)=>clearance(x,z,seat===undefined?blocks:without.get(seat)??blocks)
  // Paving with room to stand. Lawns lie higher and the road lower.
  const level=(p:{x:number,z:number})=>Math.abs((ground(p)??9)-.055)<.02
  const paving:{x:number,z:number}[]=[]
  for(let x=bounds.x0+1;x<bounds.x1;x+=1.5)for(let z=bounds.z0+1;z<bounds.z1;z+=1.5)
    if(level({x,z}) && clear(x,z)>.8)paving.push({x,z})
  return {ground,clear,level,paving,navigation:createNavigation({ground,clear,bounds})}
}

export interface Hosts {
  readonly scene:Object3D,readonly camera:PerspectiveCamera,readonly crowd:ReturnType<typeof pedestrians>,readonly data:Data
  readonly reduced:()=>boolean,readonly compile:(objects:Object3D[])=>Promise<void>
  /** The player's live obstacles, or undefined before the first walk. */
  readonly obstacles:()=>Block[]|undefined
  /** Whether the crowd is complete. The others wait for that, so that neither slows the other down. */
  readonly ready?:()=>boolean
}
/** What the members share: the plaza, and whose turn it is to greet. */
export interface Company {readonly town:ReturnType<typeof plaza>,turn():boolean}
/** Seconds between two people raising a hand. */
const APART=6
/**
 * Everyone, one after another. The first is there as soon as this resolves.
 * The others follow one at a time, and one who cannot be loaded stays away.
 */
export async function mountVisitors(hosts:Hosts,cast:readonly Member[]=members) {
  let time=0,last=-APART,disposed=false,away=false
  const company:Company={town:plaza(),turn(){if(time-last<APART)return false;last=time;return true}}
  type One=Awaited<ReturnType<typeof mountVisitor>>
  const list:One[]=[await mountVisitor(hosts,cast[0],company)]
  const complete=(async()=>{
    for(const member of cast.slice(1)){
      do await new Promise(resolve=>setTimeout(resolve,hosts.ready?250:0))
      while(!disposed && hosts.ready?.()===false)
      if(disposed)return
      try{
        const one=await mountVisitor(hosts,member,company)
        if(disposed)return void await one.dispose()
        if(away)one.leave()
        list.push(one)
      }catch(error){console.warn(member.id,error)}
    }
  })()
  return {
    list,complete,
    update(dt:number,player:{x:number,y?:number,z:number}|null){time+=dt;for(const one of list)one.update(dt,player)},
    leave(){away=true;for(const one of list)one.leave()},
    restore(){away=false;for(const one of list)one.restore()},
    async dispose(){disposed=true;await complete;await Promise.all(list.map(one=>one.dispose()))},
  }
}
export async function mountVisitor({scene:world,camera,crowd,data,reduced,compile,obstacles}:Hosts,member=members[0]!,company?:Company) {
  const {id:ID,seeds}=member,home=member.home
  const lent=sharedFrom(crowd,data)
  if(!lent)throw Error('The crowd is not ready')
  const session=new SceneSession<{performer?:Performer,sit?:Clip}>(),box:{performer?:Performer,sit?:Clip}={}
  const own=ownShared(lent)
  const look=member.look(seeded(seeds.body))
  const actor=createResident({id:ID,look,transform:{x:0,y:0,z:0,yaw:0},gaze:null,gesture:'wave',idleLook:true,seeds} as Parameters<typeof createResident>[0],own.shared,{reduced})
  const {ground,clear,level,navigation,paving}=company?.town??plaza()
  /** Ahead of the player, a little to one side, so that they do not hide him from the camera. */
  let host:{x:number,z:number}|null=null
  function meet() {
    const p=actor.root.position,a=host && {x:host.x+pace.x*LEAD,z:host.z+pace.z*LEAD},f=camera.getWorldDirection(new Vector3()),long=Math.hypot(f.x,f.z)
    if(!a || long<.2 || Math.hypot(a.x-p.x,a.z-p.z)>MEET)return null
    const x=f.x/long,z=f.z/long
    const ahead=[1.3,-1.3].map(side=>({x:a.x+x*2.4-z*side,z:a.z+z*2.4+x*side}))
      .sort((b,c)=>Math.hypot(b.x-p.x,b.z-p.z)-Math.hypot(c.x-p.x,c.z-p.z))
      .map(q=>navigation.near(q)).find(q=>{const d=q?Math.hypot(q.x-a.x,q.z-a.z):0;return !!q && d>1.4 && d<3.2 && level(q)})
    if(ahead)return ahead
    // A fountain, hedge or wall is in the way: any open spot round them, in the picture if there is one.
    let best:{x:number,z:number}|null=null,least=Infinity
    for(const d of [2,2.6,3.4,4.5,6])for(let k=0;k<32;k++){
      const q={x:a.x+Math.cos(k*Math.PI/16)*d,z:a.z+Math.sin(k*Math.PI/16)*d},off=picture(q.x,q.z)
      const score=(off<.72?0:10)+Math.hypot(q.x-p.x,q.z-p.z)*.1+(off<.72?off:0)
      if(score<least && level(q) && clear(q.x,q.z)>.5){best=q;least=score}
    }
    return best
  }
  let near=true,disposed=false,shown=false,left=0,away=false
  const ticket=await session.prepare(box,[async(b,scope)=>{
    scope.defer(()=>{actor.dispose();own.dispose()})
    const m=await prepareMotion(motion(ID),scene(ID,seeds),registry,scope)
    const [reason]=m.fallbacks.values()
    if(reason)throw Error(reason)
    b.performer=m.bind(actor,{reduced})
    const sit=(await scope.use(registry,libraryKey(LIBRARY as {id:string,version:1}))).clip('rest.sit')
    if(!sit)throw Error('The library has no usable rest.sit')
    b.sit=sit
  }])
  ticket.activate()
  const bone=(name:string)=>actor.mesh.skeleton.bones.find(b=>b.name===name)!
  const contact=createContact(actor,{ground,enabled:()=>near}),sitting=createSitting(actor,box.sit!)
  const visitor=createVisitor({actor,performer:box.performer!,contact,sitting,navigation,ground,clear,places:crowd.places,seats:gardenPlaces,
    build:{leg:(bone('shinL').position.length()+bone('footL').position.length())*bone('root').scale.y,stature:look.height},
    stops,start:entries[0]!,speed:member.speed,...member.host?{meet}:{},...company?{turn:company.turn}:{},seen:onScreen,random:seeded(seeds.idle),walk:'visitor.walk',greet:'visitor.greet'})
  const guest={x:0,z:0,yaw:0,speed:0,role:'walk' as 'walk'|'sit',gone:false}
  // Solid for the player only, and low, so that the camera looks over it.
  const block:Block={x:0,z:0,w:.2,d:.2,c:1,s:0,top:0}
  const frustum=new Frustum(),matrix=new Matrix4(),sphere=new Sphere(new Vector3(),1.2)
  /** Well inside the picture, not just at its edge. */
  const spot=new Vector3()
  function onScreen() {
    const p=actor.root.position
    return inView(p) && picture(p.x,p.z)<.8
  }
  /** How far a spot is from the middle of the picture: 1 is its edge. Right by the camera does not count. */
  function picture(x:number,z:number) {
    if(Math.hypot(x-camera.position.x,z-camera.position.z)<3)return Infinity
    spot.set(x,1.2,z).project(camera)
    return spot.z<1?Math.abs(spot.x):Infinity
  }
  function inView(at:{x:number,z:number}) {
    sphere.center.set(at.x,1,at.z)
    return camera.position.distanceTo(sphere.center)<90 && frustum.intersectsSphere(sphere)
  }
  // Seconds out of touch, and how often they may still start again nearer.
  let lost=0,moves=MOVES,been=false
  // The player's smoothed speed, to meet them where they are going.
  const pace={x:0,z:0},was={x:NaN,z:0},LEAD=1.5
  // A jump to another place counts as standing.
  function follow(player:{x:number,z:number},dt:number) {
    const x=(player.x-was.x)/dt,z=(player.z-was.z)/dt,k=1-Math.exp(-dt*4),still=!(Math.hypot(x,z)<12)
    pace.x+=((still?0:x)-pace.x)*k;pace.z+=((still?0:z)-pace.z)*k
    was.x=player.x;was.z=player.z
  }
  const inPlaza=(p:{x:number,z:number})=>p.x>bounds.x0 && p.x<bounds.x1 && p.z>bounds.z0 && p.z<bounds.z1
  // Entry spots still to be tried, best first. Looking along a way costs time, so a few are tried in each frame.
  let scan:{list:{at:{x:number,z:number},score:number}[],i:number}|null=null
  /**
   * A free spot out of sight. For a player in the plaza it is close by, next
   * to the edge of their view. undefined means still looking, null means none.
   * again asks for one that is clearly better than where they are now.
   */
  function comeIn(player:{x:number,y?:number,z:number},again=false):{x:number,z:number}|null|undefined {
    const free=(e:{x:number,z:number})=>!inView(e) && [...crowd.people,...crowd.guests].every(o=>o===guest || o.gone || Math.hypot(o.x-e.x,o.z-e.z)>1.2)
    if(!member.host)return [home,...stops,...entries].find(e=>Math.hypot(player.x-e.x,player.z-e.z)>6 && free(e))??null
    if(!inPlaza(player) || (player.y??0)>1.5)return entries.find(e=>Math.hypot(player.x-e.x,player.z-e.z)>2 && free(e))??null
    if(!scan){
      const f=camera.getWorldDirection(new Vector3()),list:{at:{x:number,z:number},score:number}[]=[]
      const score=(x:number,z:number,d:number)=>d*.05-(x*f.x+z*f.z)/d,p=actor.root.position
      const most=again?score(p.x-player.x,p.z-player.z,Math.hypot(p.x-player.x,p.z-player.z))-.25:Infinity
      for(const at of paving){
        const x=at.x-player.x,z=at.z-player.z,d=Math.hypot(x,z)
        if(d>=NEAR && d<=FAR && score(x,z,d)<most && !inView(at))list.push({at,score:score(x,z,d)})
      }
      scan={list:list.sort((a,b)=>a.score-b.score),i:0}
    }
    // Best where nothing stands between them and the player, or the way the player is going.
    const moving=Math.hypot(pace.x,pace.z)>.8,reach=9/Math.max(1,Math.hypot(pace.x,pace.z))
    const to=moving?{x:player.x+pace.x*reach,z:player.z+pace.z*reach}:player,{list}=scan
    for(let n=0;n<3;scan.i++){
      const at=list[scan.i]?.at
      if(!at){
        scan=null
        return !again && list.find(n=>free(n.at))?.at || null
      }
      if(!free(at))continue
      n++
      if(navigation.walkable(at,to)){scan=null;return at}
    }
    return undefined
  }
  function solid(player:{x:number,y?:number,z:number}|null) {
    const list=obstacles(),i=list?.indexOf(block)??-1
    const p=actor.root.position,on=shown && !!player && Math.abs((player.y??0)-p.y)<1.5 && Math.hypot(player.x-p.x,player.z-p.z)<REACH
    if(on && list && i<0)list.push(block)
    else if(!on && i>=0)list!.splice(i,1)
  }
  /**
   * CORE_30: they use the crowd's shaders, and start.ts hides the crowd while WebGL 2 prepares those.
   * Drawn sooner, their shader has no buffers assigned yet and the driver drops the draw with an error.
   * Only the picture waits. They already stand, walk and greet.
   */
  let prepared=false
  function draw() {actor.root.visible=shown && prepared && crowd.root.visible}
  function show(on:boolean) {
    if(on===shown)return
    shown=on;draw()
    const i=crowd.guests.indexOf(guest)
    if(on && i<0)crowd.guests.push(guest)
    else if(!on && i>=0)crowd.guests.splice(i,1)
  }
  actor.root.visible=false
  world.add(actor.root)
  // CORE_31: do not wait here. He starts his day at once and draw() holds back the picture.
  const warm=(error?:unknown)=>{prepared=true;if(error)console.warn('Preparación del visitante',error)}
  try{actor.root.visible=true;const work=compile([actor.mesh]);actor.root.visible=false;work.then(()=>warm(),warm)}
  catch(error){actor.root.visible=false;warm(error)}
  return {
    visitor,actor,block,
    /** Call after the crowd has moved. */
    update(dt:number,player:{x:number,y?:number,z:number}|null) {
      if(disposed || away)return
      const p=actor.root.position
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(matrix)
      const seen=inView(p)
      near=seen && camera.position.distanceTo(sphere.center)<35
      if(!shown){
        // Come into the plaza out of sight, and never on top of anyone.
        // The first time he is simply there, like the crowd that appears around him. Later he comes in out of sight.
        const there=player && !been && Math.hypot(player.x-spawn.x,player.z-spawn.z)<25 && Math.hypot(player.x-home.x,player.z-home.z)>(member.host?4:12)
        const at=there?home:player && comeIn(player)
        if(!at)return
        been=true
        visitor.reset(at)
        show(true)
      }
      actor.mesh.visible=seen
      draw()
      if(!player){solid(null);return}
      follow(player,dt)
      host=Math.abs((player.y??0)-p.y)<1.5?player:null
      const s0=visitor.state
      // Nobody has met them yet and the player has gone elsewhere: start again nearer.
      lost=member.host && host && moves>0 && !seen && !s0.met && !s0.leaving && Math.hypot(host.x-p.x,host.z-p.z)>LOST?lost+dt:0
      if(lost>1.5){
        const at=inPlaza(host!)?comeIn(host!,true):null
        if(at){moves--;visitor.reset(at)}
        if(at!==undefined)lost=0
      }else scan=null
      visitor.update(dt,host,crowd.guests.length>1?[...crowd.people,...crowd.guests.filter(o=>o!==guest)]:crowd.people)
      const s=visitor.state
      guest.x=block.x=p.x;guest.z=block.z=p.z;guest.yaw=s.yaw;guest.speed=s.speed;guest.role=s.seated?'sit':'walk';block.top=p.y+.6
      if(s.leaving){
        // They walk on along the edge of the plaza until nobody is looking.
        left+=dt
        if(left>1.5 && !seen){show(false);visitor.release();away=true}
      }
      solid(player)
    },
    leave(){if(shown)visitor.leave();else away=true},
    /** Start again out of sight, as the crowd does after an evacuation. */
    restore(){if(disposed)return;show(false);solid(null);visitor.reset();left=0;away=false;moves=MOVES},
    get shown(){return shown},
    async dispose() {
      if(disposed)return
      disposed=true
      show(false);solid(null)
      visitor.release()
      await session.dispose()
    },
  }
}
