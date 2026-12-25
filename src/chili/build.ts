// ENV_77 • The visible streets of the crossing: fronts, paving and La Marina.
//
// The bridge itself is src/bridge (DCC_18), the river src/chili/water and banks
// (ENV_78), the park and the far sides src/chili/park and far (ENV_79). Every
// house here is invented with the GEO_07 rules until there are photographs.
import {BufferAttribute,BufferGeometry,Color,Mesh,MeshStandardNodeMaterial,type MeshStandardMaterial} from 'three/webgpu'
import {attribute,positionWorld,texture,vec2} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {cutAvenue} from './avenue'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {openedVillalba} from './mode'
import {openedBolivar} from '../bolivar/mode'
import {cells,kerbRun,type Quad} from '../paving/cells'
import {cornerHouse,villalbaEnds} from '../villalba/build'
import {levelFrom} from '../villalba/plan'
import {flatEdge,avenueHeight,avenueStreet,deck,deckFromRoad,deckHeight,mouths,northEdge,northKerb,onAvenue,onDeck,road,southEdge,southKerb,deckWalls,marinaWalls,villalbaWalls} from './layout'

const facing=[...deckWalls,...marinaWalls,...villalbaWalls].filter(w=>w.kind==='houses'&&!cornerHouse(w))
export const houses=plot('chili',facing)
/** Side streets go on past their rails, so no view ends in the open. */
const ends:readonly End[]=[[-171,-577.7,-1,0,34,3],[-180.8,-577.7,1,0,34,8],[-175.9,-595,0,1,14,12],
  ...(openedBolivar?[]:[[-171.1,-532.7,-1,0,34,5],[-180.9,-532.7,1,0,34,9],[-176,-515,0,-1,14,13]] as const),
  ...(openedVillalba?[]:[[-242.3,-532.7,-1,0,34,4],[-252.1,-532.7,1,0,34,7],[-247.2,-515,0,-1,14,11]] as const)]
export function chiliBuildings(source:MeshStandardMaterial){
  return drawStreets(source,'Calle Puente Grau oeste',houses,facing,[
    {title:'Puente Grau oeste',has:s=>s==='grau',ends},
    {title:'Bajada a La Marina',has:s=>s==='marina'},
    ...(openedVillalba?[{title:'Calle Villalba',has:(s:string)=>s==='villalba',ends:openedBolivar?[]:villalbaEnds}]:[]),
  ],(x,z)=>onAvenue(x,z)&&!onDeck(x,z)?avenueHeight(x,z):road+.13,(z,x)=>z< -563&&x< -230&&x> -262?avenueStreet(x,z):road)
}

const span=(from:number,to:number,step:number)=>{
  const n=Math.ceil(Math.abs(to-from)/step)
  return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
}
const lift=.006,under=.25
/** The upper street, over the bridge. The city's cobbles reach X −150. */
export function deckPaving(){
  const s=surface(deckHeight),g=surface(()=>road)
  const [west,east]=openedVillalba?[-284,-232]:[-262,-236]
  const junctions=[[-182,-170],...(openedVillalba?[]:[[west,east]] as const)] as const
  const runs=[[deck.west-.6,west],[east,-182],[-170,deck.east]] as const
  const bends=[-441.4,-440,-439.8,-376.8,-376,-374.7,-310.4,-310,-305,-110,-190]
  for(const [from,to] of runs){
    const xs=[...new Set([...span(from,to,4),...bends.filter(x=>x>from&&x<to)])].sort((a,b)=>a-b)
    s.strip(xs.map(x=>{const k=northKerb(x),w=northEdge(x);return [[x,k],[x,k-kerbRun],[x,w-.2]]}),lift)
    s.strip(xs.map(x=>{const k=southKerb(x),w=southEdge(x);return [[x,k],[x,k+kerbRun],[x,w+.2]]}),lift)
    const west=xs.filter(x=>x<= -149)
    if(west.length>1)g.strip(west.map(x=>[[x,northKerb(x)-under],[x,southKerb(x)+under]]))
  }
  // A fan of triangles, each as a square with two corners in one place.
  const fan=(to:typeof s,ring:Quad,h=0)=>{for(let i=2;i<ring.length;i++)to.quad([ring[0]!,ring[i-1]!,ring[i]!,ring[i]!].map(p=>[p[0],p[1]]) as [number,number][],h)}
  for(const [a,b] of junctions)cells(a,b,-562,-548,deckFromRoad,(x,z)=>Math.max(northEdge(x)-z,z-southEdge(x))-.02,(ring,part)=>{
    if(part<2)fan(g,ring)
    if(part===3)fan(g,ring,-.015)
    else if(part>0)fan(s,ring,lift)
  })
  if(openedVillalba){
    for(const [x0,z0,z1] of [[west,-562,levelFrom],[-263,levelFrom,-436]] as const)cells(x0,east,z0,z1,deckFromRoad,(x,z)=>flatEdge(x,z,z1===levelFrom),(ring,part)=>{
      if(part<2)fan(g,ring)
      if(part===3)fan(g,ring,-.015)
      else if(part>0)fan(s,ring,lift)
    },true)
    if(!openedBolivar)g.quad([[-248,-437],[-238.2,-437],[-248,-394],[-238.2,-394]],-.02)
  }
  for(const m of mouths)if(!(openedBolivar&&m.side>0)){
    const [n,f]=m.side<0?[-600,northEdge(m.x)+.3]:[southEdge(m.x)-.3,-510]
    g.quad([[m.x-5.2,n],[m.x+5.2,n],[m.x-5.2,f],[m.x+5.2,f]],-.012)
  }
  return {walks:s.geometry(),road:g.geometry()}
}

export const avenuePaint={road:new Color(0x4b4a49),walk:new Color(0x99938a),grass:new Color(0x646b40),line:new Color(0xd8d5cb),edge:new Color(0xc99b2e)}
/** The ground of La Marina, cut here or in a worker. One draw. */
export function marina({pos,color,index}=cutAvenue(avenuePaint)){
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(Float32Array.from(pos),3)).setAttribute('color',new BufferAttribute(Float32Array.from(color),3))
  g.setIndex(new BufferAttribute(pos.length/3>65535?Uint32Array.from(index):Uint16Array.from(index),1))
  g.computeVertexNormals()
  const material=new MeshStandardNodeMaterial({roughness:.93})
  const p=positionWorld.xz,fine=texture(arcadeGrain,p.mul(.41)).r,wide=texture(arcadeGrain,vec2(p.x.mul(.023),p.y.mul(.023))).r
  material.colorNode=attribute('color','vec3').mul(fine.mul(.3).add(.72)).mul(wide.mul(.34).add(.86))
  const mesh=new Mesh(g,material)
  mesh.name='Avenida La Marina'
  mesh.receiveShadow=true
  return mesh
}
