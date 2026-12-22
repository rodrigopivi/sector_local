import {Scene,PerspectiveCamera,DirectionalLight,HemisphereLight,Color} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createRenderer,drawFrame} from '../../../src/renderer.ts'
import {visits,samples} from './plan.mjs'

const now=()=>performance.now()
const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(now())))
const scene=new Scene(),camera=new PerspectiveCamera()
const renderer=await createRenderer(document.body.appendChild(document.createElement('canvas')))
renderer.info.autoReset=false
const canvas=renderer.domElement
const backend=renderer.backend.isWebGPUBackend?'gpu':'gl'
const sun=new DirectionalLight(),sky=new HemisphereLight()
scene.add(sun,sky)
function configure(row){
  const [w,h]=row.viewport
  canvas.style.width=w+'px'
  canvas.style.height=h+'px'
  renderer.setDrawingBufferSize(w,h,row.scale)
  camera.aspect=w/h
  camera.fov=row.camera.fov
  camera.position.fromArray(row.camera.position)
  camera.lookAt(...row.camera.target)
  camera.updateProjectionMatrix()
  const night=row.lighting==='night'
  sun.position.set(...(night?[1,2,-2]:[-4,3,-2]))
  sun.color.set(night?0xffce93:0xffdfb8)
  sun.intensity=night?1.25:3.4
  sky.color.set(night?0xa1b7de:0xe6f3ff)
  sky.groundColor.set(night?0x968c89:0xffe9d7)
  sky.intensity=night?.71:.89
  scene.background=new Color(night?0x18263d:0xcadcf1)
  scene.traverse(o=>{
    if(o.isMesh)o.material.roughness=row.weather==='wet'?.22:.8
  })
}
function draw(){
  renderer.info.reset()
  drawFrame(renderer,camera,()=>renderer.render(scene,camera))
}
function counts(){
  const {geometries,textures}=renderer.info.memory
  return {geometries,textures}
}
let root,bytes,loader
async function mount(){
  root=(await loader.parseAsync(bytes,'')).scene
  scene.add(root)
  root.traverse(o=>{
    if(o.isMesh)o.material.color.set(o.name==='handle'?0xe3ac54:0x814427)
  })
}
window.activate=async(row,packed)=>{
  configure(row)
  draw()
  await tick()
  const baseline=counts(),start=now()
  loader=new GLTFLoader()
  let decoderMs=0
  if(packed){
    const {MeshoptDecoder}=await import(/* @vite-ignore */ location.origin+'/decoder.js')
    await MeshoptDecoder.ready
    loader.setMeshoptDecoder(MeshoptDecoder)
    decoderMs=now()-start
  }
  bytes=await (await fetch('/asset.glb')).arrayBuffer()
  const parse=now()
  await mount()
  const parseMs=now()-parse
  configure(row)
  draw()
  const firstSubmitMs=now()-start
  await tick()
  const buffers=new Set()
  root.traverse(o=>{
    if(o.isMesh)for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])
      buffers.add((a.data??a).array)
  })
  const geometryBytes=[...buffers].reduce((sum,b)=>sum+b.byteLength,0)
  return {backend,baseline,decoderMs,parseMs,firstSubmitMs,nextFrameMs:now()-start,
    geometryBytes,cpuBytes:geometryBytes+bytes.byteLength,device:navigator.userAgent,
    adapter:backend==='gpu'?renderer.backend.device.adapterInfo?.architecture||'unknown':renderer.backend.gl.getParameter(renderer.backend.gl.RENDERER)}
}
window.measure=async row=>{
  configure(row)
  draw()
  await tick()
  const gaps=[]
  let drawCalls,triangles
  let last=await tick()
  for(let i=0;i<samples;i++){
    draw()
    drawCalls=renderer.info.render.drawCalls
    triangles=renderer.info.render.triangles
    const t=await tick()
    gaps.push(t-last)
    last=t
  }
  if(!drawCalls||!triangles)throw Error("Empty fixture")
  return {gaps,drawCalls,triangles,...counts(),matrix:camera.matrixWorld.toArray(),
    projection:camera.projectionMatrix.toArray(),buffer:[canvas.width,canvas.height]}
}
window.cleanup=async()=>{
  const results=[]
  for(let i=0;i<visits;i++){
    if(i){await mount();draw()}
    scene.remove(root)
    root.traverse(o=>{
      if(o.isMesh){o.geometry.dispose();o.material.dispose()}
    })
    root=null
    draw()
    await tick()
    results.push(counts())
  }
  renderer.dispose()
  return results
}
