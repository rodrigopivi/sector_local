import {holdVoices,hush} from '../../voices'
import {loading,fallback} from '../../loading'
import {pixelCap,qualityPolicy,pavingStream} from '../../quality'
import {detailFor} from '../../houseParts'
import {localize,text} from '../../language'
import { ambience } from '../../ambience'
import { cathedral, groundSampler } from '../../traversal'
import { insideNave } from '../../passageLayout'
import { advanceWind } from '../../vegetation'
import { framePacer } from '../../framePacing'
import { getShadowMaterial } from 'three/tsl'
import { WebGPUCoordinateSystem, type BufferAttribute, type BufferGeometry, type Light, type Object3D } from 'three/webgpu'
import { lightPlaza } from '../../lighting'
import { prepareDraws, keepDrawing, whenLost, displayScene, cullArcades, drawnToTheEnd } from '../../renderer'
import { rememberAttributes, shareInstances } from '../../shaderText'
import { plazaScene } from '../../plaza'
import { setupWalk } from '../../walk'
import { setupTour } from '../../tour'
import { pigeons, type Threat } from '../../pigeons'
import { moralTraffic } from '../../sanFrancisco/traffic'
import { pedestrians } from '../../pedestrians'

import {installed} from './browserCity'
import {minimap} from './minimap'
import { arrive, prepareTraffic, streetWarmup } from '../../gradualDraws'
import { handOver } from '../../residents/atlas'
import type {CityContext,CityEntry} from '../../generative/city/start'

type Launch={walk:boolean,opening?:()=>Promise<typeof import('./opening')>}

export function createEntry(launch:Launch):CityEntry{
  return {catalog:installed,ground:groundSampler,start:context=>start(context,launch)}
}

async function start({renderer,status,spawn,params}:CityContext,{walk:beginWalk,opening}:Launch) {
  document.body.classList.add('plaza')
  localize(en=>{document.querySelector('main p')!.textContent=en?'Arequipa · Peru':'Arequipa · Perú'})
  whenLost(renderer,()=>fallback(text('El dispositivo detuvo los gráficos. Recarga para seguir jugando.','Your device stopped the graphics. Reload to keep playing.')))
  async function stage(n:number){
    loading(n)
    // Give the browser a paint opportunity between synchronous builders.
    await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
  }
  await stage(2)
  status.textContent=text('Cargando la plaza…','Loading the plaza…')
  const detailed=renderer.coordinateSystem===WebGPUCoordinateSystem
  renderer.domElement.dataset.reflections=detailed?'local':'environment'
  const touch=matchMedia('(pointer: coarse)')
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
  const data=renderer.domElement.dataset
  // Residents walk the footpaths, sit, browse and pray (ART_10). They keep
  // their distance from the player. An 'evacuate' event on the canvas clears
  // the plaza before the disaster and 'residents-return' restores them.
  renderer.domElement.dataset.residents='loading'
  let warming:Promise<void>|undefined,crowd=false,run=()=>{}
  // Resolved when the loading card may go.
  const running=new Promise<void>(resolve=>{run=resolve})
  // WebGL 2 keeps deleted buffers for as long as a vertex array names them.
  let dropBuffers:((geometry:BufferGeometry)=>void)|undefined
  if(renderer.coordinateSystem!==WebGPUCoordinateSystem)void import('../../sectors').then(({dropVertexArrays})=>{
    const backend=renderer.backend as unknown as Parameters<typeof dropVertexArrays>[0]
    const held=(renderer as unknown as {_attributes:{has(a:unknown):boolean}})._attributes
    dropBuffers=geometry=>{
      const parts=[geometry.index,...Object.values(geometry.attributes)] as (BufferAttribute|null)[]
      dropVertexArrays(backend,new Set(parts.flatMap(a=>a&&held.has(a)?[String(backend.get(a).id)]:[])))
    }
  }).catch(error=>console.warn('Memoria de los peatones',error))
  let residentData:import('../../residents/model').Data|undefined
  function makeResidents(){
    const people=pedestrians({
      west:true,market:true,onePerFrame:!detailed,paced:()=>touch.matches,
      // People show up to 110 m away.
      keep:{make:140,drop:170},
      onDrop:geometry=>dropBuffers?.(geometry),
      onShared:shared=>{
        warming=(shared?handOverPictures(people):Promise.resolve()).then(()=>{
          residentData=shared
        })
      },
      reduced:()=>reducedMotion.matches,
      onLoad:status=>{
        if(status==='ready'&&warming){
          void warming.then(()=>Promise.race([everybody(),still()])).then(()=>{crowd=true;return running}).then(()=>{data.residents='ready'})
          return
        }
        crowd=true
        data.residents=status
        if(status==='failed')fallback(text('No se cargaron los peatones.','Pedestrians unavailable.'))
      },
    })
    return people
  }
  // CORE_42. The two large pictures of the residents go to the graphics chip in
  // a frame each, before anybody is drawn with them. Movement never waits.
  let abandoned=false
  async function handOverPictures(residents:ReturnType<typeof pedestrians>){
    residents.root.visible=false
    try{
      for(const {map} of residents.materials)if(map){
        await new Promise(requestAnimationFrame)
        if(abandoned)return
        handOver(renderer,map)
      }
    }catch(error){console.warn('Imágenes de los peatones',error)}
    finally{residents.root.visible=true}
  }
  // A picture that stands still draws no frames in which people could arrive.
  async function still(){for(let i=0;i<120;i++)await new Promise(requestAnimationFrame)}
  // The plaza sets the open doorways before stage 5. Only then may
  // pedestrians take a snapshot of the street and collision layout.
  let early:ReturnType<typeof pedestrians>|undefined
  const plaza=plazaScene(detailed,n=>{
    const painted=stage(n)
    if(n===5)early=makeResidents()
    return painted
  })
  const {rainLevel,prepareStreet,scene,camera,arcadeBounds,cathedralFrame,updateDetail,animate,reflections,setRain,replacePaving}=await plaza.catch(error=>{
    abandoned=true
    early?.dispose()
    console.error(error)
    status.textContent=text('No se pudo cargar la plaza. Recarga la página para volver a intentarlo.','Plaza unavailable. Reload the page to retry.')
    throw error
  })
  const residents=early??makeResidents()
  shareInstances(scene)
  rememberAttributes(renderer)
  if(scene.environment?.userData.fallback){
    renderer.domElement.dataset.environment='fallback'
    fallback(text('Iluminación básica.','Basic lighting.'))
  }
  cullArcades(renderer,camera,arcadeBounds)
  // Three can cache an unresolved WebGPU pipeline. A debug teleport can
  // expose an off-screen mesh immediately, before its warmup settles.
  let compiling=0,jumpQueued=false
  function compile(objects:Object3D[]):Promise<void>{
    const work=prepareDraws(renderer,scene,camera,lighting.target,objects)
    if(!import.meta.env.DEV)return work
    compiling++
    return work.finally(()=>{compiling--})
  }
  const lighting=lightPlaza(renderer,scene,camera,reflections,(active,gradual)=>setRain(active,gradual,compile),()=>touch.matches)
  if(params.has('rainAudit')){
    renderer.domElement.addEventListener('sample',()=>lighting.render())
  }
  // Include the flock in the first tour render so its instanced shaders
  // are ready before a player can switch cameras.
  // Pigeon flocks scatter from the walking player and from a 'tremor' event
  // dispatched on the canvas (ART_04). The guided tour camera never alarms them.
  const flocks=pigeons({reduced:()=>reducedMotion.matches})
  scene.add(flocks.root)
  if(import.meta.env.DEV)Object.assign(window,{__pigeons:flocks})
  renderer.domElement.addEventListener('tremor',event=>{
    const origin=(event as CustomEvent<{x:number,z:number}|undefined>).detail
    flocks.scatter(origin && Number.isFinite(origin.x) && Number.isFinite(origin.z)?origin:undefined)
  })
  const restoreTour=setupTour(camera,cathedralFrame,()=>{
    updateDetail(camera)
    lighting.render(true)
  },(dx,dy)=>walk.orbit(dx,dy))
  const audio=ambience(cathedral.world(-23,0))
  const walk=setupWalk(scene,camera,restoreTour,()=>updateDetail(camera),()=>lighting.render(true),()=>applySettings(),value=>{audio.pause(value);holdVoices(value)},spawn,import.meta.env.DEV?()=>{jumpQueued=true}:undefined)
  // Let the player's texture requests progress during the existing paint
  // opportunity, before compiling the character for the first time.
  await stage(7)
  void prepareCharacter().catch(error=>console.warn('Preparación del personaje',error))

  async function prepareCharacter(){
    const root=walk.character,parts:Object3D[]=[]
    root.traverse(part=>{if('isMesh' in part)parts.push(part)})
    const leg=parts.find(part=>'isSkinnedMesh' in part)
    // Submit while the tour is loading so the driver can work alongside
    // scene setup. No live frame should contain this temporary actor.
    const saved=scene.overrideMaterial,passes:Promise<void>[]=[]
    try{
      scene.add(root)
      passes.push(compile(parts))
      if(leg)for(const light of lighting.cascades.lights){
        const shadow=light.shadow
        if(!shadow?.map)continue
        // Three r180 passes the lightweight CSM light to this helper
        // internally, though its declaration only accepts a full Light.
        scene.overrideMaterial=getShadowMaterial(light as unknown as Light)
        passes.push(prepareDraws(renderer,scene,shadow.camera,shadow.map,[leg]))
      }
    }finally{
      scene.overrideMaterial=saved
      scene.remove(root)
    }
    await lighting.waitForPipeline(root,passes)
  }
  const map=minimap(camera)
  const policy=qualityPolicy(walk.quality,touch.matches)
  data.quality=policy.tier
  detailFor(policy.tier,touch.matches)
  let resize=()=>{}
  const stream=pavingStream(async()=>{
    const {detailedPaving}=await import('../../textureLoader')
    return detailedPaving(renderer)
  },material=>{
    replacePaving(material)
    // The normal loop draws the new paving on the next frame. Only
    // paused play needs an explicit redraw.
    if(walk.paused)lighting.render()
  },state=>{
    data.paving=state
    if(state==='fallback')fallback(text('Adoquines básicos.','Basic paving.'),()=>{
      if(policy.tier==='high')void stream(true)
    })
  })
  function applySettings(){
    if(policy.mode!==walk.quality){
      policy.select(walk.quality)
      data.quality=policy.tier
      detailFor(policy.tier,touch.matches)
      void stream(policy.tier==='high')
    }
    resize()
  }
  const backend=displayScene(renderer,scene,camera,undefined,()=>lighting.render(true),{
    scale:()=>walk.scale,pixelCap:()=>pixelCap(policy.tier,touch.matches),bind:fn=>{resize=fn},
  })
  localize(en=>status.textContent=(en?'Preview · ':'Maqueta · ')+backend)
  let lastX:number|undefined,lastZ=0
  const everybody=arrive(residents.root)
  scene.add(residents.root)
  const traffic=moralTraffic(residents)
  if(traffic)scene.add(traffic.root)
  if(import.meta.env.DEV)Object.assign(window,{__residents:residents,__camera:camera})
  if(import.meta.env.DEV)Object.assign(window,{__traffic:traffic})
  renderer.domElement.addEventListener('evacuate',()=>{evacuated=true;visitor?.leave()})
  renderer.domElement.addEventListener('evacuate',()=>residents.evacuate())
  // The visitor frees its seat before the crowd takes its own back.
  renderer.domElement.addEventListener('residents-return',()=>{evacuated=false;visitor?.restore()})
  renderer.domElement.addEventListener('residents-return',()=>residents.restore())
  // GEN_51, GEN_53: residents with the motion adopted in QA_31. The first loads
  // beside the crowd, to be there from the start (GEN_52). The others follow. Any failure leaves
  // the city as it is. The campaign runs without it.
  let visitor:Awaited<ReturnType<typeof import('./visitor').mountVisitors>>|undefined,evacuated=false
  async function inviteVisitor(shared:NonNullable<typeof residentData>){
    try{
      // Let the first WebGL crowd draws settle before dressing the visitor.
      if(!detailed)for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
      visitor=await (await import('./visitor')).mountVisitors({scene,camera,crowd:residents,data:shared,
        // They appear like the crowd, once their materials are ready.
        compile:async objects=>{for(const {parent} of objects)if(parent)arrive(parent)},
        reduced:()=>reducedMotion.matches,obstacles:()=>walk.blocks,ready:()=>residents.ready})
      if(evacuated)visitor.leave()
      if(import.meta.env.DEV)Object.assign(window,{__visitor:visitor.list[0],__visitors:visitor.list})
    }catch(error){console.warn('Visitante de la plaza',error)}
  }
  function threat(dt:number):Threat|null{
    const near=walk.feet
    if(!near){lastX=undefined;return null}
    const speed=lastX===undefined || !dt?0:Math.hypot(near.x-lastX,near.z-lastZ)/dt
    lastX=near.x;lastZ=near.z
    return {x:near.x,z:near.z,speed}
  }
  const requested=!!opening
  let session:Awaited<ReturnType<typeof import('./opening').mountOpening>>['scene']|undefined
  if(opening){
    try{
      const {mountOpening}=await opening()
      session=(await mountOpening(walk,lighting,params,spawn,{camera,scene,residents,flocks,data:()=>residentData})).scene
    }catch(error){
      console.warn('Campaña',error)
      fallback(text('Campaña no disponible.','Campaign unavailable.'))
    }
  }
  if(beginWalk&&!walk.feet)walk.toggleWalk()

  // CORE_49. The page says that the player walks only when the game runs, at the end of this function.
  document.body.classList.remove('walking')
  const streets=streetWarmup(compile,rest,()=>!!walk.feet&&!(import.meta.env.DEV&&jumpQueued))
  let streetsStarted=false
  function prepareStreets(){
    streetsStarted=true
    return prepareStreet(streets.submit)
      .catch(error=>console.warn('Preparación de las calles',error))
  }
  // Submit the Moral car alongside the plaza, including its lenses and contact shadow.
  const vehicle=traffic&&prepareTraffic(traffic.carModel,compile)
    .catch(error=>console.warn('Preparación del tráfico',error))
  // Start the crowd while the GPU finishes the first picture. Give the
  // crowd a camera without advancing the clock or delaying the first draw.
  const elapsed=await lighting.prepare(detailed?()=>residents.update(0,walk.feet??null,camera):undefined)
  await vehicle
  // A driver that took this long knows nothing of the game yet. The crowd would stop the first steps, and on
  // WebGL 2 also the first material of the next streets. Let them get ready behind the loading card too, for 4 s at most. Later visits do not wait.
  if(elapsed>2000){
    const start=performance.now()
    const alone=detailed||!walk.feet
    if(!alone)void prepareStreets()
    while(!(crowd&&(alone||streets.first))&&performance.now()-start<4000){
      await new Promise(requestAnimationFrame)
      residents.update(1/60,walk.feet??null,camera)
      lighting.render()
    }
    await drawnToTheEnd(renderer)
  }
  data.paving=policy.tier==='high'?'streaming':'low'
  requestAnimationFrame(()=>{void stream(policy.tier==='high')})
  const makePacer=()=>framePacer(touch.matches?30:60)
  let pacer=makePacer()
  touch.addEventListener('change',()=>{pacer=makePacer()})
  document.addEventListener('visibilitychange',()=>{pacer.reset();policy.reset()})
  let inRing=false
  let pauseStart:number|undefined,pausedMs=0
  // Unlike the street meshes, each offscreen resident is independently
  // hidden. Submit one skin per frame and restore visibility synchronously.
  async function prepareMarketResidents(){
    for(const [i,p] of residents.people.entries()){
      if(!p.market)continue
      await new Promise(requestAnimationFrame)
      const mesh=residents.meshes[i]
      if(!mesh || mesh.visible || !walk.feet || (import.meta.env.DEV&&jumpQueued))continue
      let work
      try{mesh.visible=true;work=compile([mesh])}
      finally{mesh.visible=false}
      await work
    }
  }
  // Preparing one draw takes a phone longer than a frame. Let the crowd arrive
  // first, then leave several smooth frames between two of them.
  async function rest(){
    if(!touch.matches)return
    do await new Promise(resolve=>setTimeout(resolve,300))
    while(!residents.ready&&data.residents!=='failed')
  }
  // GEO_09, CORE_39: ?sectors=60 sets another budget in MB, ?sectors=off keeps everything.
  let streaming:ReturnType<typeof import('../../sectors').streamSectors>|undefined
  if(params.get('sectors')!=='off'){
    try{
      const {streamSectors}=await import('../../sectors')
      streaming=streamSectors(renderer,scene,(Number(params.get('sectors'))||80)*1e6,text=>{data.sectors=text})
    }catch(error){console.warn('Memoria de las calles',error);data.sectors='failed'}
  }
  let marketStarted=false
  function tick(ms:number,drawn:()=>void) {
    if(walk.paused){
      policy.reset()
      pauseStart??=ms
      pacer.reset()
      return
    }
    if(pauseStart!==undefined){
      pausedMs+=ms-pauseStart
      pauseStart=undefined
    }
    const dt=document.hidden?undefined:pacer.step(ms)
    if(dt!==undefined) {
      const fighting=session?.fight(dt,renderer)??false
      if(fighting!==inRing){inRing=fighting;audio.pause(fighting);policy.reset()}
      if(fighting){drawn();return}
      if(policy.observe(dt,!!walk.feet&&residents.ready&&data.paving==='high')){
        data.quality=policy.tier
        detailFor(policy.tier,touch.matches)
        void stream(false)
        resize()
      }
      const foot=streets.waiting?walk.feet:undefined,x0=foot?.x,z0=foot?.z
      const moved=walk.advance(dt,traffic?.vehicle)
      if(foot&&(foot.x!==x0||foot.z!==z0))streets.depart()
      // Only advance the visible flock. Sample walking speed once per tick.
      const nearby=session?.birds?threat(dt):null
      if(!session?.birds)flocks.update(dt,threat(dt))
      // Development captures can keep the tour lively with a distant stand-in player.
      residents.update(dt,walk.feet??(import.meta.env.DEV && (window as {__residentsLive?:boolean}).__residentsLive?{x:1e4,z:1e4}:null),camera)
      session?.update(dt,nearby)
      if(!requested&&residentData&&walk.feet){
        void inviteVisitor(residentData)
        residentData=undefined
      }
      visitor?.update(dt,walk.feet??null)
      traffic?.update(dt,walk.feet??null,reducedMotion.matches)
      advanceWind(dt,reducedMotion.matches)
      lighting.advance(dt)
      animate((ms-pausedMs)/1000)
      if(streaming){
        try{streaming.update(dt,walk.feet??null)}
        catch(error){console.warn('Memoria de las calles',error);data.sectors='failed';streaming=undefined}
      }
      map.update(walk.feet)
      lighting.render(moved?'moving':false)
      drawn()
      // Tour presets can jump directly into a draw whose WebGPU pipeline is
      // still being compiled. Warm both streets from the walking spawn only.
      if(walk.feet&&!streetsStarted){
        void prepareStreets()
      }
      // Begin on the east approach. Preparing every skin at plaza spawn
      // extends background GPU allocations into otherwise stationary views.
      if(walk.feet && walk.feet.x>32 && walk.feet.z< -35 && residents.ready && !marketStarted){
        marketStarted=true
        void prepareMarketResidents().catch(error=>console.warn('Preparación de Mercaderes',error))
      }
      const {x,z}=walk.feet??camera.position
      const local=cathedral.local({x,z}),axes=camera.matrixWorld.elements
      audio.update({x,z,rightX:axes[0],rightZ:axes[2],inside:insideNave(local.x,local.z),
        rain:rainLevel(x,z)},session?.birds??flocks.birds,walk.volume*hush())
    }
  }
  // Development only (QA_04). Vite replaces DEV with false in production and drops this block.
  if(import.meta.env.DEV){
    try{
      const {installDebug}=await import('../../debug')
      const debug=installDebug({renderer,scene,walk})
      // Time each rendered frame from walk.advance to the end of lighting.render without touching tick().
      const advance=walk.advance,render=lighting.render
      let begin:number|undefined
      walk.advance=(dt,vehicle)=>{begin=performance.now();return advance(dt,vehicle)}
      lighting.render=changed=>{
        if(jumpQueued){
          if(compiling||begin===undefined)return
          jumpQueued=false
          changed=true
        }
        debug.beforeRender()
        render(changed)
        if(begin===undefined)return
        const end=performance.now()
        debug.frame(end,end-begin)
        begin=undefined
      }
    }catch(error){console.warn('Herramientas de depuración no disponibles.',error)}
  }
  document.body.classList.toggle('walking',!!walk.feet)
  run()
  keepDrawing(tick,()=>fallback(text('La imagen se detuvo.','The picture has stopped.')))
}
