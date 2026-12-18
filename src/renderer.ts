import {
  ACESFilmicToneMapping, ColorManagement, Frustum, StaticDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Box3, type Object3D, PCFShadowMap, SRGBColorSpace,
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

export function displayScene(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, frame?: (aspect: number) => void, draw:()=>void=()=>renderer.render(scene,camera)) {
  const canvas = renderer.domElement
  const backend = renderer.coordinateSystem === WebGPUCoordinateSystem ? 'WebGPU' : 'WebGL 2'
  const resize = () => {
    const {clientWidth: w, clientHeight: h} = canvas
    if (!w || !h) return
    renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, 2))
    camera.aspect = w / h
    frame?.(camera.aspect)
    camera.updateProjectionMatrix()
    draw()
    canvas.dataset.backend = backend
  }
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize', resize)
  resize()
  return backend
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
