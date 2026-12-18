import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,Texture} from 'three/webgpu'
import {streetBatch,coursedStone,windowGlass,facadeWriter} from '../streetFacade'
import {district,routeBase,districtFloor,gardenLevel,precinct,frontageCount,walls,type BuilderInput,type BuilderOutput} from './contracts'
import {frontages as buildFrontages} from './frontages'
import {buildChurch} from './church'
import {buildFurniture} from './furniture'
import {buildPark,parkCircuit} from './park'
import {streetLevel} from '../passageLayout'

// Indexed strips follow the moving curbs. Subdivide at every ramp and
// intersection, leaving the original wet cobbles visible at zero rise.
export function routeWalks(){
  const pos:number[]=[],indices:number[]=[]
  const {crossings,profile,section}=district
  function strip(near:number,far:number,step:number,columns:(z:number)=>number[]){
    const rows=Math.ceil((near-far)/step)
    for(let j=0;j<=rows;j++){
      const z=j===rows?far:near-(near-far)*j/rows
      const xs=columns(z)
      for(const [i,x] of xs.entries()){
        const b=pos.length/3,a=b-xs.length
        pos.push(x,routeBase(x,z)??streetLevel,z)
        if(!i||!j)continue
        for(const tri of [[a-1,a,b],[a-1,b,b-1]]){
          if(tri.some(k=>pos[k*3+1]!>section(pos[k*3+2]!).street+.00001))indices.push(...tri)
        }
      }
    }
  }
  const start=profile.blendStart,end=precinct.south
  const cuts=[end+profile.cross.Zela.walk-profile.curbRun,end+profile.cross.Zela.walk,start,start-profile.ramp,start-profile.blendLength,...crossings.flatMap(c=>
    [c.zone.z1+2,c.zone.z1,c.z,c.zone.z0+.8,c.zone.z0,c.zone.z0-2])].filter(z=>z>=end).sort((a,b)=>b-a)
  for(let i=1;i<cuts.length;i++){
    const near=cuts[i-1]!,far=cuts[i]!,mid=(near+far)/2
    const junction=crossings.find(c=>mid<=c.zone.z1&&mid>=c.zone.z0)
    const rounded=crossings.some(c=>mid<=c.zone.z1+2&&mid>=c.zone.z0-2)
    for(const left of [true,false]){
      const side=left?-1:1
      strip(near,far,rounded ? .1 : mid>start-profile.blendLength ? .5 : 2,z=>{
        const [w,l,r,e]=section(z).edges
        const curb=left?l:r,wall=left?w:e
        const limit=junction?junction.closures[left?0:1]!.at:wall
        const width=Math.abs(limit-curb)
        const xs=[curb,curb+side*profile.curbRun]
        if(rounded)for(let d=.3;d<Math.min(4,width);d+=.1)xs.push(curb+side*d)
        xs.push(limit)
        return left?xs.reverse():xs
      })
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Frontage returns already reach the cross-street closures. Only the far
// side of Zela and the west and north park boundaries need infill.
function perimeter({stone,layout}:BuilderInput){
  const {west,east,north,south,divide}=precinct
  const solids=walls.slice(frontageCount).filter(b=>
    (b.depth===1 && (b.z===south-.5 || b.z===north-.5)) || b.x===west-.5)
  const masonry=streetBatch(true),panes=streetBatch(false,true)
  const front=facadeWriter(masonry,panes,true)
  let seed=35
  for(const b of solids){
    const vertical=b.x===west-.5
    const span=vertical?b.depth:b.width
    const count=Math.ceil(span/14),w=span/count
    for(let i=0;i<count;i++){
      const u=(i+.5)*w-span/2
      front(vertical?west:b.x+u,vertical?b.z+u:b.z+.5,vertical?1:0,vertical?0:1,w,b.top+.3*(seed%3),seed++,true)
    }
  }
  // Park-facing return of the church enclosure. Recessed panels, a
  // timber gate and stone courses on the existing solid western wall.
  const length=precinct.front-north,mid=(precinct.front+north)/2
  function sideBay(z:number,h:number,width:number,height:number,offset:number,tint:number){
    masonry.box(divide-offset,h,z,-1,0,width,height,.055,tint)
  }
  for(const h of [.64,6.96,7.18])sideBay(mid,h,length,.16,.04,0xbca98f)
  for(let i=0;i<5;i++){
    const z=north+(i+.5)*length/5,gate=i===2
    const w=gate?2.7:1.58,h=gate?4.8:2.75,bottom=gate?0:1.98
    sideBay(z,bottom+h/2,w+.38,h+.4,.044,0xcbbca7)
    sideBay(z,bottom+h/2,w,h,.10,gate?0x563e30:0x423832)
    sideBay(z,bottom+h+.22,w+.69,.18,.108,0xa18e76)
    for(let k=-4;k<=4;k++)sideBay(z+w*k/10,bottom+h/2,.037,h,.16,0x292929)
    for(const t of [.2,.72])sideBay(z,bottom+t*h,w,.052,.19,0x292929)
  }
  const source=stone.clone()
  source.vertexColors=true
  const wall=masonry.mesh(coursedStone(source)),glass=panes.mesh(windowGlass())
  wall.castShadow=wall.receiveShadow=true
  wall.position.y=glass.position.y=gardenLevel-.1
  const group=new Group()
  group.add(wall,glass)
  // The passage shop ends one metre short of the first street parcel.
  // Stop 2 cm behind its end wall and below its roof so no face is shared.
  const seam=new Mesh(new BoxGeometry(.78,6.8,2),stone)
  seam.position.set(57.59,3.38,-126)
  group.add(seam)
  for(const c of layout.crossings)for(const end of c.closures){
    const backdrop=new Mesh(new BoxGeometry(1,8.1,16),stone)
    backdrop.position.set(end.at+(end.at<c.zone.x0?-6:6),4,c.z)
    group.add(backdrop)
  }
  return {group,solids:solids.map(b=>({...b,top:b.top+gardenLevel+.5}))}
}

export const districtPaths=[...district.paths,{id:'park-circuit',label:'Circuito del parque',
  samples:parkCircuit.map(([x,z])=>({x,z,width:2.5}))}]

type Navigation=Pick<BuilderOutput,'solids'|'height'|'seats'|'lights'>
let navigation:Navigation|undefined

export function buildDistrict(input:BuilderInput){
  const group=new Group()
  group.name='Calle San Francisco'
  const streets=buildFrontages(input),furniture=buildFurniture(input)
  const temple=buildChurch(input),garden=buildPark(input),edge=perimeter(input)
  const sections=[streets,furniture,temple,garden,edge]
  group.add(...sections.map(part=>part.group))
  // Movement footprints also bound the follow boom. Use crown and trunk
  // heights here without extending the low planters' horizontal footprint.
  const data={
    solids:[...streets.solids,...furniture.cameraBlockers!,
      ...temple.solids,...garden.cameraBlockers!,...edge.solids],
    height:temple.height!,
    lights:[...furniture.lights!,...garden.lights!],
    seats:garden.seats!
  }
  if(input.layout===district)navigation=data
  return {group,...data}
}

// Keep the original camera harness entry point.
export const routePreview=buildDistrict

// The game constructs the scene before walking. Geometry-only tools can
// request the same footprints without loading texture files or a renderer.
export function districtNavigation(){
  if(!navigation){
    const map=new Texture()
    buildDistrict({layout:district,stone:new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})})
  }
  return navigation!
}
export function walkingSurface(x:number,z:number){
  if(z<=precinct.south && x>=precinct.divide){
    const h=districtNavigation().height?.(x,z)
    if(h!==undefined)return h
  }
  return districtFloor(x,z)
}
