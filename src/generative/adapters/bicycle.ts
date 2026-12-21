import {Mesh,type BufferGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bicycleMaterial,bicycleModel,RIG} from '../../vehicles/bicycleModel'
import {parkedBicycles,parkedBlock,type ParkedBicycle} from '../../vehicles/parking'
import {toWorld,type ResolvedScene} from '../resolve'
import {PackError} from '../validate'
import {bindFrontage,marketSite,type MarketSite} from './frontage'

function invalid(field:string):never {
  throw new PackError('bicycle','/records/bike.pilot/'+field,'Expected the measured decorative bicycle')
}

export const marketParking={parkedBicycles,parkedBlock}

function specFor(scene:ResolvedScene,site:MarketSite,parking:typeof marketParking) {
  bindFrontage(scene,site)
  const bikes=scene.records.filter(r=>r.kind==='bicycle'),b=bikes[0]
  if(!b||bikes.length!==1||b.id!=='bike.pilot'||parking.parkedBicycles.some(p=>p.id===b.id))invalid('id')
  if(b.family!=='step')invalid('frame')
  const a=scene.anchors.find(p=>p.id==='shop.pilot.stand')
  const wall=scene.anchors.find(p=>p.id==='market.north.pilot')!
  const expected=toWorld(wall,{x:-3.1,z:-2.9,yaw:1.5708})
  const t=b.transform
  if(!a||!t||a.id!==b.anchor||a.frame!=='local'||a.owner!=='shop.pilot'||a.clearanceM!==.6||
    a.x!==expected.x||a.z!==expected.z||a.yaw!==expected.yaw||
    t.x!==a.x||t.z!==a.z||t.yaw!==a.yaw||t.y!==a.y||a.ground!==a.y||a.y!==site.ground(a.x,a.z))
    invalid('anchor')
  const {paint,basket,lean,steer,rideable,stand}=b.params
  if(rideable!==false)invalid('rideable')
  if(stand!=='kickstand')invalid('stand')
  if(typeof paint!=='string'||!/^#[0-9a-f]{6}$/.test(paint))invalid('paint')
  if(typeof lean!=='number'||!(Math.abs(lean)<=.3))invalid('lean')
  if(typeof steer!=='number'||!(Math.abs(steer)<=.6))invalid('steer')
  if(basket!=='wire'&&basket!=='none')invalid('basket')
  // Main plaza asset family only. Never append this spec to the ride registry.
  const spec:ParkedBicycle={id:b.id,plaza:'main',x:t.x,z:t.z,yaw:t.yaw,frame:b.family,stand,lean,steer,
    paint:parseInt(paint.slice(1),16),basket:basket==='none'?null:basket,crank:.9,wheel:0}
  return {spec,y:a.y}
}

function lowest(g:BufferGeometry){
  const p=g.getAttribute('position')
  let i=0
  for(let j=1;j<p.count;j++)if(p.getY(j)<p.getY(i))i=j
  return {y:p.getY(i),z:p.getZ(i)}
}

/** Bake the shared articulated model once. Steering around the inclined fork
 * lifts the front tyre slightly. Pitch about X to seat both tyre rings, then
 * adjust the deployed stand length about its upper end. */
function bake(spec:ParkedBicycle,material:ReturnType<typeof bicycleMaterial>){
  const {parts,pose}=bicycleModel(spec,material)
  const folded=parts.stand.geometry
  pose({...spec,stand:true})
  // For a right lean, put the support on that side of the chainstay.
  // Turn around the attachment plane instead of reflecting triangle winding.
  if(spec.lean>0){
    const leg=parts.stand.geometry
    leg.computeBoundingBox()
    const pivot=leg.boundingBox!.min.z+leg.boundingBox!.max.z-RIG.stand.foot[2]
    leg.rotateY(Math.PI).translate(0,0,2*pivot)
  }
  const meshes=Object.values(parts)
  const geometries=meshes.map(m=>m.geometry.clone().applyMatrix4(m.matrix))
  for(const g of new Set([folded,...meshes.map(m=>m.geometry)]))g.dispose()
  const front=geometries[meshes.indexOf(parts.frontWheel)]!
  const rear=geometries[meshes.indexOf(parts.rearWheel)]!
  const stand=geometries[meshes.indexOf(parts.stand)]!
  // A second pass handles a different tyre vertex becoming lowest.
  for(let i=0;i<2;i++){
    const f=lowest(front),r=lowest(rear)
    const pitch=Math.atan2(r.y-f.y,r.z-f.z)
    for(const g of geometries)g.rotateX(pitch)
  }
  const lift=-lowest(rear).y
  for(const g of geometries)g.translate(0,lift,0)
  stand.computeBoundingBox()
  const {min:{y:bottom},max:{y:top}}=stand.boundingBox!
  stand.translate(0,-top,0).scale(1,top/(top-bottom),1).translate(0,top,0)
  const geometry=mergeGeometries(geometries)
  for(const g of geometries)g.dispose()
  return geometry
}

/** GEN_12 owns insertion and removal of the single block. Supply the shared
 * bicycle material when available. Disposal never releases a borrowed material. */
export function pilotBicycle(scene:ResolvedScene,shared?:ReturnType<typeof bicycleMaterial>,
  site:MarketSite=marketSite,parking=marketParking){
  const {spec,y}=specFor(scene,site,parking)
  const material=shared??bicycleMaterial()
  const geometry=bake(spec,material)
  const mesh=new Mesh(geometry,material)
  mesh.name=spec.id
  mesh.castShadow=mesh.receiveShadow=true
  mesh.position.set(spec.x,y,spec.z)
  mesh.rotation.y=spec.yaw
  const block=parking.parkedBlock(spec)
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox!
  // Include the turned grips and basket, retaining the stock minimum envelope.
  block.w=Math.max(block.w,-min.x,max.x)
  block.d=Math.max(block.d,-min.z,max.z)
  block.top=y+max.y
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    mesh.removeFromParent()
    geometry.dispose()
    if(!shared)material.dispose()
  }
  return {id:spec.id,rideable:false as const,mesh,block,dispose}
}
