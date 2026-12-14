import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, HemisphereLight,
  Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, SphereGeometry,
  TorusGeometry, type BufferGeometry,
} from 'three/webgpu'

// One unit = one metre. Y up, camera facing plaza-local -Z.
export function calibrationScene() {
  const scene = new Scene()
  scene.background = new Color(0x94bbd3)
  const camera = new PerspectiveCamera(44, 1, 0.05, 200)
  camera.position.set(0, 1.65, 5)
  camera.lookAt(0, 1.42, 0)
  const sunlight = new DirectionalLight(0xffe1bc, 3.4)
  sunlight.position.set(-4, 6, 4)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(1024,1024)
  sunlight.shadow.normalBias = 0.008
  scene.add(sunlight, new HemisphereLight(0xfffaff, 0xd8a984, 1.35))

  function put(shape: BufferGeometry, material: MeshStandardMaterial, x:number, y:number, z:number) {
    const mesh = new Mesh(shape, material)
    mesh.position.set(x,y,z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  const stone = new MeshStandardMaterial({color: 0xe5d4b7, roughness: 0.88})
  put(new BoxGeometry(24, 0.2, 20), stone, 0,-0.1,0)
  const arch = new TorusGeometry(1.3,0.16,16,64,Math.PI)
  const column = new CylinderGeometry(0.16,0.19,2.1,32)
  for (let i=-3; i<=3; i++) {
    put(arch,stone,i*2.6,2.1,-2)
    put(column,stone,i*2.6-1.3,1.05,-2)
  }
  const samples = [
    new MeshStandardMaterial({color: new Color().setScalar(0.18), roughness: 1}),
    stone,
    new MeshStandardMaterial({color: 0xba7240, metalness: 0.85, roughness: 0.32}),
  ]
  const sphere = new SphereGeometry(0.37,64,32)
  const base = new CylinderGeometry(0.44,0.46,0.56,64)
  samples.forEach((material, i) => {
    const x = (i-1)*1.18
    put(base,stone,x,0.28,0)
    put(sphere,material,x,0.93,0)
  })
  function frame(aspect: number) {
    camera.position.z = 5 / Math.min(1, aspect)
    camera.lookAt(0, 1.42, 0)
  }
  return {scene,camera,frame}
}
