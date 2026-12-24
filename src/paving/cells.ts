// ENV_89. Ground cut exactly along its kerbs, shared by every rounded corner.
// ENV_77 made it for the crossing at Puente Grau.
import {openedBolognesi} from '../bolivar/mode'

export const kerbRun=.14
export type XZ=readonly [number,number]
export type Quad=readonly XZ[]
/** Keep the part of a ring where the value is above (or below) a level. */
export function clip(ring:Quad,value:(p:XZ)=>number,above:boolean){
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
export function cells(x0:number,x1:number,z0:number,z1:number,from:(x:number,z:number)=>number,limit:(x:number,z:number)=>number,draw:(ring:Quad,part:0|1|2|3)=>void,/** `limit` is a distance: whole squares beyond it need no closer look. */quick=false,/** Width of the sloping kerb. */run=kerbRun){
  function cell(x:number,z:number,size:number){
    const square:Quad=[[x,z],[x+size,z],[x+size,z+size],[x,z+size]],d=(p:XZ)=>from(p[0],p[1]),at=square.map(d)
    // Where two kerbs meet, one square is too coarse.
    if(size>.13&&Math.min(...at)<run+.1&&Math.max(...at)>-.1&&Math.abs(d([x+size/2,z+size/2])-at.reduce((a,b)=>a+b)/4)>.03){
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
    const low=clip(ring,d,false),high=clip(ring,d,true),kerb=(p:XZ)=>d(p)-run
    // A base just under the road closes the hairlines between large and small squares.
    if(size<1||high.length>2)draw(ring,3)
    for(const [part,r] of [[0,low],[1,clip(high,kerb,false)],[2,clip(high,kerb,true)]] as const)if(r.length>2)draw(r,part)
  }
  for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++)if(!quick||limit(x+.5,z+.5)<1.5)cell(x,z,1)
}
/** Draw a ring with quads: four corners in one, the rest with two corners in one place. */
export function fan(to:{quad(points:readonly [number,number][],lift?:number):void},ring:Quad,h=0){
  for(let i=2;i<ring.length;i+=2)to.quad([ring[0]!,ring[i-1]!,ring[i+1]??ring[i]!,ring[i]!].map(p=>[p[0],p[1]]) as [number,number][],h)
}
