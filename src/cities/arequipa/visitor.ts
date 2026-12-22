import {Frustum,Matrix4,Sphere,Vector3,type Object3D,type PerspectiveCamera} from 'three/webgpu'
import {clearance,type pedestrians} from '../../pedestrians'
import {cathedral,collisionLayout,groundSampler,type Block} from '../../traversal'
import {portalDimensions} from '../../portalStairs'
import {castLook,seeded} from '../../residentLooks'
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

// GEN_51 • Casts one resident for the plaza with the motion QA_31 adopted.
// Loaded once the player walks. Anything missing leaves the city as it was.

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
const ID='plaza.visitor',LIBRARY={id:'resident.motion',version:1}
const motion=JSON.stringify({
  motionVersion:1,packId:ID,contentVersion:1,rig:{id:'resident.mh14',rigMapVersion:1},library:LIBRARY,
  // The bow and turn clips stay on hold (QA_31).
  styles:{warm:{walk:{clips:{'move.walk':1},gain:[.95,1]},greet:{clips:{'greet.wave':1},tempo:[1.05,1.15],gain:[.95,1]}}},
  requests:[{id:'visitor.walk',actor:ID,action:'walk',style:'warm'},{id:'visitor.greet',actor:ID,action:'greet',style:'warm'}],
})
const seeds={body:51,face:51,idle:510}
const scene:ResolvedScene={cityId:'arequipa',packId:ID,contentVersion:1,generatorVersion:1,seed:51,scenario:null,anchors:[],
  records:[{id:ID,kind:'resident',family:'adult',identity:{} as never,anchor:null,transform:null,params:{},sources:{},seeds}]}
const fountain={x:0,z:0}
/** Metres within which the resident joins the player's obstacles. */
const REACH=5
/** Metres from which they walk up to a player once. */
const MEET=40
/** Corners and crossings of the garden paths, and what one sees from them. */
export const stops=[
  {x:14.2,z:13.9,look:fountain},{x:-14.2,z:14.1,look:fountain},{x:-13.9,z:-13.4,look:fountain},{x:13.8,z:-6.5,look:fountain},
  {x:.5,z:-14.2,look:fountain},{x:37.6,z:.4,look:{x:60,z:0}},{x:-37.4,z:-1.2,look:{x:-60,z:0}},
  {x:20.6,z:36.4,look:fountain},{x:-20.2,z:-36.6,look:cathedral.world(0,0)},{x:0,z:-36.5,look:cathedral.world(0,0)},
]
export const bounds={x0:-42.4,x1:42.4,z0:-41,z1:41}
/** Where they may come in. The first that nobody can see is used. */
export const entries=[{x:17.2,z:37},{x:-17.2,z:37},{x:38.4,z:4},{x:-38.4,z:-4},{x:17.2,z:-36.6}]

/** The plaza as this resident sees it. Shared with the tests. */
export function plaza() {
  const ground=groundSampler(),{blocks:all}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
  const blocks=all.filter(b=>{const r=Math.hypot(b.w,b.d)+2;return b.x+r>bounds.x0 && b.x-r<bounds.x1 && b.z+r>bounds.z0 && b.z-r<bounds.z1})
  const holds=(b:Block,x:number,z:number)=>{const dx=x-b.x,dz=z-b.z;return Math.abs(b.c*dx-b.s*dz)<=b.w && Math.abs(b.s*dx+b.c*dz)<=b.d}
  const without=new Map(gardenPlaces.map(s=>[s.id,blocks.filter(b=>!holds(b,s.x,s.z))]))
  const clear=(x:number,z:number,seat?:string)=>clearance(x,z,seat===undefined?blocks:without.get(seat)??blocks)
  return {ground,clear,navigation:createNavigation({ground,clear,bounds})}
}

export interface Hosts {
  readonly scene:Object3D,readonly camera:PerspectiveCamera,readonly crowd:ReturnType<typeof pedestrians>,readonly data:Data
  readonly reduced:()=>boolean,readonly compile:(objects:Object3D[])=>Promise<void>
  /** The player's live obstacles, or undefined before the first walk. */
  readonly obstacles:()=>Block[]|undefined
}
export async function mountVisitor({scene:world,camera,crowd,data,reduced,compile,obstacles}:Hosts) {
  const lent=sharedFrom(crowd,data)
  if(!lent)throw Error('The crowd is not ready')
  const session=new SceneSession<{performer?:Performer,sit?:Clip}>(),box:{performer?:Performer,sit?:Clip}={}
  const own=ownShared(lent)
  const look=castLook({portrait:'12',build:{weight:.48,muscle:.5}},
    {outfit:'male_casualsuit02',shoes:'shoes02',hat:null,hair:'short02',style:'plain',top:0x4f6f5c,bottom:0x3a3f4a},seeded(seeds.body))
  const actor=createResident({id:ID,look,transform:{x:0,y:0,z:0,yaw:0},gaze:null,gesture:'wave',idleLook:true,seeds} as Parameters<typeof createResident>[0],own.shared,{reduced})
  const {ground,clear,navigation}=plaza()
  /** Ahead of the player, a little to one side, so that they do not hide him from the camera. */
  let host:{x:number,z:number}|null=null
  function meet() {
    const p=actor.root.position,a=host,f=camera.getWorldDirection(new Vector3()),long=Math.hypot(f.x,f.z)
    if(!a || long<.2 || Math.hypot(a.x-p.x,a.z-p.z)>MEET)return null
    const x=f.x/long,z=f.z/long
    return [1.3,-1.3].map(side=>({x:a.x+x*2.4-z*side,z:a.z+z*2.4+x*side}))
      .sort((b,c)=>Math.hypot(b.x-p.x,b.z-p.z)-Math.hypot(c.x-p.x,c.z-p.z))
      .map(q=>navigation.near(q)).find(q=>{const d=q?Math.hypot(q.x-a.x,q.z-a.z):0;return d>1.4 && d<3.2})??null
  }
  let near=true,disposed=false,shown=false,left=0,away=false
  const ticket=await session.prepare(box,[async(b,scope)=>{
    scope.defer(()=>{actor.dispose();own.dispose()})
    const m=await prepareMotion(motion,scene,registry,scope)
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
    stops,start:entries[0]!,meet,random:seeded(seeds.idle),walk:'visitor.walk',greet:'visitor.greet'})
  const guest={x:0,z:0,yaw:0,speed:0,role:'walk' as 'walk'|'sit',gone:false}
  // Solid for the player only, and low, so that the camera looks over it.
  const block:Block={x:0,z:0,w:.2,d:.2,c:1,s:0,top:0}
  const frustum=new Frustum(),matrix=new Matrix4(),sphere=new Sphere(new Vector3(),1.2)
  function inView(at:{x:number,z:number}) {
    sphere.center.set(at.x,1,at.z)
    return camera.position.distanceTo(sphere.center)<90 && frustum.intersectsSphere(sphere)
  }
  function solid(player:{x:number,y?:number,z:number}|null) {
    const list=obstacles(),i=list?.indexOf(block)??-1
    const p=actor.root.position,on=shown && !!player && Math.abs((player.y??0)-p.y)<1.5 && Math.hypot(player.x-p.x,player.z-p.z)<REACH
    if(on && list && i<0)list.push(block)
    else if(!on && i>=0)list!.splice(i,1)
  }
  function show(on:boolean) {
    if(on===shown)return
    shown=on;actor.root.visible=on
    const i=crowd.guests.indexOf(guest)
    if(on && i<0)crowd.guests.push(guest)
    else if(!on && i>=0)crowd.guests.splice(i,1)
  }
  actor.root.visible=false
  world.add(actor.root)
  try{actor.root.visible=true;const work=compile([actor.mesh]);actor.root.visible=false;await work}
  catch(error){console.warn('Preparación del visitante',error)}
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
        const at=player && [...entries].sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z)).find(e=>!inView(e) && crowd.people.every(o=>o.gone || Math.hypot(o.x-e.x,o.z-e.z)>1.2) && Math.hypot(player.x-e.x,player.z-e.z)>2)
        if(!at)return
        visitor.reset(at)
        show(true)
      }
      actor.mesh.visible=seen
      if(!player){solid(null);return}
      host=Math.abs((player.y??0)-p.y)<1.5?player:null
      visitor.update(dt,host,crowd.people)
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
    restore(){if(disposed)return;show(false);solid(null);visitor.reset();left=0;away=false},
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
