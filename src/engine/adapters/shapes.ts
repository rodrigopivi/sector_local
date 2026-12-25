// The only place where shapes of world-builder become objects of Three.js.
// The game draws none yet. tests/mod_14.test.mjs shows that Three.js takes the arrays as they are.
import {Box3,BufferAttribute,BufferGeometry,Group,Mesh,Sphere,Vector3,type Material} from 'three/webgpu'
import type {Shapes} from 'world-builder'

/**
 * Uses the arrays as they are, without a copy. The result owns the geometry,
 * the caller owns the materials. `dispose` frees the geometry and may be
 * called twice.
 */
export function showShapes(shapes:Shapes,materialOf:(name:string)=>Material):{readonly group:Group,dispose():void} {
  const group=new Group()
  group.position.set(...shapes.origin)
  for (const m of shapes.meshes) {
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new BufferAttribute(m.position,3))
    // Four bytes for each corner, of which the last is unused: a graphics card reads steps of four.
    geometry.setAttribute('normal',new BufferAttribute(m.normal,4,true))
    geometry.setIndex(new BufferAttribute(m.index,1))
    geometry.boundingBox=new Box3().setFromArray(m.position)
    geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new Sphere(new Vector3()))
    const mesh=new Mesh(geometry,materialOf(m.material))
    mesh.name=m.material
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return {group,dispose() {
    for (const m of group.children) (m as Mesh).geometry.dispose()
    group.clear()
    group.removeFromParent()
  }}
}
