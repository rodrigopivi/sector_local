import { ambience } from './ambience'
import { cathedral } from './traversal'
import { insideNave } from './passageLayout'
import { advanceWind } from './vegetation'
import { framePacer } from './framePacing'
import { getShadowMaterial } from 'three/tsl'
import { WebGPUCoordinateSystem, type Light, type Object3D } from 'three/webgpu'
import { lightPlaza } from './lighting'
import './style.css'
import { createRenderer, prepareDraws, displayScene, shareInstancePrograms, cullArcades } from './renderer'
import { calibrationScene } from './calibration'
import { plazaScene } from './plaza'
import { setupWalk } from './walk'
import { setupTour } from './tour'
import { pigeons, type Threat } from './pigeons'
import { moralTraffic } from './sanFrancisco/traffic'
import { pedestrians } from './pedestrians'

const status = document.querySelector('footer')!
async function start() {
  const renderer = await createRenderer(document.querySelector('canvas')!)
  if (new URLSearchParams(location.search).has('calibration')) {
    const {scene,camera,frame}=calibrationScene()
    status.textContent='Materiales · '+displayScene(renderer,scene,camera,frame)
    return
  }
  document.body.classList.add('plaza')
  const study = new URLSearchParams(location.search).has('sunrise')
  const link=document.createElement('a')
  link.className='switch'
  link.href=study?'./':'?sunrise'
  link.textContent=study?'← Plaza':'Estudio →'
  document.body.append(link)
  if(study) {
    status.textContent='Cargando materiales…'
    const {showStudy}=await import('./sunrise')
    try { await showStudy(renderer) } catch(error) {
      console.error(error)
      status.textContent="No se pudo cargar el estudio. Vuelve a la plaza o recarga la página."
    }
    return
  }
  status.textContent='Cargando la plaza…'
  const detailed=renderer.coordinateSystem===WebGPUCoordinateSystem &&
    new URLSearchParams(location.search).get('reflections')!=='low'
  renderer.domElement.dataset.reflections=detailed?'local':'environment'
  const {rainLevel,prepareStreet,scene,camera,arcadeBounds,cathedralFrame,updateDetail,animate,reflections,setRain,replacePaving}=await plazaScene(detailed).catch(error=>{
    console.error(error)
    status.textContent='No se pudo cargar la plaza. Recarga la página para volver a intentarlo.'
    throw error
  })
  if (renderer.coordinateSystem !== WebGPUCoordinateSystem) {
    const bytes = shareInstancePrograms(scene)
    if (new URLSearchParams(location.search).has('walkAudit')) renderer.domElement.dataset.instanceBytes = String(bytes)
  }
  cullArcades(renderer,camera,arcadeBounds)
  function compile(objects:Object3D[]):Promise<void>{
    return prepareDraws(renderer,scene,camera,lighting.target,objects)
  }
  const lighting=lightPlaza(renderer,scene,camera,reflections,(active,gradual)=>setRain(active,gradual,compile))
  if(new URLSearchParams(location.search).has('rainAudit')){
    renderer.domElement.addEventListener('sample',()=>lighting.render())
  }
  const restoreTour=setupTour(camera,cathedralFrame,()=>{
    updateDetail(camera)
    lighting.render(true)
  },(dx,dy)=>walk.orbit(dx,dy))
  const audio=ambience(cathedral.world(-23,0))
  const walk=setupWalk(scene,camera,restoreTour,()=>updateDetail(camera),()=>lighting.render(true),()=>resize(),audio.pause)
  let resize=()=>{}
  status.textContent='Maqueta · '+displayScene(renderer,scene,camera,undefined,()=>lighting.render(true),{
    scale:()=>walk.scale,bind:fn=>{resize=fn},
  })
  // Development only (QA_04). Vite replaces DEV with false in production and drops this block.
  if(import.meta.env.DEV){
    try{
      const {installDebug}=await import('./debug')
      const debug=installDebug({renderer,scene,walk})
      // Time each rendered frame from walk.advance to the end of lighting.render without touching tick().
      const advance=walk.advance,render=lighting.render
      let begin:number|undefined
      walk.advance=(dt,vehicle)=>{begin=performance.now();return advance(dt,vehicle)}
      lighting.render=changed=>{
        debug.beforeRender()
        render(changed)
        if(begin===undefined)return
        const end=performance.now()
        debug.frame(end,end-begin)
        begin=undefined
      }
    }catch(error){console.warn('Herramientas de depuración no disponibles.',error)}
  }
  // Pigeon flocks scatter from the walking player and from a 'tremor' event
  // dispatched on the canvas (ART_04). The guided tour camera never alarms them.
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
  const flocks=pigeons({reduced:()=>reducedMotion.matches})
  scene.add(flocks.root)
  if(import.meta.env.DEV)Object.assign(window,{__pigeons:flocks})
  renderer.domElement.addEventListener('tremor',event=>{
    const origin=(event as CustomEvent<{x:number,z:number}|undefined>).detail
    flocks.scatter(origin && Number.isFinite(origin.x) && Number.isFinite(origin.z)?origin:undefined)
  })
  let lastX:number|undefined,lastZ=0
  // Residents walk the footpaths, sit, browse and pray (ART_10). They keep
  // their distance from the player. An 'evacuate' event on the canvas clears
  // the plaza before the disaster and 'residents-return' restores them.
  renderer.domElement.dataset.residents='loading'
  const residents=pedestrians({
    west:true,market:true,
    reduced:()=>reducedMotion.matches,
    onLoad:status=>{renderer.domElement.dataset.residents=status},
  })
  scene.add(residents.root)
  const traffic=moralTraffic(residents)
  if(traffic)scene.add(traffic.root)
  if(import.meta.env.DEV)Object.assign(window,{__residents:residents,__camera:camera})
  if(import.meta.env.DEV)Object.assign(window,{__traffic:traffic})
  renderer.domElement.addEventListener('evacuate',()=>residents.evacuate())
  renderer.domElement.addEventListener('residents-return',()=>residents.restore())
  function threat(dt:number):Threat|null{
    const near=walk.feet
    if(!near){lastX=undefined;return null}
    const speed=lastX===undefined || !dt?0:Math.hypot(near.x-lastX,near.z-lastZ)/dt
    lastX=near.x;lastZ=near.z
    return {x:near.x,z:near.z,speed}
  }
  const params=new URLSearchParams(location.search)
  if(params.has('play'))walk.toggleWalk()
  else void prepareCharacter().catch(error=>console.warn('Preparación del personaje',error))

  async function prepareCharacter(){
    const root=walk.character,parts:Object3D[]=[]
    root.traverse(part=>{if('isMesh' in part)parts.push(part)})
    const leg=parts.find(part=>'isSkinnedMesh' in part)
    // Each cascade uses a different override material. Submit the leg
    // skin once per pass, without drawing it into the tour shadow maps.
    if(leg)for(const light of lighting.cascades.lights){
      await new Promise(requestAnimationFrame)
      if(root.parent)return
      const shadow=light.shadow
      if(!shadow?.map)continue
      const saved=scene.overrideMaterial
      let work
      try{
        scene.add(root)
        // Three r180 passes the lightweight CSM light to this helper
        // internally, though its declaration only accepts a full Light.
        scene.overrideMaterial=getShadowMaterial(light as unknown as Light)
        work=prepareDraws(renderer,scene,shadow.camera,shadow.map,[leg])
      }finally{
        scene.overrideMaterial=saved
        scene.remove(root)
      }
      await lighting.waitForPipeline(root,work)
    }
    for(const part of parts){
      await new Promise(requestAnimationFrame)
      if(root.parent)return
      // Only the synchronous compile submission needs the scene hierarchy.
      // Never leave a character in the tour while waiting for the driver.
      let work
      try{scene.add(root);work=compile([part])}
      finally{scene.remove(root)}
      await lighting.waitForPipeline(root,work)
    }
  }
  const quality=params.get('quality')
  const low=quality==='low'||(quality!=='high'&&matchMedia('(pointer: coarse)').matches)
  renderer.domElement.dataset.paving=low?'low':'streaming'
  if(!low)requestAnimationFrame(async()=>{
    let paving
    try{
      const {detailedPaving}=await import('./textureLoader')
      paving=await detailedPaving(renderer)
    }catch(error){
      renderer.domElement.dataset.paving='fallback'
      console.warn('KTX2 no disponible. Se mantienen los adoquines iniciales.',error)
      return
    }
    replacePaving(paving)
    lighting.render()
    renderer.domElement.dataset.paving='high'
  })
  const touch=matchMedia('(pointer: coarse)')
  const makePacer=()=>framePacer(touch.matches?30:60)
  let pacer=makePacer()
  touch.addEventListener('change',()=>{pacer=makePacer()})
  document.addEventListener('visibilitychange',()=>pacer.reset())
  let pauseStart:number|undefined,pausedMs=0
  // Unlike the street meshes, each offscreen resident is independently
  // hidden. Submit one skin per frame and restore visibility synchronously.
  async function prepareMarketResidents(){
    for(const [i,p] of residents.people.entries()){
      if(!p.market)continue
      await new Promise(requestAnimationFrame)
      const mesh=residents.meshes[i]
      if(!mesh || mesh.visible || !walk.feet)continue
      let work
      try{mesh.visible=true;work=compile([mesh])}
      finally{mesh.visible=false}
      await work
    }
  }
  let marketStarted=false
  let streetsStarted=false
  function tick(ms:number) {
    if(walk.paused){
      pauseStart??=ms
      pacer.reset()
      requestAnimationFrame(tick)
      return
    }
    if(pauseStart!==undefined){
      pausedMs+=ms-pauseStart
      pauseStart=undefined
    }
    const dt=document.hidden?undefined:pacer.step(ms)
    if(dt!==undefined) {
      const moved=walk.advance(dt,traffic?.vehicle)
      flocks.update(dt,threat(dt))
      // Development captures can keep the tour lively with a distant stand-in player.
      residents.update(dt,walk.feet??(import.meta.env.DEV && (window as {__residentsLive?:boolean}).__residentsLive?{x:1e4,z:1e4}:null),camera)
      traffic?.update(dt,walk.feet??null,reducedMotion.matches)
      advanceWind(dt,reducedMotion.matches)
      lighting.advance(dt)
      animate((ms-pausedMs)/1000)
      lighting.render(moved)
      // Tour presets can jump directly into a draw whose WebGPU pipeline is
      // still being compiled. Warm both streets from the walking spawn only.
      if(walk.feet&&!streetsStarted){
        streetsStarted=true
        void prepareStreet(objects=>walk.feet?compile(objects):Promise.resolve(),traffic?.carModel)
          .catch(error=>console.warn('Preparación de las calles',error))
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
        rain:rainLevel(x,z)},flocks.birds,walk.volume)
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
start().catch(error => {
  console.warn(error)
  if (!document.body.classList.contains('plaza')) status.textContent = 'Se necesita WebGL 2 o WebGPU para mostrar la escena.'
})
