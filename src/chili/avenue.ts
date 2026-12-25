// ENV_77, ENV_87, ENG_08. The ground of Avenida La Marina as plain numbers, so that a worker can cut it.
import {openedMarina} from '../bolivar/mode'
import {along as alongWay,half as wayHalf} from '../marina/plan'
import {cells,kerbRun,type Quad,type XZ} from '../paving/cells'
import {levelFrom} from '../villalba/plan'
import {loopEdge,mouthOfLoop,avenueFromRoad,avenueHeight,avenueStreet,deck,lines,marinaWalls,near,northEdge,onAvenue,southEnd,widths,type Line} from './layout'
import {openedVillalba} from './mode'

/** A colour in the numbers the material uses. */
export interface Tint{r:number,g:number,b:number}
export type AvenuePaint={readonly [part in 'road'|'walk'|'grass'|'line'|'edge']:Tint}
export interface AvenueCut{pos:ArrayLike<number>,color:ArrayLike<number>,index:ArrayLike<number>}

/** Both roads of La Marina, the grass between them, its walks and the way down, as plain numbers. */
export function cutAvenue(paint:AvenuePaint):AvenueCut{
  const pos:number[]=[],color:number[]=[],index:number[]=[]
  function face(points:Quad,tint:Tint,h=.0,height=avenueHeight){
    const n=pos.length/3
    for(const [x,z] of points){pos.push(x,height(x,z)+h,z);color.push(tint.r,tint.g,tint.b)}
    const [a,b,c]=points as [readonly [number,number],readonly [number,number],readonly [number,number]]
    const up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
    index.push(...(up>0?[n,n+1,n+2,n+1,n+3,n+2]:[n,n+2,n+1,n+1,n+2,n+3]))
  }
  function triangle([a,b,c]:readonly [XZ,XZ,XZ],low:boolean,tint:Tint){
    const n=pos.length/3,up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
    for(const [x,z] of [a,b,c]){pos.push(x,low?avenueStreet(x,z)-.015:avenueHeight(x,z),z);color.push(tint.r,tint.g,tint.b)}
    index.push(...(up>0?[n,n+1,n+2]:[n,n+2,n+1]))
  }
  const ribbon=(rows:readonly (readonly (readonly [number,number])[])[],tints:readonly Tint[],h=0,height=avenueHeight)=>{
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
    for(let i=2;i+3<p.length;i+=8)ribbon(p.slice(i,i+4).map(q=>[at(q,-.06),at(q,.06)]),[paint.line],.018)
    for(const u of [-half+.22,half-.22])for(const part of line==='east'&&u>0&&openedVillalba?sides:[along(line,4)])ribbon(part.map(q=>[at(q,u-.05),at(q,u+.05)]),[paint.edge],.018)
  }
  return {pos,color,index}
}
