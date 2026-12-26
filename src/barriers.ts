import {market,marketRoute} from './mercaderes/route'
import {westGrade} from './elevations'
import { district } from './sanFrancisco/contracts'
import {closures as jerusalenClosures} from './jerusalen/layout'
import {closures as moranClosures,thomas} from './moran/layout'
import {closures as grauClosures} from './grau/layout'
import {closures as chiliClosures} from './chili/layout'
import {closures as bolivarClosures} from './bolivar/layout'
import {closures as dataClosures,opened} from './dataStreets/layout'
import {
  BoxGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4,
  MeshStandardMaterial, Vector3, type BufferGeometry,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Street mouths behind the four corners, in plaza metres. Each row describes
// the axis normal to the rail, its coordinate and the two ends along the rail.
export const exits=[
  ...marketRoute.closures.filter(e=>!market.crossings[0]!.returns.some(r=>r===e)),{axis:'z',at:64,lo:-56,hi:-44.3},
  thomas,...moranClosures,
  ...jerusalenClosures,...grauClosures.filter(e=>e.id!=='puente-grau-west'),...chiliClosures.filter(e=>e.id!=='bolivar-south'&&e.id!=='villalba-zela'),...bolivarClosures.filter(c=>!opened(c)),...dataClosures,
] as const
const footDepth=.72

// Sweep the full proposed step against the footprint including the feet.
// Return the first safe fraction even for a step longer than a whole street.
type Point=Pick<Vector3,'x'|'z'>
export function barrierLimit(start:Point,end:Point,radius=.32){
  let limit=1
  for(const {axis,at,lo,hi} of exits){
    const along=axis==='x'?'z':'x'
    const margin=footDepth/2+radius
    let enter=0,leave=1
    for(const [key,min,max] of [[axis,at-margin,at+margin],[along,lo-radius,hi+radius]] as const){
      const delta=end[key]-start[key]
      if(!delta){
        if(start[key]<=min||start[key]>=max)leave=-1
        continue
      }
      const a=(min-start[key])/delta,b=(max-start[key])/delta
      enter=Math.max(enter,Math.min(a,b))
      leave=Math.min(leave,Math.max(a,b))
    }
    if(enter<leave)limit=Math.min(limit,Math.max(0,enter-1e-6))
  }
  return limit
}

export function roadBarriers(){
  const parts:BufferGeometry[]=[]
  const white=0xefece1,red=0xbc2c1c,steel=0x676c70
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,shear=0){
    const g=new BoxGeometry(w,h,d)
    if(shear)g.applyMatrix4(new Matrix4().makeShear(0,0,shear,0,0,0))
    g.translate(x,y,z)
    const rgb=new Float32Array(g.attributes.position!.count*3)
    const color=new Color(tint)
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(g)
  }
  // Portable two-metre panels, painted on both faces with weighted feet.
  for(const s of [-1,1]){
    const x=s*.81
    box(x,.066,0,.32,.146,footDepth,0x303031)
    box(x,.166,0,.22,.058,.52,steel)
    box(x,.65,0,.064,1.03,.066,steel)
    box(x,1.17,0,.099,.085,.099,0xf2a72b)
  }
  box(0,.45,0,1.96,.085,.092,white)
  box(0,.94,0,1.98,.26,.095,white)
  for(let i=-2;i<=2;i++)box(.37*i,.94,0,.177,.27,.101,red,-.56)
  const panel=mergeGeometries(parts)
  const finish=new MeshStandardMaterial({vertexColors:true,roughness:.62})
  const root=new Group()
  root.name='Barreras'
  for(const exit of exits){
    const {axis,at,lo,hi}=exit
    // Keep the map boundary for walkers. Leave the westbound lane open
    // between the two banks of panels where Moral meets Jerusalén.
    const moral='id' in exit && exit.id==='san-jose'?district.crossings.find(c=>c.id==='moral'):undefined
    const spans=moral?[[lo,moral.road.z0+.5],[moral.road.z0+3.1,hi]] as const:[[lo,hi]] as const
    const panels=spans.flatMap(([start,end])=>{
      const n=Math.ceil((end-start)/2.25),pitch=(end-start)/n
      return Array.from({length:n},(_,i)=>({mid:start+(i+.5)*pitch,pitch}))
    })
    const count=panels.length
    const run=new InstancedMesh(panel,finish,count)
    for(let i=0;i<count;i++){
      const {mid,pitch}=panels[i]!
      const matrix=new Matrix4().makeRotationY(axis==='x'?Math.PI/2:0)
      matrix.scale(new Vector3(pitch/2,1,1))
      const x=axis==='x'?at:mid,z=axis==='x'?mid:at
      matrix.setPosition(x,'level' in exit?exit.level(x,z)+.01:z< -127?district.section(z).street+.01+westGrade(x,z):westGrade(x,z),z)
      run.setMatrixAt(i,matrix)
    }
    run.receiveShadow=run.castShadow=true
    root.add(run)
  }
  return root
}
