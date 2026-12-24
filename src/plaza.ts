import {portalMode} from './sanFrancisco/church'
import {comparing,northMode} from './northPilot/mode'
import {furnish} from './mercaderes/furniture'
import {lamps as marketLamps} from './mercaderes/route'
import {marketPaving,marketBuildings} from './mercaderes/build'
import {crossWalks,crossBuildings} from './crossStreets/build'
import {links} from './crossStreets/layout'
import {buildCatalina,catalinaWalks} from './santaCatalina/build'
import { district } from './sanFrancisco/contracts'
import { buildDistrict, routeWalks } from './sanFrancisco/route'
import { passageDining, sidewalkPaving } from './passageDining'
import { portalDimensions } from './portalStairs'
import { cathedralLift } from './elevations'
import {plazaCornerPaving} from './paving/plazaCornersMesh'
import {cobbles,cathedralPaving,passagePaving,parkPaving} from './terraces'
import {forecourtLevel} from './passageLayout'
import { roadBarriers } from './barriers'
import { streets } from './streets'
import type { MeshStandardNodeMaterial } from 'three/webgpu'
import { districtPools, passagePools, pathPools } from './fixtureLight'
import { municipalFlag } from './municipalFlag'
import { slabPaving, slabSpan, weathered } from './stone'
import { skyline } from './skyline'
import { gardens } from './gardens'
import { fountain } from './fountain'
import { portales } from './portales'
import { surface, streetPreview } from './surface'
import {basilica as newBasilica} from './cathedralModel/basilica'
import {opened} from './jerusalen/mode'
import {openedMoran} from './moran/mode'
import {openedGrau} from './grau/mode'
import {openedChili,openedVillalba} from './chili/mode'
import {openedBolivar,openedMarina} from './bolivar/mode'
import {placeOn} from './places'
import {sight} from './blocks'
import {compact} from './compact'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import { groundSampler, openThreshold } from './traversal'
import { parkedBicycles } from './vehicles/parking'
import { parkedBicyclesMesh } from './vehicles/bicycleModel'
import {
  Mesh, BoxGeometry, Color, ExtrudeGeometry,
  InstancedMesh, Matrix4, MeshStandardMaterial, Object3D,
  PerspectiveCamera, Scene, Shape, Vector2, type BufferGeometry, type Box3,
} from 'three/webgpu'
import plan from '../tasks/evidence/REF_01/plan.json'

/** ENV_60, CORE_33. The café is part of the ordinary game. ?interiors=off keeps its door shut. */
export const interiors=placeOn('interiors')

// Disposable bay estimates, never puzzle answers. Dimensions in metres.
export const estimates = {
  ...portalDimensions, towerSpacing: 52, statueYaw: -.52,
}
const ivory = 0x93918b
const cube = new BoxGeometry()
export async function plazaScene(detailed:boolean,stock?:Parameters<typeof marketBuildings>[1],stage?:(n:number)=>Promise<void>) {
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
  function pavedSurface(g:BufferGeometry,/** The geometry brings its own measure. */own=false){
    const p=g.getAttribute('position'),uv=g.getAttribute('uv')
    const normal=g.getAttribute('normal')
    if(!own)for(let i=0;i<p.count;i++){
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
  const road=cobbles()
  const street=new Mesh(road,weathered(paving,true))
  street.receiveShadow=true
  scene.add(street)
  await stage?.(3)
  const garden=await gardens(slabs)
  await stage?.(4)
  const avenue=buildDistrict({layout:district,stone:sillar,plantTrees:garden.plantTrees,garden:garden.kit})
  // GEO_08, CORE_33. Generated houses in the north. They load apart from the city.
  const north=northMode()
  const pilot=north&&await import('./northPilot/build').then(m=>m.northPilot(sillar,north)).catch(()=>{
    document.body.dataset.north='fallback'
    return undefined
  })
  const west=buildCatalina(sillar,garden.plantTrees,pilot)
  const cross=crossBuildings(sillar,pilot)
  if(pilot){
    scene.add(pilot.finish())
    if(comparing())pilot.listen(scene)
  }
  // ENV_60. The room behind the cafe door loads apart from the city. Open
  // the floor and the walls before anything asks for them.
  const indoors=interiors?await import('./interiors').catch(()=>{
    document.body.dataset.interiors='fallback'
    return undefined
  }):undefined
  const cafe=indoors?.furnishedCafe()
  const shop=await indoors?.askedShop()
  openThreshold(cafe?.threshold,shop?.threshold)
  // ENV_69. Jerusalén loads apart from the city.
  const open=opened?await import('./jerusalen/build'):undefined
  const jerusalen=open?.jerusalenBuildings(sillar)
  // ENV_74. So do General Morán and La Compañía.
  const past=openedMoran?await import('./moran/build'):undefined
  const moran=past?.moranBuildings(sillar,garden.plantTrees)
  // ENV_75. And the loop by Puente Grau.
  const bridge=openedGrau?await import('./grau/build'):undefined
  const grau=bridge?.grauBuildings(sillar)
  // ENV_77. Puente Grau over the river, and La Marina under it.
  const over=openedChili?await Promise.all([import('./chili/build'),import('./bridge/bridge'),import('./chili/layout'),import('./chili/water'),import('./chili/banks'),import('./chili/park'),import('./chili/far')]):undefined
  const chili=over?.[0].chiliBuildings(sillar)
  // ENV_80. The corner of Villalba.
  const corner=openedVillalba?(await import('./villalba/build')).villalba():undefined
  // ENV_81. Zela west and the north of Simón Bolívar.
  const west2=openedBolivar?await import('./bolivar/build'):undefined
  const grid=west2?.bolivarBuildings(sillar)
  // ENV_87. La Marina south, and Puente Bolognesi.
  const [arch,south]=openedMarina&&over?await Promise.all([import('./puenteBolognesi/bridge'),import('./marina/build')]):[]
  const market=marketBuildings(sillar,stock,undefined,shop?.walkIn)
  furnish(market.group,garden.kit,garden.plantTrees)
  const pools=districtPools([...marketLamps,...market.lights,...avenue.lights,...west.lights,...cross.lights,...(jerusalen?.lights??[]),...(moran?.lights??[]),...(grau?.lights??[]),...(chili?.lights??[]),...(over?.[1].lamps??[]),...(arch?.lamps??[]),...(corner?.lights??[]),...(grid?.lights??[])])
  // ENV_61. The open cafe door lights the paving before it.
  slabs.emissiveNode=indoors?pathPools().add(pools).add(indoors.spill()):pathPools().add(pools)
  street.material.emissiveNode=passagePools().add(pools)
  const barriers=roadBarriers()
  const town=streets(sillar,!!cafe)
  scene.add(market.group,town,barriers,avenue.group,west.group,cross.group)
  const front=(town.getObjectByName('Pasaje de la Catedral') as Mesh).material as MeshStandardNodeMaterial
  const room=cafe&&indoors!.buildCafe(cafe,scene,sillar,slabs,front)
  if(room){
    front.emissiveNode=(front.emissiveNode as ReturnType<typeof passagePools>).add(indoors!.reveal())
    scene.add(room)
  }
  const store=shop?.build(scene,market.group,sillar)
  if(jerusalen)scene.add(jerusalen.group)
  if(moran)scene.add(moran.group)
  if(grau)scene.add(grau.group)
  const riverside:Object3D[]=over?[over[1].bridge(sillar,over[2].road),over[0].marina(),over[3].water({reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}),over[4].banks(sillar),over[5].park(sillar),over[6].far(sillar),...(corner?[corner.group]:[])]:[]
  if(arch&&south){
    riverside.push(arch.bridge(sillar,south.bridgeLevel),south.marinaSouth())
  }
  if(chili)scene.add(chili.group,...riverside)
  if(grid)scene.add(grid.group)
  // ENV_83.
  const moral=west2?.casaDelMoral(sillar)
  if(moral)grid!.group.add(moral)
  const agustin=west2?.churchOfSanAgustin(sillar)
  if(agustin)grid!.group.add(agustin)
  const stairPlaques:InstancedMesh[]=[]
  const returnDraws:Mesh[]=[]
  const municipalBays:InstancedMesh[]=[]
  let preparing=false
  // CORE_34. What is drawn from where stands in blocks.ts, one rule for each piece.
  let pieces:ReturnType<typeof sight<Object3D>>|undefined
  scene.onBeforeRender=()=>pieces?.apply(camera.position,preparing)
  // ENV_62. The nearest place has the light.
  indoors?.watch(scene,camera,()=>preparing,store)
  // Well inside a room, the distant streets are neither drawn nor cast shadows.
  indoors?.hideDistant(scene,camera,()=>preparing,market.group,[avenue.group,west.group,cross.group,...(jerusalen?[jerusalen.group]:[]),...(moran?[moran.group]:[]),...(grau?[grau.group]:[]),...(chili?[chili.group,...riverside]:[]),...(grid?[grid.group]:[])])
  async function prepareStreet(compile:(objects:Object3D[])=>Promise<void>,car?:Object3D){
    // The recessed stair signs enter the frustum just after spawn. Compile
    // them before distant draws without relaxing normal arcade culling.
    for(const mesh of stairPlaques){
      await new Promise(requestAnimationFrame)
      await compile([mesh])
    }
    // Traffic can start while the player is still in the square. Restore
    // its simulation-controlled visibility as soon as each draw is submitted.
    if(car)for(const mesh of car.children){
      await new Promise(requestAnimationFrame)
      const visible=car.visible
      let work
      try{car.visible=true;work=compile([mesh])}
      finally{car.visible=visible}
      await work
    }
    // The flag and the Cathedral's fine ironwork first share a view on
    // the turn back from Colón. Submit separately, including faded detail.
    for(const mesh of returnDraws){
      await new Promise(requestAnimationFrame)
      const material=mesh.material
      if(Array.isArray(material))continue
      const visible=material.visible
      let work
      try{material.visible=true;work=compile([mesh])}
      finally{material.visible=visible}
      await work
    }
    // Each closure has its own instance buffer. Entering Mercaderes
    // reveals several at once, including off-camera shadow casters.
    for(const rail of barriers.children){
      await new Promise(requestAnimationFrame)
      await compile([rail])
    }
    // The return from Mercaderes exposes the entire Municipal row in
    // one frame. Prepare each bay separately. The live camera faces away
    // at spawn, so bypass the arcade box test during compile submission.
    for(const bay of municipalBays){
      await new Promise(requestAnimationFrame)
      const box=arcadeBounds.get(bay)!
      arcadeBounds.delete(bay)
      let work
      try{work=compile([bay])}
      finally{arcadeBounds.set(bay,box)}
      await work
    }
    const pending=new Set<Mesh>()
    for(const group of [market.group,avenue.group,west.group,cross.group,...(jerusalen?[jerusalen.group]:[]),...(moran?[moran.group]:[]),...(grau?[grau.group]:[]),...(chili?[chili.group,...riverside]:[]),...(grid?[grid.group]:[]),...(room?[room]:[]),...(store?[store.room]:[]),...(pieces?.pieces??[])])
      group.traverse(object=>{if(object instanceof Mesh)pending.add(object)})
    const shown=(o:Object3D|null):boolean=>!o||(o.visible&&shown(o.parent))
    for(const object of pending){
      await new Promise(requestAnimationFrame)
      if(shown(object))continue
      preparing=true
      let work
      try{work=compile([object])}
      finally{preparing=false;pieces?.apply(camera.position)}
      await work
    }
  }
  if(open){
    const {walks,road:ground}=open.jerusalenPaving()
    pavedSurface(walks)
    // One mesh, so the wet road and later material swaps cover it too.
    ;(street as Mesh).geometry=mergeGeometries([street.geometry,ground])
  }
  if(past){
    const {walks,road:ground}=past.moranPaving()
    for(const g of walks)pavedSurface(g)
    ;(street as Mesh).geometry=mergeGeometries([street.geometry,ground])
  }
  if(bridge){
    const {walks,road:ground}=bridge.grauPaving()
    pavedSurface(walks)
    if(ground)(street as Mesh).geometry=mergeGeometries([street.geometry,ground])
  }
  if(over){
    const {walks,road:ground}=over[0].deckPaving()
    pavedSurface(walks)
    ;(street as Mesh).geometry=mergeGeometries([street.geometry,ground])
  }
  if(west2){
    const {walks,road:ground,climbs}=west2.bolivarPaving()
    pavedSurface(walks)
    if(climbs)pavedSurface(climbs,true)
    ;(street as Mesh).geometry=mergeGeometries([street.geometry,ground])
  }
  pavedSurface(marketPaving())
  pavedSurface(routeWalks())
  pavedSurface(catalinaWalks())
  pavedSurface(crossWalks())
  pavedSurface(parkPaving())
  pavedSurface(passagePaving())
  pavedSurface(sidewalkPaving())
  pavedSurface(plazaCornerPaving())
  const terrace=passageDining()
  terrace.name='Comedores del pasaje'
  scene.add(terrace)
  if(room)indoors!.furnish(room,terrace,scene)
  scene.add(garden.root)
  // ART_20: bicycles on the kerbside furniture rows, one draw.
  const floor=groundSampler()
  const bicycles=parkedBicyclesMesh(parkedBicycles.filter(b=>b.plaza==='main'),(x,z)=>floor({x,z})??.055)
  // The Plaza San Francisco has a mesh of the same kind, with its own rule.
  bicycles.name='Bicicletas de la plaza'
  scene.add(bicycles)
  const path=new Shape(plan.forecourt[391465238].map(([x,z])=>new Vector2(x,-z!)))
  pavedSurface(new ExtrudeGeometry(path,{depth:forecourtLevel,bevelEnabled:false}).rotateX(-Math.PI/2))
  for (const points of Object.values(plan.lawns)) {
    for (let i=1;i<points.length;i++) {
      const [x,z] = points[i-1]! as [number,number]
      const [u,v] = points[i]! as [number,number]
      place(cube,ivory,(x+u)/2,.151,(z+v)/2,Math.hypot(x-u,z-v)+.06,.242,.18,Math.atan2(z-v,u-x))
    }
  }
  await stage?.(5)
  const pileta=await fountain(sillar,estimates.statueYaw,detailed)
  scene.add(pileta.root)
  scene.environment=pileta.env
  await stage?.(6)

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
      // DCC_27. The outside made in Blender. ?cathedral=old brings back the one built by code.
      const old=typeof location!=='undefined'&&new URLSearchParams(location.search).get('cathedral')==='old'
      const basilica=old?(await import('./cathedral')).cathedral(length,estimates.towerSpacing,sillar.clone()):newBasilica(sillar)
      cathedralFrame.copy(origin.matrix).setPosition(origin.position.x,cathedralLift,origin.position.z)
      basilica.root.applyMatrix4(cathedralFrame)
      scene.add(basilica.root)
      for(const mesh of basilica.root.children){
        if(mesh instanceof Mesh && mesh.material.transparent)returnDraws.push(mesh)
      }
      pavedSurface(cathedralPaving().applyMatrix4(origin.matrix))
      details.push(basilica.updateDetail)
    }
    else {
      const portal=name as keyof typeof estimates.bays
      const run=portales(portal,length,estimates.bays[portal],estimates.floor,sillar)
      details.push(run.updateFloorDetail)
      stairPlaques.push(...run.stairPlaques)
      // Each static batch spans a long, shallow row. Keep its bounds local
      // so the test follows the surveyed orientation of each frontage.
      for(const batch of run.children){
        if(!(batch instanceof InstancedMesh))continue
        if(portal==='Municipal')municipalBays.push(batch)
        batch.computeBoundingBox()
        arcadeBounds.set(batch,batch.boundingBox!.clone().expandByScalar(.01))
      }
      if(portal==='Municipal'){
        const flag=municipalFlag()
        run.add(flag)
        returnDraws.push(flag)
      }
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
  pieces=sight(scene)
  compact(scene)
  let rain:ReturnType<typeof import('./rain').createRain>|undefined
  // Replace the complete material at once. A rain toggle during download
  // must keep using the wet shader, including its new roughness sampler.
  function replacePaving(source:MeshStandardMaterial=paving){
    const next=weathered(source,true)
    next.emissiveNode=passagePools().add(pools)
    if(rain)rain.replaceRoad(next)
    else{
      street.material.dispose()
      street.material=next
    }
    // Both source map sets are shared across switches for this scene's lifetime.
  }
  let ready:Promise<void>|undefined,loading:Promise<void>|undefined
  let revision=0
  let seconds=0
  async function setRain(active:boolean,gradual=false,compile?:(objects:Object3D[])=>Promise<void>){
    const id=++revision
    if(active&&!rain){
      loading??=loadRain(compile).finally(()=>{loading=undefined})
      await loading
    }
    if(active && !gradual)await ready
    if(id===revision)rain?.enable(active,gradual)
  }
  async function loadRain(compile?:(objects:Object3D[])=>Promise<void>){
    const {createRain,prepareRain}=await import('./rain')
    const prepared=await prepareRain(camera.position)
    rain=createRain(scene,slabs,street,detailed,{camera,cathedralFrame},prepared,indoors?.doorImage())
    rain.animate(seconds)
    ready=rain.prepare(compile).catch(error=>console.warn('Preparación de lluvia',error))
  }
  const mode=portalMode()
  let updatePortal:(()=>void)|undefined
  if(mode){
    void import('./sanFrancisco/portalStudy').then(({installPortal})=>{
      updatePortal=installPortal(scene,camera,mode)
    }).catch(()=>{document.body.dataset.portal='fallback'})
  }
  function animate(time:number){
    updatePortal?.()
    seconds=time
    pileta.animate(time)
    rain?.animate(time)
  }
  const rainLevel=(x:number,z:number)=>rain?.audible(x,z)??0
  return {rainLevel,prepareStreet,scene,camera,arcadeBounds,cathedralFrame,updateDetail,animate,reflections:pileta.reflections,setRain,replacePaving}
}
