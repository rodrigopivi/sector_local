import {
  BufferGeometry, Float32BufferAttribute, LineBasicNodeMaterial, LineSegments, Mesh,
  MeshStandardNodeMaterial, type Scene, type Matrix4, type PerspectiveCamera,
} from 'three/webgpu'
import {
  attribute, cameraPosition, float, materialColor, materialRoughness, mix,
  mx_noise_float, normalWorld, positionGeometry, positionWorld, reflector, screenUV, texture,
  uniform, uv, vec2, vec3,
} from 'three/tsl'
import { pavingVisibility } from './rainVisibility'
import plan from '../tasks/evidence/REF_01/plan.json'
import { lamps } from './gardenLayout'
import { fixtures, pathPools } from './fixtureLight'

// The surveyed fronts face the plaza origin. Use the same inward planes for
// rain trajectories and the wet material, leaving an eave margin at the walls.
export const eaves=Object.entries(plan.fronts).map(([name,points])=>{
  const [[x,z],[u,v]]=points as [[number,number],[number,number]]
  const length=Math.hypot(u-x,v-z)
  const sign=(x*v-z*u)>0?1:-1
  const nx=(z-v)*sign/length,nz=(u-x)*sign/length
  return {name,nx,nz,d:-nx*x-nz*z-(name==='Cathedral'?1.25:.82)}
})

export function clearance(x:number,z:number){
  let distance=Infinity
  for(const edge of eaves)distance=Math.min(distance,x*edge.nx+z*edge.nz+edge.d)
  return distance
}

// Seed each pair of endpoints once. Both move at the same terminal velocity,
// so recycling a drop cannot stretch it across the scene.
function shower(clock:ReturnType<typeof elapsed>){
  let seed=417
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const positions:number[]=[],params:number[]=[]
  for(let i=0;i<42000;i++){
    const x=random()*125-58,z=random()*134-74
    if(clearance(x,z)<1.2)continue
    const phase=random(),speed=5.7+random()*2.2,length=.062+random()*.135
    for(const tip of [0,1]){
      positions.push(x,phase,z)
      params.push(speed,tip*length,tip)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('drop',new Float32BufferAttribute(params,3))
  const mat=new LineBasicNodeMaterial({transparent:true,depthWrite:false})
  const d=attribute('drop','vec3'),p=positionGeometry
  const h=p.y.sub(clock.mul(d.x).div(16)).fract().mul(16).add(d.y)
  mat.positionNode=vec3(p.x.sub(h.mul(.06)),h,p.z.add(h.mul(.016)))
  const distance=positionWorld.distance(cameraPosition)
  const fade=distance.smoothstep(1,3).mul(distance.smoothstep(10,30).oneMinus())
  mat.colorNode=vec3(.54,.72,1)
  mat.opacityNode=fade.mul(d.z.mul(-.115).add(.139)).mul(positionWorld.y.smoothstep(.12,.34))
  const drops=new LineSegments(geo,mat)
  drops.name='Lluvia'
  drops.frustumCulled=false
  drops.renderOrder=4
  return drops
}

function elapsed(){return uniform(0)}

export function createRain(scene:Scene,slabs:MeshStandardNodeMaterial,street:Mesh,detailed:boolean,
  view?:{camera:PerspectiveCamera,cathedralFrame:Matrix4}){
  const clock=elapsed()
  const surfaces:Mesh[]=[]
  scene.traverse(obj=>{if(obj instanceof Mesh&&obj.material===slabs)surfaces.push(obj)})
  let dryRoad=street.material as MeshStandardNodeMaterial
  const drops=shower(clock)
  drops.visible=false
  scene.add(drops)
  const p=positionWorld.xz
  const distance=eaves.map(edge=>p.dot(vec2(edge.nx,edge.nz)).add(edge.d).max(-100)).reduce((a,b)=>a.min(b))
  const exposed=distance.smoothstep(0,.92)
  // In r180 a node material clone omits the standard material texture slots.
  function rainStone(source:MeshStandardNodeMaterial){
    const mat=new MeshStandardNodeMaterial({map:source.map,normalMap:source.normalMap,
      aoMap:source.aoMap,roughnessMap:source.roughnessMap})
    mat.normalScale.copy(source.normalScale)
    return mat
  }
  // A blurred virtual image of the nearest lamp in each row. Use this on
  // cobbles and on devices without the extra planar reflection pass.
  const ray=positionWorld.sub(cameraPosition)
  const reflected=p.add(ray.xz.mul(float(4.15).sub(positionWorld.y).div(ray.y.negate().max(.2))))
  const streaks=lamps.filter(([x,z])=>x>0&&z>0).map(([x,z])=>{
    const delta=reflected.abs().sub(vec2(x,z))
    return delta.dot(delta)
  }).reduce((a,b)=>a.min(b))
  const warm=vec3(1,.59,.27).mul(fixtures).mul(exposed).mul(streaks.add(1.8).reciprocal())
  function makeWetRoad(){
    const wetRoad=rainStone(dryRoad)
    wetRoad.emissiveNode=warm.mul(texture(dryRoad.roughnessMap!,uv()).g.oneMinus().mul(1.6))
    wetRoad.colorNode=vec3(dryRoad.colorNode??materialColor).mul(exposed.mul(-.32).add(1))
    wetRoad.roughnessNode=mix(dryRoad.roughnessNode??materialRoughness,float(.39),exposed)
    return wetRoad
  }
  let wetRoad=makeWetRoad()
  function replaceRoad(next:MeshStandardNodeMaterial){
    wetRoad.dispose()
    dryRoad.dispose()
    dryRoad=next
    wetRoad=makeWetRoad()
    street.material=drops.visible?wetRoad:dryRoad
  }
  const wet=rainStone(slabs)
  const arm=texture(slabs.roughnessMap!,uv())
  const lip=arm.r.smoothstep(.66,.98)
  const patches=mx_noise_float(p.mul(.45)).mul(.25).add(.76)
  const puddle=patches.mul(.68).add(arm.g.mul(.32)).smoothstep(.69,.805).oneMinus()
  const film=lip.mul(exposed).mul(puddle.mul(.84).add(.16))
  wet.colorNode=vec3(slabs.colorNode??materialColor).mul(exposed.mul(-.39).add(1))
  wet.roughnessNode=mix(slabs.roughnessNode??materialRoughness,float(.165),film.sqrt())

  // A staggered field of small impact rings with independent phases. Each
  // dies out before its radius reaches the edge of its cell.
  const cell=p.mul(1.67)
  const hash=cell.floor().dot(vec2(41.3,73.9)).sin().mul(846.9).fract()
  const origin=vec2(hash,hash.mul(17.1).fract()).mul(.46).add(.27)
  const displacement=cell.fract().sub(origin)
  const radius=displacement.length()
  const age=clock.mul(hash.mul(.86).add(.76)).add(hash.mul(28)).fract()
  const front=radius.sub(age.mul(.255))
  const crest=front.abs().smoothstep(0,.024).oneMinus()
    .add(front.add(.044).abs().smoothstep(0,.019).oneMinus().mul(.36))
  const glancing=displacement.dot(ray.xz.normalize()).abs().div(radius.max(.01))
  const glimmer=glancing.mul(.74).add(.26).mul(hash.smoothstep(.16,.62))
  const near=positionWorld.distance(cameraPosition).smoothstep(3,13).oneMinus()
  const ripple=crest.mul(age.oneMinus()).mul(near).mul(film).mul(glimmer)
  const glint=vec3(.082,.123,.17).mul(ripple)
  wet.emissiveNode=pathPools().add(glint).add(warm.mul(film))
  if(detailed){
    const mirror=reflector({resolutionScale:.36,bounces:false})
    mirror.target.rotation.x=-Math.PI/2
    mirror.target.position.y=.072
    scene.add(mirror.target)
    const slope=texture(slabs.normalMap!,uv()).xy.sub(.5)
    const jitter=slope.mul(vec2(.16,.47)).add(vec2(0,ripple.mul(.04)))
    mirror.uvNode=screenUV.flipX().add(jitter).clamp(.001,.999)
    const view=cameraPosition.sub(positionWorld).normalize()
    const edge=view.dot(normalWorld).abs().oneMinus().pow(3)
    const weight=edge.mul(.67).add(.1).mul(film)
    wet.emissiveNode=pathPools().add(glint).add(mirror.rgb.mul(weight))
  }
  if(detailed && view){
    const visible=pavingVisibility(view.cathedralFrame)
    const previous=scene.onBeforeRender
    // Select the material before Three builds its render list. Leave shadow
    // and mirror cameras alone, including nested renders of the same scene.
    scene.onBeforeRender=function(...args){
      previous.apply(this,args)
      if(!drops.visible || args[2]!==view.camera)return
      const material=visible(view.camera)?wet:slabs
      for(const surface of surfaces)surface.material=material
    }
  }
  function enable(active:boolean){
    drops.visible=active
    for(const surface of surfaces)surface.material=active?wet:slabs
    street.material=active?wetRoad:dryRoad
  }
  return {enable,replaceRoad,animate(seconds:number){clock.value=seconds}}
}
