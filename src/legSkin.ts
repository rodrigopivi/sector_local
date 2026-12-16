import {
  Bone, Float32BufferAttribute, MathUtils, Skeleton, SkinnedMesh, Sphere,
  Uint16BufferAttribute, Vector3, type BufferGeometry, type Material,
} from 'three/webgpu'

// Geometry is authored in knee coordinates, with the ankle below zero.
// A half-angle bone keeps the kneecap round when the lower leg folds back.
// Spread compression over a longer section behind the knee.
export function bindLeg(geometry:BufferGeometry,material:Material,thigh:Bone,shin:Bone){
  const knee=new Bone()
  knee.position.copy(shin.position)
  thigh.add(knee)
  const position=geometry.getAttribute('position')
  const indices=[],weights=[]
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)
    const back=MathUtils.smoothstep(position.getZ(i),-.04,.04)
    const radius=.06+.043*back
    const blend=MathUtils.smoothstep(Math.abs(y),0,radius)
    indices.push(0,1,2,0)
    weights.push(y>0?blend:0,1-blend,y<0?blend:0,0)
  }
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(indices,4))
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4))
  geometry.translate(0,shin.position.y,0)
  const mesh=new SkinnedMesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  thigh.add(mesh)
  thigh.updateWorldMatrix(true,true)
  mesh.bind(new Skeleton([thigh,knee,shin]))
  // The sock can swing nearly a half metre around the knee in any pose.
  mesh.boundingSphere=new Sphere(shin.position.clone(),.48)
  return knee
}
