// ANIM_09 evidence harness: the protagonist on a bicycle in eight states,
// posed by the same rider code the game will run. Not shipped: Vite serves
// it from the repository for tasks/evidence/ANIM_09/shots.mjs.
import { AmbientLight, Color, DirectionalLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer } from 'three/webgpu'
import { protagonist } from '../../../src/protagonist'
import { createRider, mountPose } from '../../../src/riding'
import { bicycleModel } from '../../../src/vehicles/bicycleModel'
import type { VehicleState } from '../../../src/vehicles/types'

const scene=new Scene()
scene.background=new Color(0xc9d3da)
scene.add(new AmbientLight(0xffffff,1.1))
const sun=new DirectionalLight(0xfff2dd,2.6)
sun.position.set(-4,9,6)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-14,right:14,top:6,bottom:-6})
scene.add(sun)
const floor=new Mesh(new PlaneGeometry(40,12),new MeshStandardMaterial({color:0xb7ad9c,roughness:.95}))
floor.rotation.x=-Math.PI/2
floor.receiveShadow=true
scene.add(floor)

const base:VehicleState={x:0,y:0,z:0,yaw:0,speed:0,steer:0,lean:0,pitch:0,wheel:0,crank:.6,cadence:0,
  standing:false,footDown:true,surface:'paving',bump:0,stopped:null,impact:0}
type Shot={label:string,state:Partial<VehicleState>,mount?:number}
// Riding states come from settling the rider for 1.5 s on a fixed state.
const shots:Shot[]=[
  {label:'mount 0.30',state:{},mount:.3},
  {label:'mount 0.60 (leg over)',state:{},mount:.6},
  {label:'mount 0.85 (sitting)',state:{},mount:.85},
  {label:'stopped, foot down',state:{}},
  {label:'cruise, right pedal down',state:{speed:4.8,cadence:59,footDown:false,crank:0}},
  {label:'cruise, cranks level',state:{speed:4.8,cadence:59,footDown:false,crank:Math.PI/2}},
  {label:'sprint, standing',state:{speed:7,cadence:86,footDown:false,crank:2.2,standing:true}},
  {label:'turning right, 25° lean',state:{speed:4.5,cadence:55,footDown:false,crank:1.2,steer:.12,lean:.44}},
]
const styles=[{frame:'diamond',paint:0x5b1f1c,basket:null},{frame:'step',paint:0x234a36,basket:'wicker'},
  {frame:'diamond',paint:0x1f2c4a,basket:'wire'},{frame:'step',paint:0xd8cfb5,basket:null}] as const
const params=new URLSearchParams(location.search)
const index=+(params.get('shot')??0),shot=shots[index]!
const state={...base,...shot.state}
const bike=bicycleModel(styles[index%styles.length]! as never)
const actor=protagonist()
let pose
if(shot.mount!==undefined)pose=mountPose(shot.mount,-1,state)
else{
  const rider=createRider()
  rider.mount(-1)
  for(let k=0;k<60*1.6;k++)pose=rider.update(1/60,{state,reduced:false})
}
bike.pose({lean:pose!.roll,steer:state.steer,crank:state.crank,wheel:index})
actor.ride(0,pose!,false)
scene.add(bike.root,actor.root)
document.title=shot.label

const camera=new PerspectiveCamera(38,innerWidth/innerHeight,.1,100)
// left: the rider's left side; front: three-quarter from ahead and right;
// back: from behind, which shows the lean.
const views:Record<string,[number,number,number]>={left:[-3.4,1.15,0],front:[2.3,1.55,-2.7],back:[0,1.3,3.6]}
camera.position.set(...views[params.get('view')??'left']!)
camera.lookAt(0,.78,0)
const canvas=document.createElement('canvas')
document.body.append(canvas)
const renderer=new WebGPURenderer({canvas,forceWebGL:!navigator.gpu,antialias:true})
renderer.shadowMap.enabled=true
renderer.setSize(innerWidth,innerHeight)
await renderer.init()
canvas.dataset.backend=(renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend?'webgpu':'webgl'
await renderer.renderAsync(scene,camera)
canvas.dataset.ready='1'
