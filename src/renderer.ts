import {
  ACESFilmicToneMapping, ColorManagement, Frustum, StaticDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Box3, type Camera, type Object3D, PCFShadowMap, SRGBColorSpace,
  RendererUtils, WebGPURenderer, WebGPUCoordinateSystem, type PerspectiveCamera, type Scene,
} from 'three/webgpu'

ColorManagement.enabled = true

/** CORE_47. `antialias` smooths the canvas itself. Only a page that draws straight to it needs that. The city is drawn to a
 * texture, smoothed there and then copied, so a smoothed canvas would change no pixel and take much memory. */
export async function createRenderer(canvas: HTMLCanvasElement, antialias = false) {
  const forceWebGL = !navigator.gpu
  const renderer = new WebGPURenderer({ canvas, forceWebGL, antialias })
  // Three retries on WebGL 2 if adapter or device acquisition fails.
  try {
    await renderer.init()
  } catch (error) {
    if (forceWebGL) throw error
    // A late failure can leave the first canvas bound to a WebGPU context.
    const fresh = canvas.cloneNode(false) as HTMLCanvasElement
    canvas.replaceWith(fresh)
    const fallback = new WebGPURenderer({ canvas: fresh, forceWebGL: true, antialias })
    await fallback.init()
    return configure(fallback)
  }
  return configure(renderer)
}

function configure(renderer: WebGPURenderer) {
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  finishDraws(renderer)
  shareWaits(renderer)
  return renderer
}

type Draw={pipeline:object}
type Backend={
  isWebGPUBackend?:boolean
  draw(object:Draw,info:unknown):void
  get(key:object):{pipeline?:unknown}
  createRenderPipeline(object:Draw,promises:Promise<void>[]|null):void
}
const failures=new WeakMap<WebGPURenderer,unknown>()

// compileAsync in Three r180 shares a WebGPU pipeline before the driver has
// finished it. A draw that meets one passes undefined to setPipeline, which
// throws and abandons the frame. Finish it at once instead. Leaving the object
// out would also leave it out of the shadow maps, which are drawn once and kept.
// Any other failed draw is put aside until the frame has been closed properly.
export function finishDraws(renderer:WebGPURenderer){
  const backend=renderer.backend as unknown as Backend
  const draw=backend.draw
  backend.draw=function(object,info){
    try{
      if(backend.isWebGPUBackend && !backend.get(object.pipeline).pipeline)backend.createRenderPipeline(object,null)
      draw.call(backend,object,info)
    }catch(error){
      if(!failures.has(renderer))failures.set(renderer,error)
    }
  }
}

type Pipelines={getForRender(object:Draw,promises?:Promise<void>[]|null):object}

// CORE_31 • In Three r180, compileAsync waits only for the shader programs it
// starts itself. On WebGL 2, an object whose program another one is still
// preparing was reported ready at once, and its first draw failed. Hand it the
// same wait. Relies on renderer._pipelines.getForRender(object,promises), which
// adds a promise when it starts a program and returns a cached one silently.
// The wait always ends, after limit ms at the latest, even if the other
// object's preparation breaks. The draw then goes ahead as it did before.
export function shareWaits(renderer:WebGPURenderer,limit=10000){
  const pipelines=(renderer as unknown as {_pipelines?:Pipelines|null})._pipelines
  if((renderer.backend as unknown as Backend).isWebGPUBackend || !pipelines)return
  const getForRender=pipelines.getForRender,pending=new Map<object,Promise<void>>()
  pipelines.getForRender=function(object,promises=null){
    const before=promises?.length??0,pipeline=getForRender.call(pipelines,object,promises)
    if(!promises)return pipeline
    const started=promises.length>before?promises.at(-1):undefined
    if(started){
      const wait=new Promise<void>(resolve=>{
        const done=()=>{clearTimeout(timer);pending.delete(pipeline);resolve()}
        const timer=setTimeout(done,limit)
        started.then(done,done)
      })
      pending.set(pipeline,wait)
    }else{
      const wait=pending.get(pipeline)
      if(wait && !promises.includes(wait))promises.push(wait)
    }
    return pipeline
  }
}

// Draw one frame. If it fails, put back what Three changes on the way, so
// that the next frame starts clean, and pass the error on.
export function drawFrame(renderer:WebGPURenderer,camera:Camera,draw:()=>void){
  const state=RendererUtils.saveRendererState(renderer),mask=camera.layers.mask,xr=renderer.xr.enabled
  try{
    draw()
    if(failures.has(renderer))throw failures.get(renderer)
  }catch(error){
    RendererUtils.restoreRendererState(renderer,state)
    camera.layers.mask=mask
    renderer.xr.enabled=xr
    ;(renderer as unknown as {_currentRenderContext:unknown})._currentRenderContext=null
    throw error
  }finally{failures.delete(renderer)}
}

// CORE_49. Ends when the graphics chip has done all it was given, or after limit ms.
// The page runs some frames ahead of it, so quick frames alone prove nothing.
export async function drawnToTheEnd(renderer:WebGPURenderer,limit=20000){
  const {isWebGPUBackend,device,gl}=renderer.backend as unknown as {isWebGPUBackend?:boolean,device?:GPUDevice,gl?:WebGL2RenderingContext}
  let timer:ReturnType<typeof setTimeout>|undefined,over=false
  const late=new Promise<void>(resolve=>{timer=setTimeout(()=>{over=true;resolve()},limit)})
  try{
    if(isWebGPUBackend)await Promise.race([device?.queue.onSubmittedWorkDone(),late])
    else if(gl){
      const mark=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      if(!mark)return
      gl.flush()
      do await Promise.race([new Promise(requestAnimationFrame),late])
      while(!over&&!gl.isContextLost()&&gl.getSyncParameter(mark,gl.SYNC_STATUS)!==gl.SIGNALED)
      gl.deleteSync(mark)
    }
  }finally{clearTimeout(timer)}
}

// Three ignores every draw after the browser takes the graphics device away.
// Nothing can be drawn again without a reload, so tell the player.
export function whenLost(renderer:WebGPURenderer,tell:()=>void){
  const report=renderer.onDeviceLost
  renderer.onDeviceLost=info=>{report.call(renderer,info);tell()}
}

// Ask for every next frame, also after an error. Repeats of one error are
// logged once. stopped runs when nothing has been drawn for two seconds.
export function keepDrawing(frame:(ms:number,drawn:()=>void)=>void,stopped:()=>void){
  let since:number|undefined,told=false,last=''
  const drawn=()=>{since=undefined}
  function next(ms:number){
    try{frame(ms,drawn)}
    catch(error){
      since??=ms
      if(String(error)!==last)console.error(error)
      last=String(error)
      if(!told && ms-since>2000){told=true;stopped()}
    }
    requestAnimationFrame(next)
  }
  requestAnimationFrame(next)
}

export function displayScene(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, frame?: (aspect: number) => void, draw:()=>void=()=>renderer.render(scene,camera),
  options?:{scale:()=>number,pixelCap?:()=>number,bind:(resize:()=>void)=>void}) {
  const canvas = renderer.domElement
  const backend = renderer.coordinateSystem === WebGPUCoordinateSystem ? 'WebGPU' : 'WebGL 2'
  const resize = () => {
    const {clientWidth: w, clientHeight: h} = canvas
    if (!w || !h) return
    renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, options?.pixelCap?.()??2)*(options?.scale()??1))
    camera.aspect = w / h
    frame?.(camera.aspect)
    camera.updateProjectionMatrix()
    draw()
    canvas.dataset.backend = backend
  }
  options?.bind(resize)
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize', resize)
  resize()
  return backend
}

const mirrorBatches=new WeakMap<Camera,(object:Object3D)=>boolean>()

// During compilation the reflection is still invisible. Submit new mirror
// draws in small batches so its first view cannot monopolize one frame.
export function stageMirror(camera:Camera){
  const seen=new WeakSet<Object3D>()
  let count=0,more=false,deadline=0
  mirrorBatches.set(camera,object=>{
    if(seen.has(object))return false
    if(count && (count>=6 || performance.now()>deadline)){more=true;return false}
    if(!count)deadline=performance.now()+5
    count++
    seen.add(object)
    return true
  })
  return {
    begin(){count=0;more=false},
    pending(){return more},
    finish(){mirrorBatches.delete(camera)}
  }
}

// Three has already rejected distant spheres here. The sphere around an entire
// arcade can still reach well behind the player. Test its box in local space.
// Never hide the object globally, since a shadow or reflection can need it.
export function cullArcades(renderer:WebGPURenderer,eye:PerspectiveCamera,bounds:ReadonlyMap<Object3D,Box3>){
  const clip=new Matrix4(),frustum=new Frustum()
  // Each static bay keeps its original instance index, color and transform.
  // A draw starts at instance zero, so only trim the invisible tail.
  const bays=new Map<Object3D,Box3[]>()
  const matrix=new Matrix4()
  for(const object of bounds.keys()){
    if(!(object instanceof InstancedMesh) || object.count<2)continue
    const geometry=object.geometry
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    bays.set(object,Array.from({length:object.count},(_,i)=>{
      object.getMatrixAt(i,matrix)
      return geometry.boundingBox!.clone().applyMatrix4(matrix).expandByScalar(.01)
    }))
  }
  renderer.setRenderObjectFunction((...args)=>{
    const [object,,camera]=args
    const batch=mirrorBatches.get(camera)
    if(batch && !batch(object))return
    const box=camera===eye && bounds.get(object)
    if(box){
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(object.matrixWorld)
      frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
      if(!frustum.intersectsBox(box))return
      const row=bays.get(object)
      if(row && object instanceof InstancedMesh){
        const full=object.count
        let end=full
        while(end && !frustum.intersectsBox(row[end-1]!))end--
        if(!end)return
        if(end<full){
          object.count=end
          try{renderer.renderObject(...args)}
          finally{object.count=full}
          return
        }
      }
    }
    renderer.renderObject(...args)
  })
}

// Three r180 emits separate uniform arrays for up to 1000 transforms.
// Larger buffers use vertex attributes and share a program across batch sizes.
export function shareInstancePrograms(scene: Object3D) {
  let extraBytes = 0
  scene.traverse(mesh => {
    if (!(mesh instanceof InstancedMesh)) return
    const source = mesh.instanceMatrix
    if (source.usage !== StaticDrawUsage || source.count > 1000 || !source.count) return
    const data = new Float32Array(1001 * 16)
    data.set(source.array)
    extraBytes += data.byteLength - source.array.byteLength
    mesh.instanceMatrix = new InstancedBufferAttribute(data, 16).setUsage(source.usage)
  })
  return extraBytes
}

// Compile a small set of draws against the real pass, lights and camera.
// Three r180 submits pipeline creation synchronously, then waits for the
// driver. Restore the live layers and target before yielding to the next frame.
export function prepareDraws(renderer:WebGPURenderer,scene:Scene,camera:Camera,
  target:ReturnType<WebGPURenderer['getRenderTarget']>,objects:Object3D[]){
  const previous=renderer.getRenderTarget(),mask=camera.layers.mask
  const lights:Object3D[]=[]
  scene.traverseVisible(o=>{if('isLight' in o && o.layers.test(camera.layers))lights.push(o)})
  const restore=[...lights,...objects].map(o=>({o,mask:o.layers.mask,cull:o.frustumCulled}))
  try{
    camera.layers.set(31)
    for(const {o} of restore){o.layers.enable(31);o.frustumCulled=false}
    renderer.setRenderTarget(target)
    return renderer.compileAsync(scene,camera)
  }finally{
    renderer.setRenderTarget(previous)
    camera.layers.mask=mask
    for(const {o,mask,cull} of restore){o.layers.mask=mask;o.frustumCulled=cull}
  }
}
