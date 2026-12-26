import test from 'node:test'
import assert from 'node:assert/strict'
import {DirectionalLight,Matrix4,PerspectiveCamera,Vector3,WebGPUCoordinateSystem} from 'three/webgpu'
import {createServer} from 'vite'

// CORE_56: while the bicycle changes its speed, the view widens but the grid of the shadow maps stays where it is.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {PlazaShadows}=await server.ssrLoadModule('/src/lighting.ts'),{RIDE}=await server.ssrLoadModule('/src/follow.ts')
await server.close()

function city(first=RIDE.fov){
  const light=new DirectionalLight();light.position.set(86,55,56);light.shadow.mapSize.set(1536,1536);light.shadow.camera.far=530
  const camera=new PerspectiveCamera(first,2.2,.18,700);camera.coordinateSystem=WebGPUCoordinateSystem
  const sun=new PlazaShadows(light,{cascades:3,maxFar:185,lightMargin:170});sun.fade=true
  sun.setup({camera,renderer:{coordinateSystem:WebGPUCoordinateSystem}})
  light.parent={add(){}}
  const toSun=new Matrix4().lookAt(light.position,light.target.position,new Vector3(0,1,0)).invert(),ground=new Vector3(12.3,0,-45.6).applyMatrix4(toSun)
  let z=0
  /** One frame with this view. Returns the size of each layer and where one place on the ground lies between two points of its map. */
  return fov=>{
    camera.fov=fov;camera.position.set(0,2,z-=.12);camera.updateMatrixWorld()
    sun.updateFrustums();sun.updateBefore()
    return sun.lights.map(l=>{
      const c=l.shadow.camera,point=(c.right-c.left)/1536,p=l.position.clone().applyMatrix4(toSun),at=(ground.x-p.x)/point
      return {half:c.right,part:at-Math.floor(at)}
    })
  }
}
const top=RIDE.fov+RIDE.fovGain,swing=f=>RIDE.fov+RIDE.fovGain*(.5-.5*Math.cos(f/40))
const changes=list=>[0,1,2].map(i=>list.filter((a,f)=>f&&a[i].half!==list[f-1][i].half).length)

test('speeding up and slowing down changes the size once, and the ground keeps its place in the grid',()=>{
  const frame=city();frame(RIDE.fov)
  const seen=Array.from({length:1000},(_,f)=>frame(swing(f)))
  for(const n of changes(seen))assert.ok(n<=1,`${changes(seen)} changes`)
  for(const layer of [0,1,2]){
    const parts=seen.slice(5).map(a=>a[layer].part)
    for(const p of parts){const d=Math.abs(p-parts[0]);assert.ok(Math.min(d,1-d)<1e-3,`layer ${layer}: ${p} and ${parts[0]}`)}
  }
})

test('a layer always holds the view, on foot it is as fine as before, also after a ride',()=>{
  const frame=city(),exact=frame(RIDE.fov).map(l=>l.half)
  const widest=city(top)(top).map(l=>l.half)
  frame(RIDE.fov+1)
  const riding=frame(top).map(l=>l.half)
  riding.forEach((h,i)=>{assert.ok(h>=widest[i]);assert.ok(h<=exact[i]*1.25)})
  let last
  for(let f=0;f<200;f++)last=frame(RIDE.fov)
  last.forEach((l,i)=>assert.ok(Math.abs(l.half-exact[i])<1e-9))
})

test('aiming still sharpens the shadows with the zoom',()=>{
  const frame=city(),aimed=city(25)(25).map(l=>l.half);frame(RIDE.fov)
  let last;for(let fov=RIDE.fov;fov>=25;fov-=2)last=frame(fov)
  last.forEach((l,i)=>assert.ok(l.half<aimed[i]*1.4))
  for(let f=0;f<200;f++)last=frame(25)
  last.forEach((l,i)=>assert.ok(l.half<aimed[i]*1.1+1e-9))
})
