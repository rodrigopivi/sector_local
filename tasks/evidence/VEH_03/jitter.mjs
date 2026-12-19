// VEH_03: pelvis motion while holding W, then W + Shift, on cobbles.
// Run from the repository root of a checkout: node tasks/evidence/VEH_03/jitter.mjs $PWD
import {createServer} from 'vite'
const root=process.argv[2]
const s=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent',cacheDir:root+'/qa-output/VEH_03/jit-ssr'})
const {protagonist}=await s.ssrLoadModule('/src/protagonist.ts')
const riding=await s.ssrLoadModule('/src/riding.ts')
const {createBicycle}=await s.ssrLoadModule('/src/vehicles/bicycle.ts')
await s.close()
const bike=createBicycle({ground:()=>0,blocks:[],start:{x:0,z:0,yaw:0},walkways:false,surface:()=>'cobbles'})
const rider=riding.createRider(),actor=protagonist()
rider.mount(1)
let prev=null,steps=[],ys=[],flips=0,last=false
for(let i=0;i<60*14;i++){
  const c=i<120?{drive:1,brake:0,steer:0}:{drive:1,brake:0,steer:0,sprint:true}
  bike.step(1/60,c)
  const st=bike.state
  actor.root.position.set(st.x,st.y,st.z);actor.root.rotation.y=st.yaw
  const pose=rider.update(1/60,{state:st,reduced:false})
  if(pose)actor.ride(1/60,pose,false)
  actor.root.updateMatrixWorld(true)
  const h=actor.joints.hips.getWorldPosition(new (actor.joints.hips.position.constructor)()).sub(actor.root.position)
  if(i>150){if(prev)steps.push(Math.hypot(h.x-prev.x,h.y-prev.y,h.z-prev.z));ys.push(h.y)}
  prev=h.clone()
  if(bike.state.standing!==last){flips++;last=bike.state.standing}
}
steps.sort((a,b)=>a-b)
console.log(root.split('/').at(-2),'stand flips',flips,'top',bike.state.speed.toFixed(1),'hips step p50',(steps[steps.length>>1]*1000).toFixed(1),'mm max',(steps.at(-1)*1000).toFixed(1),'mm  y range',((Math.max(...ys)-Math.min(...ys))*100).toFixed(1),'cm')
