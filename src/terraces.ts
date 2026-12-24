import {grade,gradeStart,gradeEnd} from './crossStreets/layout'
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,PlaneGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {openedAgustin,openedBolognesi} from './bolivar/mode'
import {apron,atrium,atriumInset,atriumLift,basilicaSteps,lowerSteps,zelaRise,eastHeight,laneOffset,noses,passageGrade,passageOffset,westGrade} from './elevations'
import {approaches,lane,laneHeight,laneRamp,streetLevel} from './passageLayout'
import {openedGrau} from './grau/mode'
import {district,precinct,naveX} from './sanFrancisco/contracts'

// World-space slab UVs are assigned by plaza.pavedSurface after assembly.
function grid(xs:number[],zs:number[],height:(x:number,z:number)=>number){
  const g=new PlaneGeometry(1,1,xs.length-1,zs.length-1)
  const p=g.getAttribute('position')
  zs.forEach((z,j)=>xs.forEach((x,i)=>p.setXYZ(j*xs.length+i,x,height(x,z),z)))
  g.computeVertexNormals()
  return g
}
function slab(left:number,right:number,back:number,front:number,top:number,depth:number){
  return new BoxGeometry(right-left,depth,front-back).translate((left+right)/2,top-depth/2,(back+front)/2)
}
export function cathedralPaving(){
  // The corner pedestals end on the riser of the fourth step and on the sides of the sixth.
  // Those faces draw back 2 cm, behind the pedestals (ENV_89).
  const tuck=(i:number,step:number)=>i===step?.02:0
  const parts:BufferGeometry[]=[...basilicaSteps,...lowerSteps].map(({left,right,back,front,top},i)=>
    slab(left+tuck(i,5),right-tuck(i,5),back,front-tuck(i,3),top,top<.3?.27:apron.rise+.016))
  // Split the two ramp corners on the crease of the approach.
  const east=grid([45,47.4,50.6],[0,3,12,15],eastHeight)
  east.setIndex([0,3,1,3,4,1,1,4,2,4,5,2,3,6,4,6,7,4,4,7,5,7,8,5,6,9,7,9,10,7,7,10,11,7,11,8])
  east.computeVertexNormals()
  parts.push(east)
  return mergeGeometries(parts)
}

export function passagePaving(){
  const {start,end,centre,half}=passageGrade
  // Past both passage gates the streets keep their own cobbles and
  // sidewalks through the mouth (ENV_41, ENV_89).
  const xs=[lane.west,start,end,lane.east]
  const low=centre-half,high=centre+half
  const flank=(x:number,z:number)=>laneHeight(z)+laneOffset(x)
  const parts:BufferGeometry[]=[
    grid(xs,[lane.shops-laneRamp,lane.shops,low],flank),
    grid(xs,[high,lane.rear,lane.rear+laneRamp],flank),
  ]
  // Split at each riser. Each side skirt spans the difference between
  // the horizontal tread and the sloping paving at its edge.
  const cuts=[xs[0]!,start,...noses,end,xs[3]!]
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1]!,b=cuts[i]!,h=lane.level+passageOffset((a+b)/2,centre)
    parts.push(slab(a,b,low,high,h,.23))
    if(a<start||b>end)continue
    for(const z of [low,high]){
      const lip=new BoxGeometry(b-a,.24,.075)
      const pos=lip.getAttribute('position')
      for(let j=0;j<pos.count;j++){
        const x=pos.getX(j)<0?a:b
        pos.setXYZ(j,x,pos.getY(j)+lane.level+laneOffset(x)-.095,z+pos.getZ(j))
      }
      lip.computeVertexNormals()
      parts.push(lip)
    }
  }
  return mergeGeometries(parts)
}

export function cobbles(){
  // Bury the underlying road below both stepped runs. The flank
  // slabs tie back into the cobbles at the shop and rear wall lines.
  const west=openedAgustin?[-66.5,-66]:[]
  const xs=[-150,...west,gradeStart,passageGrade.start-1,passageGrade.start,passageGrade.end,passageGrade.end+1,gradeEnd,74,150]
  // Puente Grau lies past the old end (ENV_75).
  const zs=[openedGrau?-630:-550,...district.crossings.map(c=>c.z).reverse(),-160,district.profile.blendStart,lane.shops,-123,-118,lane.rear,lane.rear+1.2,-74,-72,-56.2,...(openedAgustin?[30,36]:[]),150]
  // San Agustín falls towards the river. Its own ground begins at X −66.
  const road=grid(xs,zs,(x,z)=>openedAgustin&&x<-66&&z>=-74&&(z<=30||openedBolognesi)?-.8:z<=district.profile.blendStart
    ?district.section(z).street+(z<district.profile.blendStart?grade(x):laneOffset(x)):streetLevel+westGrade(x,z)-(z>=-123&&z<=-118&&x>=passageGrade.start&&x<=passageGrade.end?.21:0))
  // Cut precisely the rectangle replaced by the Mercaderes slabs.
  const cell=(zs.indexOf(-72)*(xs.length-1)+xs.indexOf(74))*6
  const indices=Array.from(road.index!.array)
  indices.splice(cell,6)
  road.setIndex(indices)
  const p=road.getAttribute('position'),uv=road.getAttribute('uv')
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+150)/2,(150-p.getZ(i))/2)
  return road
}

export function parkPaving(){
  const {west,north,divide,south,east,front}=precinct
  const base=district.section(south).street+.004
  const parts:BufferGeometry[]=[]
  // The garden is level up to the foot of the flight (ENV_42: no ramp).
  parts.push(grid([west,divide],[north,south],()=>base))
  // Zela climbs to the east. Its high end buries the lower courses.
  const eastEnd=district.crossings[2]!.closures[1]!.at
  const zela=grid([east-13,east,eastEnd],[south,south+1.4,south+4.4],
    (x,z)=>base+zelaRise(east-x,z-south))
  zela.setIndex([0,3,1,3,4,1,1,4,2,4,5,2,3,6,4,6,7,4,4,7,5,7,8,5])
  zela.computeVertexNormals()
  parts.push(zela)
  // Below its high end, Zela's walk continues level over the lowest courses.
  parts.push(grid([east-13,east],[south-atriumInset,south],x=>base+zelaRise(east-x,0)))
  // Seven courses wrap the atrium along Zela and the whole garden side.
  const edge=south-atriumInset
  // The last course is the paving at the foot of the flight.
  for(let i=0;i<=atrium.count;i++){
    const run=i*atrium.going
    parts.push(slab(divide-run,east,front,edge+run,base+atriumLift-atrium.rise*i,atrium.rise+.012))
    // The platform and flight continue along the nave to the north wall (ENV_45).
    parts.push(slab(divide-run,naveX+.4,north-.5,front,base+atriumLift-atrium.rise*i,atrium.rise+.012))
  }
  return mergeGeometries(parts)
}
