// Contact sheet of generated residents (ART_14 evidence). Dev server only:
//   /tools/residents/lineup.html?from=0&count=10&view=body|face&renderer=webgl
import {
  AmbientLight, Color, DirectionalLight, DoubleSide, HemisphereLight, Matrix4, MeshStandardMaterial, PerspectiveCamera, Scene,
  Skeleton, SkinnedMesh, SRGBColorSpace, TextureLoader,
} from 'three/webgpu'
import { createRenderer } from '../../src/renderer'
import { looks } from '../../src/residentLooks'
import { residentMesh } from '../../src/pedestrians'
import * as M from '../../src/residents/model'

const q=new URLSearchParams(location.search)
const from=+(q.get('from')??0),count=+(q.get('count')??10),view=q.get('view')??'body'
if(q.get('renderer')==='webgl')Object.defineProperty(navigator,'gpu',{value:undefined})
const canvas=document.querySelector('canvas')!
const renderer=await createRenderer(canvas,true)
const scene=new Scene();scene.background=new Color(0xcfcac2)
scene.add(new HemisphereLight(0xe8eefc,0x8a7a66,1.4))
const sun=new DirectionalLight(0xfff1dd,2.4);sun.position.set(-2,4,-5);scene.add(sun)
scene.add(new AmbientLight(0xffffff,.25))
const tex=(url:string)=>{const t=new TextureLoader().load(url);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t}
const materials=[
  new MeshStandardMaterial({roughness:.77,map:tex(M.FACES_URL)}),
  new MeshStandardMaterial({roughness:.86,vertexColors:true,side:DoubleSide,alphaTest:.3,map:tex(M.CLOTHES_URL)}),
]
const data=M.parse(await (await fetch(M.DATA_URL)).arrayBuffer())
const all=looks(from+count,+(q.get('seed')??10)).slice(from)
const gap=view==='face'?.32:.75
all.forEach((look,i)=>{
  const {rig,geometry}=residentMesh(data,look)
  const mesh=new SkinnedMesh(geometry,materials)
  mesh.add(rig.root);mesh.bind(new Skeleton(rig.bones),new Matrix4())
  const k=look.height/1.75
  rig.root.position.set((i-(all.length-1)/2)*gap,0,0)
  rig.root.scale.setScalar(k)
  // Relaxed standing pose: arms down beside the body.
  for(const l of rig.limbs){l.arm.rotation.set(.05,0,l.s*(.1+.1*Math.max(0,look.shape.weight-.4)));l.elbow.rotation.set(.12,0,0)}
  rig.root.updateMatrixWorld(true)
  mesh.frustumCulled=false
  scene.add(mesh)
})
const width=all.length*gap
const camera=new PerspectiveCamera(view==='face'?20:28,innerWidth/innerHeight,.05,100)
if(view==='face'){camera.position.set(0,1.55,-Math.max(1.6,width*1.25));camera.lookAt(0,1.53,0)}
else{camera.position.set(0,1.0,-Math.max(4,width*1.15));camera.lookAt(0,.88,0)}
function frame(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.render(scene,camera)
}
await new Promise(r=>setTimeout(r,800))
frame()
canvas.dataset.ready='1'
