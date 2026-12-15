import {
  ACESFilmicToneMapping, ColorManagement, Frustum, Matrix4, type Box3, type Object3D, PCFShadowMap, SRGBColorSpace,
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
  renderer.setRenderObjectFunction((...args)=>{
    const [object,,camera]=args
    const box=camera===eye && bounds.get(object)
    if(box){
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(object.matrixWorld)
      frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
      if(!frustum.intersectsBox(box))return
    }
    renderer.renderObject(...args)
  })
}
