import {blockOne} from './generative/architecture/block'
import {market,marketFloor,marketRoute} from './mercaderes/route'
import {opened,openedNorth,openedZela} from './jerusalen/mode'
import {openedMoran} from './moran/mode'
import {openedGrau,openedEast,mouthEast} from './grau/mode'
import {inside as inGrau,clearance as grauClearance,grauFloor} from './grau/layout'
import {openedChili,openedVillalba} from './chili/mode'
import {chiliFloor,clearance as chiliClearance,overlap as twoLevels} from './chili/layout'
import {openedAgustin,openedBolivar,openedBolognesi,openedCruzVerde,openedMarina,openedMoralWest,openedUgarteWest} from './bolivar/mode'
import {clearance as bolivarClearance,bolivarFloor,roofed} from './bolivar/layout'
import {inside as inMoran,clearance as moranClearance,moranFloor} from './moran/layout'
import {inside as inJerusalen,clearance as jerusalenClearance,jerusalenFloor} from './jerusalen/layout'
import {seam} from './mercaderes/layout'
import {linkAt,links,linkFloor} from './crossStreets/layout'
import {courtClearance,catalinaFloor,clearance as westClearance,end as westEnd} from './santaCatalina/layout'
import {stageMirror} from './renderer'
import {walkingSurface} from './sanFrancisco/route'
import {westGrade} from './elevations'
import {currentThreshold} from './traversal'
import { district, naveX, precinct } from './sanFrancisco/contracts'
import {
  DataTexture, LinearFilter, RedFormat, LineBasicNodeMaterial, LineSegments, Mesh,
  MeshStandardNodeMaterial, Vector3, type Camera, type Scene, type Matrix4, type PerspectiveCamera,
} from 'three/webgpu'
import {
  attribute, cameraPosition, float, materialColor, materialRoughness, mix,
  mx_noise_float, normalWorld, positionGeometry, positionWorld, reflector, screenUV, texture,
  uniform, uv, vec2, vec3,
} from 'three/tsl'
import {rainfall,type Shower} from './rainfall'
import { pavingVisibility } from './rainVisibility'
import plan from '../tasks/evidence/REF_01/plan.json'
import { lamps } from './gardenLayout'
import { approaches, lane, setback, shades } from './passageLayout'
import { fixtures, passageFalloff, passagePools, pathPools } from './fixtureLight'

// The surveyed fronts face the plaza origin. Use the same inward planes for
// rain trajectories and the wet material, leaving an eave margin at the walls.
export const eaves=Object.entries(plan.fronts).map(([name,points])=>{
  const [[x,z],[u,v]]=points as [[number,number],[number,number]]
  const length=Math.hypot(u-x,v-z)
  const sign=(x*v-z*u)>0?1:-1
  const nx=(z-v)*sign/length,nz=(u-x)*sign/length
  return {name,nx,nz,d:-nx*x-nz*z-(name==='Cathedral'?1.25:.82)}
})

// Signed clearance from the exterior building lines and fabric hems.
// The two side corridors overlap the lane at its ends. No opening through
// the rear wall, including the recessed closed gate.
export function passageClearance(x:number,z:number){
  if(opened&&inJerusalen(x,z))return jerusalenClearance(x,z)-.45
  if(openedMoran&&inMoran(x,z))return moranClearance(x,z)-.45
  if(openedGrau&&inGrau(x,z))return grauClearance(x,z)-.45
  if(openedChili){
    const d=chiliClearance(x,z)
    // ENV_87. Where a street meets La Marina, and on the bridge over it, the wider of the two counts.
    if(d!==undefined)return Math.max(d,openedMarina&&x<-250&&z>-420?bolivarClearance(x,z)??-9:-9)-.45
  }
  if(openedBolivar){
    const d=bolivarClearance(x,z)
    if(d!==undefined)return d-.45
  }
  if(x>=65 && x<=marketRoute.face && (x>150 || (z>=seam.north && z<=seam.south))){
    if(x<=market.taperStart)return Math.min(z-seam.north,seam.south-z)-(x<seam.x?1.25:blockOne.shelter)
    return marketClearance(market.section(x),z)
  }
  if(z<district.profile.blendStart){
    const link=linkAt(x,z)
    if(link)return link.clearance(x,z)-.45
    if(x< -20)return Math.max(westClearance(x,z),courtClearance(x,z))-.45
    if(z<precinct.south){
      const {west,east,north,front}=precinct
      return Math.min(x-west,east-x,Math.max(Math.min(naveX-x,openedGrau&&x<mouthEast?Infinity:z-north),z-front))-.45
    }
    const {edges}=district.section(z)
    let d=Math.min(x-edges[0],edges[3]-x)
    for(const c of district.crossings)d=Math.max(d,Math.min(x-c.road.x0+1,(opened&&c.id==='moral')||(openedNorth&&c.id==='ugarte')||(openedZela&&c.id==='zela')?Infinity:c.road.x1-x,z-c.zone.z0,c.zone.z1-z))
    return d-.45
  }
  if(z> -67)return -1
  let open=Math.min(z-lane.shops-.32,lane.rear-z-.32,x-lane.west+.7,lane.east+.7)
  for(const a of approaches){
    const side=Math.sign(a.inner)
    const outer=z<setback?a.outer:a.x+(z<a.z-15?.8*side:0)
    open=Math.max(open,Math.min((x-a.inner)*side-.36,(outer-x)*side-.42,1,-67-z))
  }
  if(open>0 && z<lane.rear){
    for(const t of shades){
      if(Math.abs(t.x-x)>4)continue
      open=Math.min(open,Math.hypot(x-t.x,z-t.z)-1.45)
    }
  }
  return open
}

/** Metres to the north rail of a crossing. Jerusalén has none once it is open. */
const north1=(j:typeof market.crossings[number],z:number)=>opened&&j===market.crossings[0]?Infinity:z-j.z0
/** The same to its south rail. San Juan de Dios has none once it is open. */
const south1=(j:typeof market.crossings[number],z:number)=>openedMoran&&j===market.crossings[0]?Infinity:j.z1-z
function marketClearance({north,south,junction:j,x}:ReturnType<typeof market.section>,z:number){
  // The opened corner is wider on its north side. Closed, both edges agree.
  const corner=market.crossings[0]!
  const mouth=x>corner.x1&&x<=corner.north1?Math.min(corner.north1-x,north1(corner,z),south-z):-Infinity
  const lane=Math.max(Math.min(z-north,south-z),mouth)
  return Math.max(lane,j?Math.min(x-j.x0,j.x1-x,north1(j,z),south1(j,z)):-Infinity)-(x<blockOne.crossing?blockOne.shelter:1.25)
}

/** CORE_43. Open ground that the coverage map below does not reach: every edge is [axis, dry, wet], and all edges of an area must hold.
 * Without its area here, a new street gets rain but stays dry. tests/core_43.test.mjs compares both over the whole city. */
export const openAreas:readonly (readonly (readonly ['x'|'z',number,number])[])[]=[
  [['z',-126.5,-127]],
  // South of the map, only the open streets have paving past the plaza's corner.
  ...(openedMoran?[[['x',66,74],['z',-49.5,-48.5]],[['x',64,66],['z',57,57.9]]] as const:[]),
  // The streets west of the plaza, down to La Marina, and the first steps of Bolognesi.
  ...(openedBolivar?[[['x',-66.5,-67]],[['x',-57,-58],['z',42.8,43.3]]] as const:[]),
]

/** CORE_43. Where the mirror of the wet paving lies for an eye at this place: height and rise per metre along x and z.
 * Fixed at the level of the plaza it went out at once when the camera came below it, on the way down to La Marina. */
export function mirrorPlane(x:number,z:number){
  const level=(x:number,z:number)=>(openedChili?chiliFloor(x,z):undefined)??(openedBolivar?bolivarFloor(x,z):undefined)
  const around=[[0,0],[4,0],[-4,0],[0,4],[0,-4]].map(([a,b])=>level(x+a!,z+b!)),here=around[0]
  if(here===undefined)return {y:.072,x:0,z:0}
  const rise=(a?:number,b?:number)=>{
    if(a===undefined||b===undefined)return 0
    // A kerb between the two is no slope.
    const g=(a-b)/8,much=Math.min(1,Math.max(0,(Math.abs(g)-.025)/.035))
    return g*much
  }
  return {y:here+.072,x:rise(around[1],around[2]),z:rise(around[3],around[4])}
}

// A lazy ten-centimetre coverage map avoids looping over every umbrella
// per fragment. A black border keeps texture clamping dry everywhere else.
function passageMask(){
  // Pack the extension at four columns per metre after X 173. Keep
  // the plaza's original precision within a 4096-wide texture.
  const w=3920,h=860,data=new Uint8Array(w*h)
  const east=Array.from({length:w-2400},(_,i)=>{
    const x=173+(i+.5)/4
    return x<=marketRoute.face?market.section(x):undefined
  })
  const map=new DataTexture(data,w,h,RedFormat)
  map.minFilter=map.magFilter=LinearFilter
  function* fill(){
    for(let j=2;j<h;j++){
      yield
      for(let i=0;i<w;i++){
        const z=(j+.5)/10-129
        const section=east[i-2400]
        const x=173+(i-2400+.5)/4
        const d=i<2400?passageClearance((i+.5)/10-67,z):opened&&inJerusalen(x,z)?jerusalenClearance(x,z)-.45:section?marketClearance(section,z):-1
        data[j*w+i]=Math.round(255*Math.min(1,Math.max(0,(d-.08)/.41)))
      }
    }
    map.needsUpdate=true
  }
  return {map,rows:fill()}
}

function plazaClearance(x:number,z:number){
  let distance=Infinity
  for(const edge of eaves)distance=Math.min(distance,x*edge.nx+z*edge.nz+edge.d)
  return distance
}

export function clearance(x:number,z:number){
  return Math.max(plazaClearance(x,z),passageClearance(x,z))
}

/** The ground under a drop. */
export function rainFloor(x:number,z:number){
  const open=(opened?jerusalenFloor(x,z):undefined)??(openedMoran?moranFloor(x,z):undefined)??(openedGrau?grauFloor(x,z):undefined)??(openedChili?chiliFloor(x,z):undefined)??(openedBolivar?bolivarFloor(x,z):undefined)
  return open!==undefined?open+.01:x>=seam.x && (z>=seam.north || x>150)?(marketFloor(x,z)??-.01)+.01:z< -127?(linkFloor(x,z)??catalinaFloor(x,z)??walkingSurface(x,z)??district.section(z).street)+.01:westGrade(x,z)
}

/** Every place where rain falls. Together they cover the open city. */
export function showers(){
  const list:Shower[]=[]
  const add=(x0:number,x1:number,z0:number,z1:number,often:number,falls:Shower['falls'])=>{list.push({x0,x1,z0,z1,often,falls})}
  // The farthest point of the slanted streak is just over one metre away.
  const streak=(x:number,z:number)=>passageClearance(x-.972,z+.2592)>.1
  add(-58,67,-74,60,2.5,(x,z)=>plazaClearance(x,z)>=1.2)
  add(-64,74,-127,-67,3.6,(x,z)=>{
    // Check the whole wind-slanted streak with spare clearance between samples.
    for(let j=0;j<=8;j++){
      const h=j*16.2/8
      if(passageClearance(x-h*.06,z+h*.016)<.08)return false
    }
    return true
  })
  const open=(x:number,z:number)=>passageClearance(x,z)>1.1&&streak(x,z)
  add(0,84,-484,precinct.south,.67,open)
  let west=Infinity,east=-Infinity
  for(let z=precinct.south;z<= -127;z+=.5){const {axis}=district.section(z);west=Math.min(west,axis-10.5);east=Math.max(east,axis+10.5)}
  add(west,east,precinct.south,-127,2.67,(x,z)=>Math.abs(x-district.section(z).axis)<10.5&&open(x,z))
  add(-86,-34,Math.min(westEnd,-127),Math.max(westEnd,-127),17000/52/Math.abs(westEnd+127),open)
  for(const l of links)add(l.left,l.right,l.z-5.5,l.z+5.5,1.64,open)
  const shop=(x:number,z:number)=>passageClearance(x,z)>.42&&streak(x,z)
  add(67,marketRoute.face,seam.north,seam.south,22000/(marketRoute.face-67)/(seam.south-seam.north),(x,z)=>(x>=74||z> -67)&&shop(x,z))
  for(const j of market.crossings.slice(0,3))add(j.x0,j.x1,j.z0,j.z1,850/(j.x1-j.x0)/(j.z1-j.z0),(x,z)=>Math.abs(z-j.z)>4&&shop(x,z))
  if(opened)for(const [x0,x1,z0,z1] of [[180,197,openedNorth?-200:-202,-82],[90,180,-195,-176],[197,208,-189,-177],
    ...(openedNorth?[[184,198,-324,-200],[91,184,-315,-302],[198,208,-312,-300]] as const:[]),
    ...(openedZela?[[184,200,-445,-324],[93,184,-437,-421],[200,208,-437,-421]] as const:[])] as const)
    add(x0,x1,z0,z1,3.8,(x,z)=>inJerusalen(x,z)&&jerusalenClearance(x,z)>1.1&&streak(x,z))
  if(openedMoran)for(const [x0,x1,z0,z1] of [[70,178,48,64],[177,191,-48,78],[191,208,58,65]] as const)
    add(x0,x1,z0,z1,3.8,(x,z)=>inMoran(x,z)&&moranClearance(x,z)>1.1&&streak(x,z))
  if(openedGrau)for(const [x0,x1,z0,z1] of [[3,11.5,-551,-484],[-66,-49,-574,-501],[-82,-66,-561,-550],[-49,24,-561,-550],
    ...(openedEast?[[24,188,-562,-549],[55,63,-566,-562],[188,207,-572,-445],[207,212,-563,-551]] as const:[])] as const)
    add(x0,x1,z0,z1,3.8,(x,z)=>inGrau(x,z)&&grauClearance(x,z)>1.1&&streak(x,z))
  // ENV_77. The upper street, then La Marina, dry for a little way round the bridge.
  if(openedChili)for(const [x0,x1,z0,z1,often] of [[-452,-82,-563,-547,3.4],[-262,-240,-656,-562,3],[-400,-262,-656,-565,2.2],[-400,-358,-545,-482,2.6],...(openedVillalba?[[-374,-255,-531,-476,2.6],[-280,-235,-551,-437,3]] as const:[]),
    ...(openedMarina?[[-400,-346,-482,-400,1.8],[-400,-346,-400,-320,1.8],[-420,-346,-320,-240,1.8],[-446,-366,-240,-160,1.6],[-470,-396,-160,-90,1.6],[-500,-438,-90,-20,1.8],[-515,-466,-20,90,1.8]] as const:[])] as const)add(x0,x1,z0,z1,often,(x,z)=>{
    const d=chiliClearance(x,z)
    return d!==undefined&&d>1.1&&!(z> -563&&z< -547&&twoLevels(x,z)&&z0< -563)&&!(z>0&&twoLevels(x,z))&&[.25,.5,.75,1].every(t=>passageClearance(x-.972*t,z+.2592*t)>.05)
  })
  // ENV_81. Zela west, Simón Bolívar and Villalba to Zela.
  if(openedBolivar)for(const [x0,x1,z0,z1] of [[-172,-78,-494,-482],[-182,-170,-550,-419],[-238,-182,-437,-425],[-248,-238,-437,-419],
    ...(openedUgarteWest?[[-183,-169,-419,-272],[-248,-237,-419,-297],[-169,-78,-296,-282],[-237,-183,-317,-305]] as const:[]),
    ...(openedMoralWest?[[-184,-169,-272,-150],[-248,-238,-297,-174],[-169,-78,-194,-178],[-238,-183,-196,-182],[-252,-248,-196,-185],[-165,-144,-174,-157]] as const:[]),
    ...(openedAgustin?[[-184,-172,-150,-73],[-248,-238,-174,-57],[-174,-66,-75,-56],[-238,-184,-74,-62],[-252,-248,-74,-63],[-188,-173,-73,-3],[-174,-151,-61.5,-47.5]] as const:[]),
    ...(openedCruzVerde?[[-262,-252,-74,-63],[-261,-241,-64,-30],[-272,-251,-30,0],[-278,-263,0,46]] as const:[]),
    ...(openedBolognesi?[[-173,-66,43,61],[-287,-172,48,59],[-187,-172,-3,48],[-183,-173,58,65],[-280,-267,46,65]] as const:[]),
    ...(openedMarina?[[-300,-248,-317,-302],[-357,-300,-313,-290],[-300,-252,-198,-185],[-390,-300,-212,-187],[-400,-248,-78,-63],[-455,-400,-93,-68],[-446,-411,-68,-43],[-476,-287,47,60],[-550,-476,45,60]] as const:[])] as const)
    add(x0,x1,z0,z1,3,(x,z)=>bolivarFloor(x,z)!==undefined&&!roofed(x,z)&&bolivarClearance(x,z)!>1.1&&streak(x,z))
  return list
}

function shower(clock:ReturnType<typeof elapsed>,strength:ReturnType<typeof elapsed>){
  const field=rainfall(showers(),rainFloor),geo=field.geometry
  const mat=new LineBasicNodeMaterial({transparent:true,depthWrite:false})
  const d=attribute('drop','vec4'),p=positionGeometry
  const h=p.y.sub(clock.mul(d.x).div(16)).fract().mul(16).add(d.y)
  mat.positionNode=vec3(p.x.sub(h.mul(.06)),h.add(d.w),p.z.add(h.mul(.016)))
  const distance=positionWorld.distance(cameraPosition)
  const fade=distance.smoothstep(1,3).mul(distance.smoothstep(10,30).oneMinus())
  mat.colorNode=vec3(.54,.72,1)
  mat.opacityNode=strength.mul(fade).mul(d.z.mul(-.115).add(.139)).mul(positionWorld.y.sub(d.w).smoothstep(.12,.34))
  const drops=new LineSegments(geo,mat)
  drops.name='Lluvia'
  drops.frustumCulled=false
  drops.renderOrder=4
  return {drops,field}
}

function elapsed(){return uniform(0)}

function resources(){
  const clock=elapsed(),strength=elapsed()
  const {drops,field}=shower(clock,strength),{map,rows}=passageMask()
  return {clock,strength,drops,field,mask:map,rows}
}
const frame=()=>new Promise(requestAnimationFrame)

/** Enough to let it rain at this place. The shelter map, which only wet ground needs, follows in prepare(). */
export async function prepareRain(at:{x:number,z:number}){
  const made=resources()
  while(!made.field.step(at,8))await frame()
  return made
}

export function createRain(scene:Scene,slabs:MeshStandardNodeMaterial,street:Mesh,detailed:boolean,
  view?:{camera:PerspectiveCamera,cathedralFrame:Matrix4},prepared=resources(),
  /** ENV_61. The lit cafe doorway in wet slabs, where nothing reflects the scene. */
  doorImage?:ReturnType<typeof passagePools>){
  const {clock,strength,drops,field,mask,rows}=prepared
  const wetness=elapsed()
  const surfaces:Mesh[]=[]
  scene.traverse(obj=>{if(obj instanceof Mesh&&obj.material===slabs)surfaces.push(obj)})
  let dryRoad=street.material as MeshStandardNodeMaterial
  drops.visible=false
  scene.add(drops)
  const p=positionWorld.xz
  const distance=eaves.map(edge=>p.dot(vec2(edge.nx,edge.nz)).add(edge.d).max(-100)).reduce((a,b)=>a.min(b))
  const column=p.x.min(173).add(67).mul(10).add(p.x.sub(173).max(0).mul(4))
  const coverage=texture(mask,vec2(column.div(3920),p.y.add(129).div(86))).r
  const areas=openAreas.map(edges=>edges.map(([axis,dry,wet])=>{
    const v=axis==='x'?p.x:p.y
    return float(1).mul(dry<wet?v.smoothstep(dry,wet):v.negate().smoothstep(-dry,-wet))
  }).reduce((a,b)=>a.mul(b)))
  const exposure=distance.smoothstep(0,.92).max(coverage).max(areas.reduce((a,b)=>float(1).mul(a.max(b))))
  const exposed=exposure.mul(wetness)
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
  const image=p.add(ray.xz.mul(float(3.89).sub(positionWorld.y).div(ray.y.negate().max(.2))))
  const lantern=passageFalloff(image,true).add(.68).reciprocal().mul(coverage)
  const warm=vec3(1,.59,.27).mul(fixtures).mul(exposure).mul(streaks.add(1.8).reciprocal().add(lantern))
  function makeWetRoad(){
    const wetRoad=rainStone(dryRoad)
    wetRoad.emissiveNode=warm.mul(wetness).mul(texture(dryRoad.roughnessMap!,uv()).g.oneMinus().mul(1.6)).add(dryRoad.emissiveNode??passagePools())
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
    street.material=drops.visible && !preparing?wetRoad:dryRoad
  }
  const wet=rainStone(slabs)
  const arm=texture(slabs.roughnessMap!,uv())
  const lip=arm.r.smoothstep(.66,.98)
  const patches=mx_noise_float(p.mul(.45)).mul(.25).add(.76)
  const puddle=patches.mul(.68).add(arm.g.mul(.32)).smoothstep(.69,.805).oneMinus()
  const pool=lip.mul(exposure).mul(puddle.mul(.84).add(.16))
  const film=pool.mul(wetness)
  wet.colorNode=vec3(slabs.colorNode??materialColor).mul(exposed.mul(-.39).add(1))
  wet.roughnessNode=mix(slabs.roughnessNode??materialRoughness,float(.165),pool.sqrt().mul(wetness))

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
  const ripple=strength.mul(crest).mul(age.oneMinus()).mul(near).mul(film).mul(glimmer)
  const glint=vec3(.082,.123,.17).mul(ripple)
  wet.emissiveNode=glint.add(slabs.emissiveNode??pathPools()).add(warm.mul(film))
  if(doorImage && !detailed)wet.emissiveNode=vec3(wet.emissiveNode).add(doorImage.mul(film))
  let mirrorEye:Camera|undefined,lay:((dt:number)=>void)|undefined
  if(detailed){
    const mirror=reflector({resolutionScale:.36,bounces:false})
    if(view)mirrorEye=mirror.reflector.getVirtualCamera(view.camera)
    mirror.target.rotation.x=-Math.PI/2
    mirror.target.position.y=.072
    scene.add(mirror.target)
    if(view){
      const now={y:.072,x:0,z:0},from=new Vector3(),facing=new Vector3(0,0,1),upward=new Vector3()
      lay=dt=>{
        from.setFromMatrixPosition(view.camera.matrixWorld)
        const next=mirrorPlane(from.x,from.z)
        // Glide over small changes of the street, jump with the player.
        const k=Math.abs(next.y-now.y)>1?1:1-Math.exp(-dt*6)
        for(const key of ['y','x','z'] as const)now[key]+=(next[key]-now[key])*k
        // The plane passes the height `y` under the eye and rises with the street.
        mirror.target.position.set(from.x,now.y,from.z)
        mirror.target.quaternion.setFromUnitVectors(facing,upward.set(-now.x,1,-now.z).normalize())
        mirror.target.updateMatrixWorld()
      }
    }
    const slope=texture(slabs.normalMap!,uv()).xy.sub(.5)
    const jitter=slope.mul(vec2(.16,.47)).add(vec2(0,ripple.mul(.04)))
    mirror.uvNode=screenUV.flipX().add(jitter).clamp(.001,.999)
    const sight=cameraPosition.sub(positionWorld).normalize()
    const edge=sight.dot(normalWorld).abs().oneMinus().pow(3)
    const weight=edge.mul(.67).add(.1).mul(film)
    wet.emissiveNode=glint.add(slabs.emissiveNode??pathPools()).add(mirror.rgb.mul(weight))
  }
  let preparing=false
  if(detailed && view){
    const visible=pavingVisibility(view.cathedralFrame,currentThreshold)
    const previous=scene.onBeforeRender
    // Select the material before Three builds its render list. Leave shadow
    // and mirror cameras alone, including nested renders of the same scene.
    scene.onBeforeRender=function(...args){
      previous.apply(this,args)
      if(preparing || !drops.visible || args[2]!==view.camera)return
      const material=visible(view.camera)?wet:slabs
      for(const surface of surfaces)surface.material=material
    }
  }
  function bind(active:boolean){
    drops.visible=active
    if(preparing)return
    for(const surface of surfaces)surface.material=active?wet:slabs
    street.material=active?wetRoad:dryRoad
  }
  // Drops can fall while the hidden reflection is prepared. Do not bind
  // wet ground until the complete reflected scene is available.
  async function prepare(compile?:(objects:(Mesh|LineSegments)[])=>Promise<void>){
    preparing=true
    let batch:ReturnType<typeof stageMirror>|undefined
    try{
      for(let end=performance.now()+4;!rows.next().done;)if(performance.now()>=end){await frame();end=performance.now()+4}
      if(!compile)return
      batch=mirrorEye && stageMirror(mirrorEye)
      for(const mesh of [drops,street,...surfaces]){
        do{
          await new Promise(requestAnimationFrame)
          batch?.begin()
          const previous=mesh.material,visible=mesh.visible
          let work
          try{
            mesh.visible=true
            if(mesh!==drops)mesh.material=mesh===street?wetRoad:wet
            work=compile([mesh])
          }finally{
            mesh.visible=visible
            mesh.material=previous
          }
          await work
        }while(batch?.pending())
      }
    }finally{
      batch?.finish()
      preparing=false
      bind(drops.visible)
    }
  }
  let target=0
  const eye=new Vector3()
  function enable(active:boolean,gradual=false){
    target=active?1:0
    if(!gradual)strength.value=wetness.value=target
    bind(active || wetness.value>0 || strength.value>0)
  }
  function animate(seconds:number){
    const dt=Math.min(.1,Math.max(0,seconds-clock.value))
    clock.value=seconds
    if(!drops.visible)return
    lay?.(dt)
    if(view)field.step(eye.setFromMatrixPosition(view.camera.matrixWorld),4)
    const approach=(v:number,duration:number)=>v+Math.sign(target-v)*Math.min(Math.abs(target-v),dt/duration)
    strength.value=approach(strength.value,1.2)
    if(!preparing)wetness.value=approach(wetness.value,3)
    if(!target && !wetness.value && !strength.value)bind(false)
  }
  function audible(x:number,z:number){
    // ENV_61. Under the cafe roof the rain is heard through the door.
    const room=currentThreshold({x,z})?.acoustics?.({x,z})
    if(room?.shelter){
      const street=.18+.82*Math.max(0,Math.min(1,clearance(x,Math.max(z,room.z))+.3))
      const through=.16+.62*room.door/(1+.09*((x-room.x)**2+(z-room.z)**2))
      return strength.value*(street+(through-street)*room.shelter)
    }
    return strength.value*(.18+.82*Math.max(0,Math.min(1,clearance(x,z)+.3)))
  }
  return {prepare,enable,replaceRoad,animate,audible,get amounts(){return [strength.value,wetness.value]}}
}
