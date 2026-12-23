// ENV_77 • The visible streets of the crossing: fronts, paving and La Marina.
//
// The bridge itself is src/bridge (DCC_18), the river src/chili/water and banks
// (ENV_78), the park and the far sides src/chili/park and far (ENV_79). Every
// house here is invented with the GEO_07 rules until there are photographs.
import {BufferGeometry,Color,Float32BufferAttribute,Mesh,MeshStandardNodeMaterial,type MeshStandardMaterial} from 'three/webgpu'
import {attribute,positionWorld,texture,vec2} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {drawStreets,plot,surface,type End} from '../jerusalen/street'
import {openedVillalba} from './mode'
import {openedBolivar,openedBolognesi,openedMarina} from '../bolivar/mode'
import {along as alongWay,half as wayHalf} from '../marina/plan'
import {cornerHouse,villalbaEnds} from '../villalba/build'
import {levelFrom} from '../villalba/plan'
import {flatEdge,loopEdge,mouthOfLoop,villalbaWalls,avenueFromRoad,avenueHeight,avenueStreet,deck,deckFromRoad,deckHeight,deckWalls,lines,marinaWalls,mouths,near,northEdge,northKerb,onAvenue,onDeck,road,southEdge,southEnd,southKerb,widths,type Line} from './layout'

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
const kerbRun=.14,lift=.006,under=.25
type XZ=readonly [number,number]
type Quad=readonly XZ[]
/** Keep the part of a ring where the value is above (or below) a level. */
function clip(ring:Quad,value:(p:XZ)=>number,above:boolean){
  const out:XZ[]=[],values=ring.map(p=>above?value(p):-value(p))
  if(values.every(v=>v>=0))return ring
  if(values.every(v=>v<0))return out
  ring.forEach((p,i)=>{
    const j=(i+1)%ring.length,q=ring[j]!,u=values[i]!,v=values[j]!
    if(u>=0)out.push(p)
    if((u<0)!==(v<0)){
      // Always from the same end, so two neighbours cut their shared edge alike.
      const first=p[0]<q[0]||(p[0]===q[0]&&p[1]<q[1]),[a,b,f,g]=first?[p,q,u,v]:[q,p,v,u],t=f/(f-g)
      out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
    }
  })
  return out
}
/** One-metre squares, cut along the kerbs and the limit of the open ground: road, kerb and what lies behind it. */
export function cells(x0:number,x1:number,z0:number,z1:number,from:(x:number,z:number)=>number,limit:(x:number,z:number)=>number,draw:(ring:Quad,part:0|1|2|3)=>void,/** `limit` is a distance: whole squares beyond it need no closer look. */quick=false){
  function cell(x:number,z:number,size:number){
    const square:Quad=[[x,z],[x+size,z],[x+size,z+size],[x,z+size]],d=(p:XZ)=>from(p[0],p[1]),at=square.map(d)
    // Where two kerbs meet, one square is too coarse.
    if(size>.13&&Math.min(...at)<kerbRun+.1&&Math.max(...at)>-.1&&Math.abs(d([x+size/2,z+size/2])-at.reduce((a,b)=>a+b)/4)>.03){
      for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]] as const)cell(x+i*size/2,z+j*size/2,size/2)
      return
    }
    // ENV_86. The same where a front steps back inside the square.
    if(openedBolognesi&&size>.13){
      const edge=square.map(p=>limit(p[0],p[1]))
      if(Math.min(...edge)<.02&&Math.max(...edge)>-.02&&Math.abs(limit(x+size/2,z+size/2)-edge.reduce((a,b)=>a+b)/4)>.12){
        for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]] as const)cell(x+i*size/2,z+j*size/2,size/2)
        return
      }
    }
    const ring=clip(square,p=>limit(p[0],p[1]),false)
    if(ring.length<3)return
    const low=clip(ring,d,false),high=clip(ring,d,true),kerb=(p:XZ)=>d(p)-kerbRun
    // A base just under the road closes the hairlines between large and small squares.
    if(size<1||high.length>2)draw(ring,3)
    for(const [part,r] of [[0,low],[1,clip(high,kerb,false)],[2,clip(high,kerb,true)]] as const)if(r.length>2)draw(r,part)
  }
  for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)if(!quick||limit(x+.5,z+.5)<1.5)cell(x,z,1)
}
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

const paint={road:new Color(0x4b4a49),walk:new Color(0x99938a),grass:new Color(0x646b40),line:new Color(0xd8d5cb),edge:new Color(0xc99b2e)}
/** Both roads of La Marina, the grass between them, its walks and the way down. One draw. */
export function marina(){
  const pos:number[]=[],color:number[]=[],index:number[]=[]
  function face(points:Quad,tint:Color,h=.0,height=avenueHeight){
    const n=pos.length/3
    for(const [x,z] of points){pos.push(x,height(x,z)+h,z);color.push(tint.r,tint.g,tint.b)}
    const [a,b,c]=points as [readonly [number,number],readonly [number,number],readonly [number,number]]
    const up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
    index.push(...(up>0?[n,n+1,n+2,n+1,n+3,n+2]:[n,n+2,n+1,n+1,n+2,n+3]))
  }
  function triangle([a,b,c]:readonly [XZ,XZ,XZ],low:boolean,tint:Color){
    const n=pos.length/3,up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
    for(const [x,z] of [a,b,c]){pos.push(x,low?avenueStreet(x,z)-.015:avenueHeight(x,z),z);color.push(tint.r,tint.g,tint.b)}
    index.push(...(up>0?[n,n+1,n+2]:[n,n+2,n+1]))
  }
  const ribbon=(rows:readonly (readonly (readonly [number,number])[])[],tints:readonly Color[],h=0,height=avenueHeight)=>{
    for(let j=1;j<rows.length;j++)for(let i=1;i<rows[0]!.length;i++)face([rows[j-1]![i-1]!,rows[j-1]![i]!,rows[j]![i-1]!,rows[j]![i]!],tints[i-1]!,h,height)
  }
  /** Points along a road from X −261 to the rail, with the way across it. */
  function along(line:Line,step:number){
    const p=lines[line],out:{x:number,z:number,nx:number,nz:number}[]=[]
    for(let i=1;i<p.length;i++){
      const [ax,az]=p[i-1]!,[bx,bz]=p[i]!,l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l/step))
      for(let k=0;k<n;k++)out.push({x:ax+(bx-ax)*k/n,z:az+(bz-az)*k/n,nx:0,nz:0})
    }
    const cut=out.filter(q=>q.x< -259&&q.z<southEnd+3)
    cut.forEach((q,i)=>{
      const a=cut[Math.max(0,i-1)]!,b=cut[Math.min(cut.length-1,i+1)]!,l=Math.hypot(b.x-a.x,b.z-a.z)
      // Left of the direction, as in near().
      q.nx=(b.z-a.z)/l;q.nz=-(b.x-a.x)/l
    })
    return cut
  }
  const at=(q:{x:number,z:number,nx:number,nz:number},u:number)=>[q.x+q.nx*u,q.z+q.nz*u] as const
  const half=widths.road,E=along('east',2),W=along('west',2)
  ribbon(W.map(q=>[at(q,half),at(q,0),at(q,-half),at(q,-half-kerbRun),at(q,-widths.river-.12)]),[paint.road,paint.road,paint.walk,paint.walk])
  // The park road leaves through a gap in this kerb.
  const gap=(q:{z:number})=>openedVillalba&&q.z>mouthOfLoop[0][1]-1.5&&q.z<mouthOfLoop[1][1]+1.5
  const first=E.findIndex(gap),last=E.length-1-[...E].reverse().findIndex(gap)
  // ENV_87. And the three streets that come down from Villalba.
  const mouths87=openedMarina?(['ugarte','moral','agustin'] as const).map(w=>{
    const open=(q:typeof E[number])=>{const [x,z]=at(q,widths.park);return alongWay(w,x,z).d<wayHalf[w]+1.4}
    return [E.findIndex(open),E.length-1-[...E].reverse().findIndex(open)] as const
  }):[]
  const cutsE=[...(first<0?[]:[[first,last] as const]),...mouths87],sides=[...cutsE.map(([a],i)=>E.slice(i?cutsE[i-1]![1]:0,a+1)),E.slice(cutsE.at(-1)?.[1]??0)]
  if(first<0)ribbon(E.map(q=>[at(q,widths.park+.2),at(q,half+kerbRun),at(q,half),at(q,0),at(q,-half)]),[paint.walk,paint.walk,paint.road,paint.road])
  else{
    for(const part of sides)ribbon(part.map(q=>[at(q,widths.park+.2),at(q,half+kerbRun),at(q,half)]),[paint.walk,paint.walk])
    ribbon(E.map(q=>[at(q,half),at(q,0),at(q,-half)]),[paint.road,paint.road])
    const from=near('east',E[first]!.x,E[first]!.z).s,to=near('east',E[last]!.x,E[last]!.z).s
    const limit=(x:number,z:number)=>{
      const {d,s,side}=near('east',x,z)
      return side>0&&d<widths.park+.1&&s>from-3&&s<to+3?Math.max(half-.03-d,from-s-.8,s-to-.8):loopEdge(x,z)
    }
    cells(-377,-252,levelFrom,-474,avenueFromRoad,limit,(ring,part)=>{
      for(let i=2;i<ring.length;i++)triangle([ring[0]!,ring[i-1]!,ring[i]!],part===3,part===0?paint.road:paint.walk)
    },true)
  }
  for(const [a,b] of mouths87){
    const from=near('east',E[a]!.x,E[a]!.z).s,to=near('east',E[b]!.x,E[b]!.z).s,xs=[E[a]!.x,E[b]!.x],zs=[E[a]!.z,E[b]!.z]
    const limit=(x:number,z:number)=>{const {d,s,side}=near('east',x,z);return Math.max(side>0?half-.03-d:9,d-widths.park-.06,from-s-.4,s-to-.4)}
    cells(Math.floor(Math.min(...xs)),Math.ceil(Math.max(...xs))+8,Math.floor(Math.min(...zs))-6,Math.ceil(Math.max(...zs))+6,avenueFromRoad,limit,(ring,part)=>{
      for(let i=2;i<ring.length;i++)triangle([ring[0]!,ring[i-1]!,ring[i]!],part===3,part===0?paint.road:paint.walk)
    },true)
  }
  // The grass between the roads, across from one kerb to the nearest point of the other.
  const close=along('east',1)
  const rows=W.map(q=>{
    const a=at(q,half),k=at(q,half+kerbRun+.12)
    let best=E[0]!,d=Infinity
    for(const e of close){const [x,z]=at(e,-half),l=Math.hypot(x-a[0],z-a[1]);if(l<d){d=l;best=e}}
    const c=at(best,-half-kerbRun-.12),b=at(best,-half)
    const mid=[.12,.3,.5,.7,.88].map(t=>[k[0]+(c[0]-k[0])*t,k[1]+(c[1]-k[1])*t] as const)
    return [a,at(q,half+kerbRun),k,...mid,c,at(best,-half-kerbRun),b]
  })
  ribbon(rows,[paint.walk,paint.walk,...Array.from({length:6},()=>paint.grass),paint.walk,paint.walk])
  // A little more under each kerb, so the bends leave no gap.
  for(const [line,u] of [['east',-half],['west',half]] as const)ribbon(along(line,2).map(q=>[at(q,u-.6),at(q,u+.6)]),[paint.walk],-.02,avenueStreet)
  // The way down and the top of both roads.
  // As far as 30 cm behind each wall.
  const open=(x:number,z:number)=>{
    let d=x<deck.west||z<northEdge(x)-1?99:Math.max(0,z-northEdge(x))
    for(const {a,length,nx,nz} of marinaWalls){
      const u=Math.min(length,Math.max(0,(x-a.x)*nz-(z-a.z)*nx))
      d=Math.min(d,Math.hypot(x-a.x-u*nz,z-a.z+u*nx))
    }
    return Math.max(z-northEdge(x)-.02,(onAvenue(x,z)||x< -262?-d:d)-.3)
  }
  cells(-267,-236,-658,-560,avenueFromRoad,open,(ring,part)=>{
    const [x,z]=ring[0]!,grass=part===2&&x< -256.6&&near('east',x,z).side<0&&near('west',x,z).side>0&&avenueFromRoad(x,z)>.2
    for(let i=2;i<ring.length;i++)triangle([ring[0]!,ring[i-1]!,ring[i]!],part===3,part===0?paint.road:grass?paint.grass:paint.walk)
  })
  // Dashes in the middle of each road and a yellow line along its kerbs.
  for(const line of ['east','west'] as const){
    const p=along(line,1)
    for(let i=2;i+3<p.length;i+=8)ribbon(p.slice(i,i+4).map(q=>[at(q,-.06),at(q,.06)]),[paint.line],.012)
    for(const u of [-half+.22,half-.22])for(const part of line==='east'&&u>0&&openedVillalba?sides:[along(line,4)])ribbon(part.map(q=>[at(q,u-.05),at(q,u+.05)]),[paint.edge],.01)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('color',new Float32BufferAttribute(color,3)).setIndex(index)
  g.computeVertexNormals()
  const material=new MeshStandardNodeMaterial({roughness:.93})
  const p=positionWorld.xz,fine=texture(arcadeGrain,p.mul(.41)).r,wide=texture(arcadeGrain,vec2(p.x.mul(.023),p.y.mul(.023))).r
  material.colorNode=attribute('color','vec3').mul(fine.mul(.3).add(.72)).mul(wide.mul(.34).add(.86))
  const mesh=new Mesh(g,material)
  mesh.name='Avenida La Marina'
  mesh.receiveShadow=true
  return mesh
}
