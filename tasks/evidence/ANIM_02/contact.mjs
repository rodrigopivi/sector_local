import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts')
await server.close()
const actor=protagonist(),feet=[]
actor.root.traverse(o=>{
  if(o.isSkinnedMesh)feet.push(o.skeleton.bones[2].children.find(b=>b.isBone))
})
for(const fps of [30,60])for(const speed of [.8,1.9,3.6,6.4,'ramp']){
  actor.reset()
  let distance=0,planted=0,max=0,total=0
  const last=[]
  for(let i=0;i<fps*5;i++){
    const v=speed==='ramp'?1.9+4.5*(1-Math.cos(2*Math.PI*i/fps))/2:speed
    distance+=v/fps
    actor.root.position.z=-distance
    actor.pose(1/fps,v,false,false)
    actor.root.updateMatrixWorld(true)
    for(const [k,foot] of feet.entries()){
      const sole=foot.localToWorld(new Vector3(0,-.099,0))
      const previous=last[k]
      if(i>=fps && previous && Math.abs(sole.y)<.002 && Math.abs(previous.y)<.002){
        const drift=sole.distanceTo(previous)*1000
        total+=drift
        max=Math.max(max,drift)
        planted++
      }
      last[k]=sole
    }
  }
  console.log({fps,speed,planted,meanMm:+(total/planted).toFixed(3),maxMm:+max.toFixed(3)})
}
