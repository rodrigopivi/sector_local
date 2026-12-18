import { district } from './sanFrancisco/contracts'
import { routePreview, routeWalks } from './sanFrancisco/route'
import { passageDining, sidewalkPaving } from './passageDining'
import { portalDimensions } from './portalStairs'
import { lane, approaches, laneHeight, laneRamp, streetLevel } from './passageLayout'
import { roadBarriers } from './barriers'
import { streets } from './streets'
import { passagePools, pathPools } from './fixtureLight'
import { municipalFlag } from './municipalFlag'
import { slabPaving, slabSpan, weathered } from './stone'
import { skyline } from './skyline'
import { gardens } from './gardens'
import { fountain } from './fountain'
import { portales } from './portales'
import { surface, streetPreview } from './surface'
import { cathedral } from './cathedral'
import {
  Mesh, PlaneGeometry, BoxGeometry, Color, ExtrudeGeometry,
  InstancedMesh, Matrix4, MeshStandardMaterial, Object3D,
  PerspectiveCamera, Scene, Shape, Vector2, type BufferGeometry, type Box3,
} from 'three/webgpu'
import plan from '../tasks/evidence/REF_01/plan.json'

// Disposable bay estimates, never puzzle answers. Dimensions in metres.
export const estimates = {
  ...portalDimensions, towerSpacing: 52, statueYaw: -.52,
}
const ivory = 0x93918b
const cube = new BoxGeometry()
export async function plazaScene(detailed:boolean) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(56,1,.25,42000)
  // Batch each shared shape, including differently colored instances.
  const batches = new Map<BufferGeometry, {matrix:Matrix4,color:Color}[]>()
  const local = new Object3D(), origin = new Object3D()
  function place(shape:BufferGeometry, tint:number, x:number,y:number,z:number,
                 w:number,h:number,d:number, yaw=0,roll=0) {
    local.position.set(x,y,z)
    local.scale.set(w,h,d)
    local.rotation.set(0,yaw,roll,'YXZ')
    local.updateMatrix()
    if (!batches.has(shape)) batches.set(shape,[])
    batches.get(shape)!.push({matrix:local.matrix.clone().premultiply(origin.matrix),color:new Color(tint)})
  }
  const slabs=slabPaving()
  slabs.emissiveNode=pathPools()
  function pavedSurface(g:BufferGeometry){
    const p=g.getAttribute('position'),uv=g.getAttribute('uv')
    const normal=g.getAttribute('normal')
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      if(Math.abs(normal.getY(i))>.7)uv.setXY(i,x/slabSpan,z/slabSpan)
      else uv.setXY(i,(normal.getZ(i)*x-normal.getX(i)*z)/slabSpan,p.getY(i)/slabSpan)
    }
    const mesh=new Mesh(g,slabs)
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  const [sillar,paving,horizon]=await Promise.all([
    surface('sillar/','.png'),streetPreview(),skyline()
  ])
  scene.add(horizon)
  const road=new PlaneGeometry(300,700).rotateX(-Math.PI/2).translate(0,0,-200)
  const uv=road.getAttribute('uv')
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*150,uv.getY(i)*350)
  const street=new Mesh(road,weathered(paving,true))
  street.material.emissiveNode=passagePools()
  street.position.y=streetLevel
  street.receiveShadow=true
  scene.add(street)
  const garden=await gardens(slabs)
  scene.add(streets(sillar),roadBarriers(),routePreview({layout:district,stone:sillar,plantTrees:garden.plantTrees}).group)
  pavedSurface(routeWalks())
  const left=approaches[0].outer,right=approaches[1].outer
  const pavingStrip=new PlaneGeometry(right-left,1,1,3).rotateX(-Math.PI/2)
  const vertices=pavingStrip.getAttribute('position')
  for(const [i,z] of [lane.shops-laneRamp,lane.shops,lane.rear,lane.rear+laneRamp].entries()){
    vertices.setXYZ(i*2,left,laneHeight(z),z)
    vertices.setXYZ(i*2+1,right,laneHeight(z),z)
  }
  pavingStrip.computeVertexNormals()
  pavedSurface(pavingStrip)
  pavedSurface(sidewalkPaving())
  scene.add(passageDining())
  scene.add(garden.root)
  const path=new Shape(plan.forecourt[391465238].map(([x,z])=>new Vector2(x,-z!)))
  pavedSurface(new ExtrudeGeometry(path,{depth:.12,bevelEnabled:false}).rotateX(-Math.PI/2))
  for (const points of Object.values(plan.lawns)) {
    for (let i=1;i<points.length;i++) {
      const [x,z] = points[i-1]! as [number,number]
      const [u,v] = points[i]! as [number,number]
      place(cube,ivory,(x+u)/2,.151,(z+v)/2,Math.hypot(x-u,z-v)+.06,.242,.18,Math.atan2(z-v,u-x))
    }
  }
  const pileta=await fountain(sillar,estimates.statueYaw,detailed)
  scene.add(pileta.root)
  scene.environment=pileta.env

  const arcadeBounds=new Map<Object3D,Box3>()
  const cathedralFrame=new Matrix4()
  const details:((camera:PerspectiveCamera)=>void)[]=[]
  function updateDetail(camera:PerspectiveCamera){
    for(const update of details)update(camera)
  }
  for(const [name,edge] of Object.entries(plan.fronts)) {
    const [[x,z],[u,v]]=edge as [[number,number],[number,number]]
    origin.position.set((x+u)/2,0,(z+v)/2)
    origin.rotation.y=Math.atan2(z-v,u-x)+(name==='Flores'?Math.PI:0)
    origin.updateMatrix()
    const length=Math.hypot(u-x,v-z)
    if(name==='Cathedral') {
      const basilica=cathedral(length,estimates.towerSpacing,sillar.clone())
      cathedralFrame.copy(origin.matrix)
      basilica.root.applyMatrix4(cathedralFrame)
      scene.add(basilica.root)
      pavedSurface(new PlaneGeometry(length,15.4).rotateX(-Math.PI/2)
        .translate(0,.11,7.7).applyMatrix4(cathedralFrame))
      details.push(basilica.updateDetail)
    }
    else {
      const portal=name as keyof typeof estimates.bays
      const run=portales(portal,length,estimates.bays[portal],estimates.floor,sillar)
      details.push(run.updateFloorDetail)
      // Each static batch spans a long, shallow row. Keep its bounds local
      // so the test follows the surveyed orientation of each frontage.
      for(const batch of run.children){
        if(!(batch instanceof InstancedMesh))continue
        batch.computeBoundingBox()
        arcadeBounds.set(batch,batch.boundingBox!.clone().expandByScalar(.01))
      }
      if(portal==='Municipal')run.add(municipalFlag())
      run.applyMatrix4(origin.matrix)
      scene.add(run)
    }
  }
  const material = new MeshStandardMaterial({roughness:.86})
  for (const [geometry,items] of batches) {
    // WebGL 2 guarantees 16 KiB uniform blocks. Each matrix occupies 64 bytes.
    const maxInstances=256
    for(let i=0;i<items.length;i+=maxInstances) {
      const part=items.slice(i,i+maxInstances)
      const mesh=new InstancedMesh(geometry,material,part.length)
      part.forEach(({matrix,color},j)=>{mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,color)})
      mesh.castShadow=mesh.receiveShadow=true
      scene.add(mesh)
    }
  }
  let rain:ReturnType<typeof import('./rain').createRain>|undefined
  // Replace the complete material at once. A rain toggle during download
  // must keep using the wet shader, including its new roughness sampler.
  function replacePaving(source:MeshStandardMaterial){
    const next=weathered(source,true)
    next.emissiveNode=passagePools()
    if(rain)rain.replaceRoad(next)
    else{
      street.material.dispose()
      street.material=next
    }
    for(const map of [paving.map,paving.normalMap,paving.roughnessMap])map?.dispose()
    paving.dispose()
    source.dispose()
  }
  let seconds=0
  async function setRain(active:boolean){
    if(active&&!rain){
      const {createRain}=await import('./rain')
      rain=createRain(scene,slabs,street,detailed,{camera,cathedralFrame})
      rain.animate(seconds)
    }
    rain?.enable(active)
  }
  function animate(time:number){
    seconds=time
    pileta.animate(time)
    rain?.animate(time)
  }
  return {scene,camera,arcadeBounds,cathedralFrame,updateDetail,animate,reflections:pileta.reflections,setRain,replacePaving}
}
