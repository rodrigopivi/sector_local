// ANIM_10 evidence harness: the rider through a pedal cycle, posed by the
// game's rider code while the crank turns at the ridden cadence. Not shipped:
// Vite serves it from the repository for tasks/evidence/ANIM_10/shots.mjs,
// which calls window.frame(mode, step, view) and screenshots each frame.
import { AmbientLight, Color, DirectionalLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer } from 'three/webgpu'
import { protagonist } from '../../../src/protagonist'
import { createRider } from '../../../src/riding'
import { bicycleModel } from '../../../src/vehicles/bicycleModel'
import type { VehicleState } from '../../../src/vehicles/types'

const scene=new Scene()
scene.background=new Color(0xc9d3da)
scene.add(new AmbientLight(0xffffff,1.1))
const sun=new DirectionalLight(0xfff2dd,2.6)
sun.position.set(-4,9,6)
scene.add(sun)
const floor=new Mesh(new PlaneGeometry(40,12),new MeshStandardMaterial({color:0xb7ad9c,roughness:.95}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
const bike=bicycleModel({frame:'diamond',paint:0x1f2c4a,basket:null} as never)
const actor=protagonist()
scene.add(bike.root,actor.root)

const base:VehicleState={x:0,y:0,z:0,yaw:0,speed:0,steer:0,lean:0,pitch:0,wheel:0,crank:0,cadence:0,
  standing:false,footDown:false,surface:'paving',bump:0,stopped:null,impact:0}
const modes:Record<string,Partial<VehicleState>>={
  cruise:{speed:4.8,cadence:62},
  sprint:{speed:7.2,cadence:90,standing:true},
  turn:{speed:4.5,cadence:58,steer:.12,lean:.44},
}
const views:Record<string,[number,number,number]>={left:[-3.4,1.15,0],front:[2.3,1.55,-2.7],back:[0,1.3,3.6]}
const camera=new PerspectiveCamera(38,innerWidth/innerHeight,.1,100)
const canvas=document.createElement('canvas')
document.body.append(canvas)
const renderer=new WebGPURenderer({canvas,forceWebGL:!navigator.gpu,antialias:true})
renderer.setSize(innerWidth,innerHeight)
await renderer.init()
canvas.dataset.backend=(renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend?'webgpu':'webgl'

/** Ride `seconds` at 60 Hz with the crank turning at the mode's cadence, then draw. */
async function frame(mode:string,seconds:number,view:string){
  const state={...base,...modes[mode]}
  const rider=createRider()
  rider.mount(-1)
  let pose
  const h=1/60
  for(let t=0;t<.8+seconds;t+=h){
    if(t>=.8)state.crank+=state.cadence/60*Math.PI*2*h
    pose=rider.update(h,{state,reduced:false})
  }
  bike.pose({lean:pose!.roll,steer:state.steer,crank:state.crank,wheel:state.crank*2})
  actor.ride(h,pose!,false)
  camera.position.set(...views[view]!)
  camera.lookAt(0,.78,0)
  await renderer.renderAsync(scene,camera)
  return state.crank
}
Object.assign(window,{frame})
canvas.dataset.ready='1'
