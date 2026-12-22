import {Scene,Group,PerspectiveCamera,WebGLRenderer,HemisphereLight,DirectionalLight,
  MeshBasicMaterial,WebGLRenderTarget} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {swap,select,inspect} from './ladder.mjs'
import p from '../../../content/fixtures/dcc05/portal.json' with {type:'json'}

const w=960,h=600,renderer=new WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(w,h)
document.body.append(renderer.domElement)
const scene=new Scene(),root=new Group(),camera=new PerspectiveCamera(55,w/h,.1,400)
const sun=new DirectionalLight(0xffedd5,2.5)
sun.position.set(-6,7,4)
scene.add(root,sun,new HemisphereLight(0xfff7e9,0xa0a2bc,1.4))
const levels={}
for(const name of Object.keys(p.segments)){
  const glb=await new GLTFLoader().loadAsync('/qa-output/DCC_05/'+name+'.glb')
  inspect(glb.scene,name)
  levels[name]=glb.scene
}
const target=new WebGLRenderTarget(w,h)
const white=new MeshBasicMaterial()
function mask(name){
  swap(root,levels[name])
  for(const mesh of root.children[0].children)if(mesh.isMesh)mesh.visible=mesh.name==='stone'
  scene.overrideMaterial=white
  renderer.setRenderTarget(target)
  renderer.setClearColor(0)
  renderer.render(scene,camera)
  const pixels=new Uint8Array(w*h*4)
  renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
  renderer.setRenderTarget(null)
  for(const mesh of root.children[0].children)mesh.visible=true
  scene.overrideMaterial=null
  return pixels
}
// Symmetric distance to the closest matching pixel across a changing boundary.
function compare(a,b){
  let changed=0,maxPx=0
  for(let i=0;i<a.length;i+=4){
    if(a[i]===b[i])continue
    changed++
    const other=a[i]?b:a
    let best=Infinity
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
      if(other[i+4*(dx+dy*w)])best=Math.min(best,Math.hypot(dx,dy))
    }
    if(!Number.isFinite(best))throw Error('Silhouette exceeds search radius')
    maxPx=Math.max(maxPx,best)
  }
  return {changed,maxPx}
}
function draw(name){
  swap(root,levels[name])
  renderer.setClearColor(0x9ab3cb)
  renderer.render(scene,camera)
  if(renderer.info.render.calls!==3)throw Error('Unexpected draws')
}
const span=p.height*h*camera.projectionMatrix.elements[5]/2
window.walk=()=>{
  window.swaps=[]
  const events=[],path=[]
  let last
  for(const direction of [-1,1]){
    for(let i=0;i<=1040;i++){
      const z=direction<0?268-i*.25:8+i*.25
      camera.position.set(0,1.6,z)
      const pixels=span/z,next=select(last,pixels)
      if(last && last!==next){
        const delta=compare(mask(last),mask(next))
        draw(last)
        const before=renderer.domElement.toDataURL()
        draw(next)
        const after=renderer.domElement.toDataURL()
        window.swaps.push([before,after])
        events.push({z,pixels,from:last,to:next,...delta})
      }
      if(next!==last)swap(root,levels[next])
      path.push(next[0])
      last=next
    }
  }
  for(const name in levels)draw(name)
  const times=[]
  for(let i=0;i<50;i++){
    const start=performance.now()
    for(let j=0;j<10000;j++)swap(root,j%2?levels.middle:levels.near)
    times.push((performance.now()-start)/10)
  }
  times.sort((a,b)=>a-b)
  return {events,frames:path.length,medianUs:times[25],p95Us:times[47],calls:renderer.info.render.calls}
}
window.pose=(name,x,y,z)=>{
  camera.position.set(x,y,z)
  camera.lookAt(0,4,0)
  draw(name)
}
