// ENV_32 • Calle San Francisco from the Cathedral passage to the church and park.
//
// Plaza metres (REF_01). Y is up. The route runs toward decreasing Z. Facing
// the church, left is −X and right is +X, so the passage gate is on the left
// and the park lies left of the church. Everything here is plain data: no
// rendering, no collision objects and no scene state.
//
// Sources: REF_06 frozen map coordinates (© OpenStreetMap contributors,
// ODbL 1.0, retrieved 2026-12-17) and the existing passage anchors in
// passageLayout. Values marked provisional are estimates for ENV_33–37 to
// tune. None is a survey.
import ref from '../../tasks/evidence/REF_06/layout.json'
import { approaches, curb as curbRun, lane, streetLevel } from '../passageLayout'

export type XZ={x:number,z:number}
export type Side='left'|'right'
/** Wall and curb X positions from left to right, metres. */
export type Edges=[leftWall:number,leftCurb:number,rightCurb:number,rightWall:number]
export type CrossName='Moral'|'Ugarte'|'Zela'
export type Leg='passage-moral'|'moral-ugarte'|'ugarte-zela'

export type CrossProfile={
  /** Wall to wall across the cross street, provisional. */
  width:number,
  /** Each cross-street sidewalk, provisional. */
  walk:number,
  /** Corner curb radius, provisional. */
  radius:number,
  /** Distance from the San Francisco walls to each end closure, provisional. */
  reach:number,
}
export type Profile={
  /** Existing passage section, constant world X until blendStart. */
  start:Edges,
  /** Target section in the gate frame. Shifted with the mapped axis beyond the blend. */
  target:Edges,
  /** Z of the removed east rail, where the blend begins. */
  blendStart:number,
  /** Metres over which the section eases from start to target. */
  blendLength:number,
  /** Curb rise above the cobbles and its horizontal run, metres. */
  curbHeight:number,
  curbRun:number,
  /** Kerb ramp length at each sidewalk end, metres. */
  ramp:number,
  /** Rise per metre of travel toward the church for each leg. Unknown, 0 by default. */
  grade:Record<Leg,number>,
  cross:Record<CrossName,CrossProfile>,
  /** Planter zone on the cobbles: offset from each curb and zone width, metres. */
  planters:{offset:number,width:number,gap:number},
  /** Building depth behind each frontage, provisional. */
  depth:number,
  /** Roof height per leg and side, provisional. Used for sightline checks only. */
  roofs:Record<Leg,Record<Side,number>>,
  /** Height of the left bell tower top and the portal lintel, provisional. */
  tower:number,
  portalHeight:number,
  /** Fence opening width in front of the church, provisional. */
  fenceWidth:number,
  /** Section spacing for the published samples, metres. */
  spacing:number,
}

const [A,,C]=Object.values(ref.provisional.profilesWestToEast) as [Edges,Edges,Edges]
const eastApproach=approaches[1]

/** Default profile. A and C come from REF_06. The rest is provisional. */
export const defaultProfile:Profile={
  // The existing section must equal passageLayout's east approach.
  start:[lane.east,lane.east+2.1,eastApproach.x-2.1,eastApproach.outer],
  target:[...C],
  blendStart:-127,
  blendLength:30,
  curbHeight:.095,
  curbRun,
  ramp:1.25,
  grade:{'passage-moral':0,'moral-ugarte':0,'ugarte-zela':0},
  cross:{
    Moral:{width:9,walk:1.5,radius:2.5,reach:14},
    Ugarte:{width:9,walk:1.5,radius:2.5,reach:14},
    // The far wall is the church enclosure: 4.3 m each side of the mapped axis.
    Zela:{width:8.6,walk:1.6,radius:3,reach:14},
  },
  planters:{offset:.45,width:1.2,gap:4},
  depth:12,
  roofs:{
    'passage-moral':{left:5.5,right:7},
    'moral-ugarte':{left:8,right:8},
    'ugarte-zela':{left:7,right:10},
  },
  tower:24,
  portalHeight:4.5,
  fenceWidth:4,
  spacing:5,
}

type Way=keyof typeof ref.ways
const way=(id:Way)=>ref.ways[id].xz.map(([x,z])=>({x:x!,z:z!}))
const route=[...way('532762161'),...way('557992128').slice(1),...way('1186024101').slice(1),...way('391465236').slice(1)]
const point=(p:number[])=>({x:p[0]!,z:p[1]!})
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ease=(t:number)=>{const u=clamp(t);return u*u*(3-2*u)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function inside(p:XZ,ring:XZ[]){
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i]!,b=ring[j]!
    if((a.z>p.z)!==(b.z>p.z) && p.x<a.x+(p.z-a.z)*(b.x-a.x)/(b.z-a.z))hit=!hit
  }
  return hit
}
/** Mapped OSM axis X at a given Z. Z decreases monotonically along the route. */
export function mappedAxis(z:number){
  if(z>=route[0]!.z)return route[0]!.x
  for(let i=1;i<route.length;i++){
    const a=route[i-1]!,b=route[i]!
    if(z>=b.z)return mix(a.x,b.x,(a.z-z)/(a.z-b.z))
  }
  return route.at(-1)!.x
}
// Cross streets keep their mapped Z where they meet San Francisco.
const crossZ:Record<CrossName,number>={Moral:ref.mapped.Moral[1]!,Ugarte:ref.mapped.Ugarte[1]!,Zela:ref.mapped.Zela[1]!}
const crossWay:Record<CrossName,Way>={Moral:'23994451',Ugarte:'23798530',Zela:'110829876'}
const names:Record<CrossName,string>={Moral:'Calle Moral',Ugarte:'Calle Ugarte',Zela:'Calle Francisco de Zela'}

export type Section={
  z:number,
  edges:Edges,
  /** Cobble centre, metres. */
  axis:number,
  widths:{left:number,cobbles:number,right:number},
  /** Cobble surface height. Sidewalks sit curbHeight above it away from crossings. */
  street:number,
}
export type Station={id:string,name:string,kind:'join'|'gate'|'blend'|'crossing'|'forecourt'|'portal',x:number,z:number,distance:number}
export type Rect={x0:number,x1:number,z0:number,z1:number}
export type Corner={id:string,cross:CrossName,side:Side,near:boolean,
  building:XZ,centre:XZ,radius:number,clearance:number}
export type Crossing={id:string,cross:CrossName,name:string,z:number,zone:Rect,
  /** Carriageway between the cross-street curbs. */
  road:Rect,
  traffic:{oneway:true,direction:XZ}|null,
  corners:Corner[],closures:Closure[]}
export type Closure={id:string,axis:'x'|'z',at:number,lo:number,hi:number}
export type Frontage={id:string,leg:Leg,side:Side,from:number,to:number,
  /** Wall line sampled along the frontage, facing the street. */
  line:XZ[],
  /** Buildable footprint behind the line as a closed ring, street side first. */
  footprint:XZ[],
  roof:number}
export type PathSample={x:number,z:number,width:number}
export type Path={id:string,label:string,samples:PathSample[]}
export type Camera={id:string,label:string,position:[number,number,number],target:[number,number,number],fov:number}

export function sanFranciscoLayout(overrides:Partial<Profile>={}){
  const profile:Profile={...defaultProfile,...overrides}
  const {start,target,blendStart,blendLength}=profile
  const origin=mappedAxis(blendStart)
  // Section edges: A until the rail, then ease to C while following the map.
  function edges(z:number):Edges{
    const t=ease((blendStart-z)/blendLength)
    const shift=(mappedAxis(z)-origin)*t
    return start.map((s,i)=>mix(s,target[i]!,t)+shift) as Edges
  }
  const gateZ=ref.gameGate[1]!
  const zela=crossZ.Zela-profile.cross.Zela.width/2
  const portal=point(ref.provisional.portal),fence=point(ref.provisional.fenceOpening)
  // The forecourt begins at the fence. Zela cannot extend into it.
  if(zela<fence.z-1e-9)throw new RangeError(`Zela far wall ${zela} passes the church fence at ${fence.z}`)
  const legs:[Leg,number,number][]=[['passage-moral',blendStart,crossZ.Moral],['moral-ugarte',crossZ.Moral,crossZ.Ugarte],['ugarte-zela',crossZ.Ugarte,crossZ.Zela]]
  function legAt(z:number):Leg{
    for(const [leg,,end] of legs)if(z>=end)return leg
    return 'ugarte-zela'
  }
  // Cobble height from the accumulated grade of every leg already passed.
  function street(z:number){
    let h=streetLevel
    for(const [leg,from,to] of legs){
      const run=clamp(from-z,0,from-to)
      h+=run*profile.grade[leg]
    }
    return h
  }
  function section(z:number):Section{
    const e=edges(z)
    return {z,edges:e,axis:(e[1]+e[2])/2,widths:{left:e[1]-e[0],cobbles:e[2]-e[1],right:e[3]-e[2]},street:street(z)}
  }
  const crossings:Crossing[]=(Object.keys(crossZ) as CrossName[]).map(cross=>{
    const c=profile.cross[cross],z=crossZ[cross]
    const near=section(z+c.width/2),far=section(z-c.width/2)
    const zone={x0:Math.min(near.edges[0],far.edges[0]),x1:Math.max(near.edges[3],far.edges[3]),z0:z-c.width/2,z1:z+c.width/2}
    const road={x0:zone.x0-c.reach,x1:zone.x1+c.reach,z0:z-c.width/2+c.walk,z1:z+c.width/2-c.walk}
    // Rounded corners: building corner at wall × cross wall, curb arc centre
    // offset by the radius from both curb lines into the sidewalk.
    const corners:Corner[]=[]
    for(const [isNear,s] of [[true,near],[false,far]] as const){
      const sz=isNear?1:-1,wallZ=z+sz*c.width/2,curbZ=wallZ-sz*c.walk
      for(const side of ['left','right'] as const){
        const sx=side==='left'?-1:1
        const wallX=side==='left'?s.edges[0]:s.edges[3]
        const curbX=side==='left'?s.edges[1]:s.edges[2]
        const centre={x:curbX+sx*c.radius,z:curbZ+sz*c.radius}
        const building={x:wallX,z:wallZ}
        // Clear width at the corner: distance from the building corner to the
        // quarter arc of the curb, or to its nearer tangent point.
        const dx=building.x-centre.x,dz=building.z-centre.z
        const facing=dx*-sx>=0 && dz*-sz>=0
        const clearance=facing?Math.abs(Math.hypot(dx,dz)-c.radius):
          Math.min(Math.hypot(building.x-curbX,building.z-centre.z),Math.hypot(building.x-centre.x,building.z-curbZ))
        corners.push({id:`${cross.toLowerCase()}-${side}-${isNear?'near':'far'}`,cross,side,near:isNear,
          building,centre,radius:c.radius,clearance})
      }
    }
    // Close each arm where the playable stub ends. Zela's west arm extends
    // past the park walk so the park stays reachable along the footway.
    const west=cross==='Zela'?Math.min(zone.x0-c.reach,ref.ways['110817424'].xz.at(-1)![0]!-6):zone.x0-c.reach
    const closures:Closure[]=[
      {id:`${cross.toLowerCase()}-west`,axis:'x',at:west,lo:zone.z0,hi:zone.z1},
      {id:`${cross.toLowerCase()}-east`,axis:'x',at:zone.x1+c.reach,lo:zone.z0,hi:zone.z1},
    ]
    // Moral is the only cross street with traffic: one way toward decreasing X.
    const mapped=ref.ways[crossWay[cross]]
    const flow=cross==='Moral' && (mapped.tags as {oneway?:string}).oneway==='yes'
      ? {oneway:true as const,direction:{x:Math.sign(mapped.xz.at(-1)![0]!-mapped.xz[0]![0]!),z:0}}
      : null
    return {id:cross.toLowerCase(),cross,name:names[cross],z,zone,road:{...road,x0:Math.min(road.x0,west)},traffic:flow,corners,closures}
  })
  // Sidewalk or road at a point of the corridor, with the distance from the
  // sidewalk to the nearest road edge and the kerb ramp factor.
  type Ground={road:true}|{road:false,edge:number,rise:number}
  function classify(x:number,z:number):Ground|undefined{
    if(z>blendStart || z<zela)return undefined
    const s=section(z)
    const crossing=crossings.find(c=>z<=c.zone.z1 && z>=c.zone.z0)
    if(crossing){
      const [w,e]=crossing.closures
      if(x<w!.at || x>e!.at)return undefined
    }else if(x<s.edges[0]-1e-9 || x>s.edges[3]+1e-9)return undefined
    // San Francisco is flush with the cross streets between its curbs.
    if(x>s.edges[1] && x<s.edges[2])return {road:true}
    let edge=Math.min(Math.abs(x-s.edges[1]),Math.abs(x-s.edges[2]))
    // Ease up from the passage mouth, which stays at street level.
    let rise=clamp((blendStart-z)/profile.ramp)
    for(const c of crossings){
      const p=profile.cross[c.cross]
      for(const k of c.corners){
        const sx=k.side==='left'?-1:1,sz=k.near?1:-1
        // Keep the arc tangent to the curb line at this Z. The curb drifts
        // with the mapped axis, so the published centre (taken at the cross
        // wall) would leave a sliver between the two curb lines.
        const curbX=k.side==='left'?s.edges[1]:s.edges[2],curbZ=k.centre.z-sz*k.radius
        const cx=curbX+sx*k.radius
        // Rounded corner: between the arc centre and both curbs, outside the arc is road.
        const inside=(x-cx)*sx<=0 && (z-k.centre.z)*sz<=0 && (x-curbX)*sx>=0 && (z-curbZ)*sz>=0
        if(inside){
          const d=Math.hypot(x-cx,z-k.centre.z)
          if(d>k.radius)return {road:true}
          edge=Math.min(edge,k.radius-d)
        }
      }
      if(c!==crossing)continue
      const curbZ=z>c.z?c.zone.z1-p.walk:c.zone.z0+p.walk
      const dz=Math.abs(z-curbZ)
      if((z-curbZ)*(z>c.z?1:-1)<0)return {road:true}
      edge=Math.min(edge,dz)
      // Inside San Francisco's walls the corner carries a kerb ramp down to
      // the crossing. It flares back to full height at the building line.
      if(x>=s.edges[0] && x<=s.edges[3]){
        const wall=x<s.axis?x-s.edges[0]:s.edges[3]-x
        rise=Math.min(rise,Math.max(clamp(dz/profile.ramp),1-clamp(wall/profile.ramp)))
      }
    }
    return {road:false,edge,rise}
  }
  /**
   * Ground height on the route corridor, or undefined outside it. Sidewalks
   * rise across the curb run. Kerb ramps at each corner and at the passage
   * join bring them down to the cobbles.
   */
  function height(x:number,z:number){
    const g=classify(x,z)
    if(!g)return undefined
    const base=street(z)
    return g.road?base:base+profile.curbHeight*clamp(g.edge/profile.curbRun)*g.rise
  }

  // Stations in route order. Walking back uses the same list reversed.
  const defs:Omit<Station,'distance'>[]=[
    {id:'plaza-approach',name:'Calle San Francisco',kind:'join',x:section(eastApproach.z).axis,z:eastApproach.z},
    {id:'passage',name:'Pasaje de la Catedral',kind:'gate',x:section(gateZ).axis,z:gateZ},
    {id:'rail',name:'Calle San Francisco',kind:'blend',x:section(blendStart).axis,z:blendStart},
    {id:'blend-end',name:'Calle San Francisco',kind:'blend',x:section(blendStart-blendLength).axis,z:blendStart-blendLength},
    ...crossings.map(c=>({id:c.id,name:c.name,kind:'crossing' as const,x:section(c.z).axis,z:c.z})),
    {id:'fence',name:'Templo de San Francisco',kind:'forecourt',x:fence.x,z:fence.z},
    {id:'portal',name:'Templo de San Francisco',kind:'portal',x:portal.x,z:portal.z},
  ]

  // Published samples every profile.spacing metres plus each station.
  const sampleZ=new Set<number>()
  for(let z=blendStart;z>zela;z-=profile.spacing)sampleZ.add(+z.toFixed(3))
  for(const s of defs)if(s.z<=blendStart && s.z>=zela)sampleZ.add(s.z)
  sampleZ.add(zela)
  const sections=[...sampleZ].sort((a,b)=>b-a).map(section)

  // One route polyline from the plaza approach along the cobble axis to the
  // centre of Zela, then through the fence opening to the portal. Z decreases
  // at every vertex, and all distances are measured along it from the gate.
  const vertices:XZ[]=[defs[0]!,defs[1]!,...sections.filter(q=>q.z>=crossZ.Zela).map(q=>({x:q.axis,z:q.z})),fence,portal]
  const route:(XZ & {distance:number})[]=[]
  for(const [i,v] of vertices.entries()){
    const prev=route[i-1]
    route.push({x:v.x,z:v.z,distance:prev?prev.distance+Math.hypot(v.x-prev.x,v.z-prev.z):0})
  }
  const zero=route[1]!.distance
  for(const v of route)v.distance-=zero
  /** Distance along the route from the gate to the point at depth z. Negative toward the plaza. */
  function distance(z:number){
    const n=route.length
    let i=1
    while(i<n-1 && route[i]!.z>z)i++
    const a=route[i-1]!,b=route[i]!
    return mix(a.distance,b.distance,(a.z-z)/(a.z-b.z))
  }
  const stations:Station[]=defs.map(d=>({...d,distance:route.find(v=>v.z===d.z)!.distance}))

  // Frontages between crossings on both sides, walls facing the street.
  const frontages:Frontage[]=[]
  const bounds=[blendStart,...crossings.flatMap(c=>[c.zone.z1,c.zone.z0])]
  for(let i=0;i<legs.length;i++){
    const [leg]=legs[i]!,from=bounds[2*i]!,to=bounds[2*i+1]!
    for(const side of ['left','right'] as const){
      const sx=side==='left'?-1:1,line:XZ[]=[]
      for(let z=from;z>to;z-=profile.spacing)line.push({x:section(z).edges[side==='left'?0:3],z})
      line.push({x:section(to).edges[side==='left'?0:3],z:to})
      const footprint=[...line,...line.map(p=>({x:p.x+sx*profile.depth,z:p.z})).reverse()]
      frontages.push({id:`${leg}-${side}`,leg,side,from,to,line,footprint,roof:profile.roofs[leg][side]})
    }
  }

  // Planter zones on the cobbles, clear of crossings and the passage mouth.
  const planters:{id:string,side:Side,from:number,to:number,inner:XZ[],outer:XZ[]}[]=[]
  for(const f of frontages){
    const from=f.from-profile.planters.gap,to=f.to+profile.planters.gap
    if(from<=to)continue
    const inner:XZ[]=[],outer:XZ[]=[]
    for(let z=from;z>to;z-=profile.spacing){
      const e=section(z).edges,curbX=f.side==='left'?e[1]:e[2],sx=f.side==='left'?1:-1
      outer.push({x:curbX+sx*profile.planters.offset,z})
      inner.push({x:curbX+sx*(profile.planters.offset+profile.planters.width),z})
    }
    planters.push({id:f.id,side:f.side,from,to,inner,outer})
  }

  // Clear walking paths. Widths exclude planter zones on the cobbles.
  const pathOf=(id:string,label:string,fn:(s:Section)=>[number,number])=>({id,label,
    samples:sections.map(s=>{const [a,b]=fn(s);return {x:(a+b)/2,z:s.z,width:b-a}})})
  const reserve=profile.planters.offset+profile.planters.width
  const church={
    footprint:way('402179849'),
    portal:{...portal,facing:{x:0,z:1},height:profile.portalHeight},
    // The west annex is the left bell tower facing the church.
    tower:(()=>{const pts=way('402179849').slice(4,8);return {x:pts.reduce((a,p)=>a+p.x,0)/4,z:pts.reduce((a,p)=>a+p.z,0)/4,height:profile.tower,footprint:pts}})(),
    enclosure:way('328276997'),
    fence:{...fence,width:profile.fenceWidth},
  }
  const park={
    footprint:way('97799651'),
    access:point(ref.provisional.parkEntry),
    memorial:point(ref.nodes['4197552250'].xz[0]!),
    walks:[way('568365755'),way('110817424')],
  }
  const paths:Path[]=[
    pathOf('left-walk','Acera izquierda',s=>[s.edges[0],s.edges[1]]),
    pathOf('right-walk','Acera derecha',s=>[s.edges[2],s.edges[3]]),
    pathOf('centre','Calzada peatonal',s=>[s.edges[1]+reserve,s.edges[2]-reserve]),
    // The forecourt leaves the centre path at the Zela station and follows the route.
    {id:'forecourt',label:'Atrio',samples:route.filter(v=>v.z<=crossZ.Zela).map(v=>({x:v.x,z:v.z,width:profile.fenceWidth}))},
    // The park link branches from the forecourt at the fence opening, passes
    // north of the memorial and enters the garden at its mapped access.
    {id:'park-link',label:'Parque',samples:[{x:fence.x,z:fence.z,width:2.5},
      {x:park.memorial.x,z:fence.z-1.5,width:2.5},{x:park.access.x,z:park.access.z,width:2.5}]},
  ]

  // Provisional review cameras at 1.65 m eye height.
  const eye=1.65
  const cameras:Camera[]=[
    {id:'gate-portal',label:'Gate toward the portal and tower',position:[ref.gameGate[0]!+3,eye,gateZ],target:[portal.x,profile.portalHeight*.6,portal.z],fov:65},
    {id:'moral-corner',label:'Moral crossing from the near left corner',position:[section(crossZ.Moral).edges[1]-.8,eye,crossZ.Moral+profile.cross.Moral.width/2+2],target:[section(crossZ.Ugarte).axis,3,crossZ.Ugarte],fov:65},
    {id:'ugarte-corner',label:'Change of scale at Ugarte',position:[section(crossZ.Ugarte).edges[2]+.8,eye,crossZ.Ugarte+profile.cross.Ugarte.width/2+2],target:[portal.x,profile.portalHeight,portal.z],fov:65},
    {id:'forecourt-back',label:'Length of the street from the forecourt',position:[fence.x,eye,fence.z-2],target:[section(gateZ).axis,3,gateZ],fov:65},
    {id:'park-entry',label:'Park entrance',position:[park.access.x+3,eye,park.access.z+1],target:[(park.footprint[0]!.x+park.footprint[2]!.x)/2,1,(park.footprint[0]!.z+park.footprint[1]!.z)/2],fov:65},
  ]

  /**
   * Open space at ground level: the street corridor, any crossing road or
   * zone, the forecourt in front of the church and the park.
   */
  function open(x:number,z:number){
    if(z>blendStart && z<=eastApproach.z)return x>=start[0] && x<=start[3]
    if(classify(x,z))return true
    if(inside({x,z},church.enclosure) && !inside({x,z},church.footprint))return true
    return inside({x,z},park.footprint)
  }
  function roofAt(x:number,z:number){
    if(z<zela)return 0
    const leg=legAt(z),s=section(z)
    return profile.roofs[leg][x<s.axis?'left':'right']+s.street-streetLevel
  }
  /**
   * Geometric sightline from an eye position to a target. Walk the segment and
   * compare the ray height with the provisional roof wherever the ground is
   * built up. Returns the smallest margin in metres and where it occurs. This
   * ignores furniture, trees, eaves and the church's own massing.
   */
  function sightline(from:[number,number,number],to:[number,number,number],step=.5){
    const [x0,y0,z0]=from,[x1,y1,z1]=to
    const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/step))
    let margin=Infinity,at:XZ|undefined,blocked=0
    for(let i=1;i<n;i++){
      const t=i/n,x=mix(x0,x1,t),z=mix(z0,z1,t),y=mix(y0,y1,t)
      if(open(x,z))continue
      const m=y-roofAt(x,z)
      if(m<margin){margin=m;at={x,z}}
      if(m<0)blocked++
    }
    return {clear:blocked===0,margin,at,blockedSamples:blocked}
  }

  return {profile,stations,route,sections,section,height,distance,crossings,frontages,planters,paths,church,park,cameras,sightline,
    closures:crossings.flatMap(c=>c.closures),
    /** The leg containing a given Z, for tooling. */
    legAt,
    attribution:ref.attribution}
}
export type SanFranciscoLayout=ReturnType<typeof sanFranciscoLayout>
