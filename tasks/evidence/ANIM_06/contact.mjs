// ANIM_06 per-foot contact error on the real traversal, no browser.
//   node tasks/evidence/ANIM_06/contact.mjs > out.json
// Walks (stick at 85%, no auto-run) and runs (full stick) up and down the
// central and both lateral Cathedral door steps, runs the ANIM_02 side
// sequence with D held for 40 frames, and walks a flat plaza line. For each
// 60 Hz frame it measures heel, ball and toe of both soles against the
// ground under them.
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
const {createTraversal,cathedral,spawn}=await server.ssrLoadModule('/src/traversal.ts')
const {estimates}=await server.ssrLoadModule('/src/plaza.ts')
// The sampler is read from a fixed copy so base and branch use the same ground.
const {groundSampler}=await server.ssrLoadModule(process.env.SAMPLER||'/src/footPlant.ts')
await server.close()
const ground=groundSampler()
function run({start,end,amount=1,input,sprint,seconds=6}){
  const player=createTraversal(estimates.bays,estimates.floor,start),actor=protagonist(),shoes=[],shins=[]
  actor.root.traverse(m=>{if(m.isSkinnedMesh){shins.push(m.skeleton.bones[2]);shoes.push(m.skeleton.bones[2].children.find(b=>b.isBone))}})
  const hips=actor.root.children.find(b=>b.isBone)
  const yaw=end?Math.atan2(-(end.x-start.x),-(end.z-start.z)):undefined
  let sink=0,hover=0,hoverFrames=0,frames=0,pelvis=0,knee=0,last
  for(let i=0;i<60*seconds;i++){
    const o={...player.feet}
    let u=[0,0]
    if(end){const d=Math.hypot(end.x-o.x,end.z-o.z);if(d>.3)u=[amount*(end.x-o.x)/d,amount*(end.z-o.z)/d]}
    else u=input(i)
    player.step(1/60,u[0],u[1],sprint?sprint(i):false)
    const {x,y,z}=player.feet
    actor.root.position.set(x,y,z)
    actor.pose(1/60,Math.hypot(x-o.x,z-o.z)*60,player.airborne,false,yaw??(u[0]||u[1]?Math.atan2(-u[0],-u[1]):undefined))
    actor.root.updateMatrixWorld(true)
    const h=hips.getWorldPosition(new Vector3()).y
    if(i>=20){
      const gaps=shoes.map(s=>Math.min(...[.07,-.05,-.17].map(a=>{const p=s.localToWorld(new Vector3(0,-.099,a)),g=ground(p);return g===undefined?Infinity:p.y-g})))
      sink=Math.min(sink,...gaps)
      if(!player.airborne){
        const low=Math.min(...gaps)
        hover=Math.max(hover,low)
        if(low>.002)hoverFrames++
        frames++
      }
      pelvis=Math.max(pelvis,Math.abs(h-last))
      for(const s of shins)knee=Math.max(knee,-s.rotation.x)
    }
    last=h
  }
  const mm=v=>+(v*1000).toFixed(1)
  return {sinkMm:mm(sink),worstHoverMm:mm(hover),hoverFramesPct:+(100*hoverFrames/frames).toFixed(1),pelvisStepMm:mm(pelvis),kneeMaxRad:+knee.toFixed(3)}
}
const out={}
for(const [name,lx] of [['central',0],['lateral-left',-38],['lateral-right',38]])for(const [dir,a,b] of [['up',6,-3],['down',-3,6]]){
  out[`${name} ${dir} walk`]=run({start:cathedral.world(lx,a),end:cathedral.world(lx,b),amount:.85,seconds:7})
  out[`${name} ${dir} run`]=run({start:cathedral.world(lx,a+(dir==='up'?3:0)),end:cathedral.world(lx,b+(dir==='down'?3:0)),seconds:5})
}
out['ANIM_02 side, D 40 frames']=run({start:{...spawn},input:i=>i<120?[1,0]:[0,0],sprint:i=>i>=63&&i<120,seconds:2.7})
out['flat plaza walk and run']=run({start:{x:-30,z:38},end:{x:10,z:38},seconds:6})
console.log(JSON.stringify(out,null,1))
