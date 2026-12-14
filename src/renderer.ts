import {
  ACESFilmicToneMapping, ColorManagement, PCFShadowMap, SRGBColorSpace,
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
