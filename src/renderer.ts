import {
  ACESFilmicToneMapping, ColorManagement, Frustum, StaticDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Box3, type Camera, type Object3D, PCFShadowMap, SRGBColorSpace,
  WebGPURenderer, WebGPUCoordinateSystem, type PerspectiveCamera, type Scene,
} from 'three/webgpu'

ColorManagement.enabled = true

export async function createRenderer(canvas: HTMLCanvasElement) {
  const forceWebGL = !navigator.gpu
  const renderer = new WebGPURenderer({ canvas, forceWebGL, antialias: true, trackTimestamp: new URLSearchParams(location.search).has('measure') })
  // Three retries on WebGL 2 if adapter or device acquisition fails.
  try {
    await renderer.init()
  } catch (error) {
    if (forceWebGL) throw error
    // A late failure can leave the first canvas bound to a WebGPU context.
    const fresh = canvas.cloneNode(false) as HTMLCanvasElement
    canvas.replaceWith(fresh)
    const fallback = new WebGPURenderer({ canvas: fresh, forceWebGL: true, antialias: true })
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
  return renderer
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
