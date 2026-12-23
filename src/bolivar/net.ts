// ENV_81 • A grid of streets from their middle lines.
//
// Every street is a line with the width at each point. Open ground, fronts,
// corners and kerbs follow from the lines, so two streets that touch need no
// extra drawing. Plain numbers, no rendering.
import {clamp01} from '../elevations'

export type Pair=readonly [number,number]
export type Knot={x:number,z:number,/** Middle to front. */half:number,/** The same to the right, where it differs. */other?:number,/** Middle to kerb. */road:number,/** Middle of the road beside the middle of the street, to the left. */off?:number}
export type Side='left'|'right'
export type Line<S extends string>={id:S,name:string,knots:readonly Knot[]}
export type Wall<S extends string>={street:S,side:Side,a:{x:number,z:number},b:{x:number,z:number},length:number,nx:number,nz:number,yaw:number}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const radius=2

export function net<S extends string>(streets:readonly Line<S>[]){
  const pieces=streets.map(({id,knots})=>knots.slice(1).map((b,i)=>{
    const a=knots[i]!,dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
    return {id,a,b,length,tx:dx/length,tz:dz/length,first:i===0,last:i===knots.length-2,x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z),s:knots.slice(1,i+1).reduce((s,p,j)=>s+Math.hypot(p.x-knots[j]!.x,p.z-knots[j]!.z),0)}
  }))
  const boxes=streets.map(({knots})=>{const x=knots.map(p=>p.x),z=knots.map(p=>p.z),wide=Math.max(...knots.map(p=>Math.max(p.half,p.other??0))),m=wide>12?wide+8:12;return [Math.min(...x)-m,Math.max(...x)+m,Math.min(...z)-m,Math.max(...z)+m] as const})
  const away={away:Infinity,d:Infinity,s:0,over:0,half:0,road:Infinity}
  /** Nearest place on a street. `over` is how far a point lies past either end. */
  function on(i:number,x:number,z:number){
    const [w,e,n,s]=boxes[i]!
    if(x<w||x>e||z<n||z>s)return away
    let best=away
    for(const {a,b,length,tx,tz,first,last,s,x0,x1,z0,z1} of pieces[i]!){
      if(x0-x>best.away||x-x1>best.away||z0-z>best.away||z-z1>best.away)continue
      const u=(x-a.x)*tx+(z-a.z)*tz,t=clamp01(u/length),d=(x-a.x)*tz-(z-a.z)*tx,away=Math.hypot(d,u-t*length)
      if(away<best.away)best={away,d,s:s+t*length,over:first&&u<0?-u:last&&u>length?u-length:0,half:d<0?mix(a.other??a.half,b.other??b.half,t):mix(a.half,b.half,t),
        road:Math.abs(d-mix(a.off??0,b.off??0,t))-mix(a.road,b.road,t)}
    }
    return best
  }
  /** Metres from the edge of the open ground of one street, negative outside it. */
  const room=(i:number,x:number,z:number)=>{const p=on(i,x,z);return Math.min(p.half-Math.abs(p.d),p.over>0?-p.over:Infinity)}
  const all=streets.map((_,i)=>i)
  const inside=(x:number,z:number)=>all.some(i=>room(i,x,z)>=0)
  /** Metres from the road onto a sidewalk, zero or less on the road. Kerbs turn the corners in a curve. */
  function fromRoad(x:number,z:number){
    let a=Infinity,b=Infinity
    for(const i of all){
      const p=on(i,x,z),v=p.over>0?Math.max(p.road,p.over):p.road
      if(v<a){b=a;a=v}else if(v<b)b=v
    }
    return a>0&&b<radius?radius-Math.hypot(radius-a,radius-b):a
  }
  function fronts(i:number,side:Side):Wall<S>[]{
    const {id,knots}=streets[i]!,k=side==='left'?1:-1,list=pieces[i]!
    const line=knots.map((p,j):Pair=>{
      const u=list[Math.max(0,j-1)]!,v=list[Math.min(list.length-1,j)]!,m=(k<0?p.other??p.half:p.half)*k/(1+u.tx*v.tx+u.tz*v.tz)
      return [p.x+(u.tz+v.tz)*m,p.z-(u.tx+v.tx)*m]
    })
    const free=(x:number,z:number)=>all.every(o=>o===i||room(o,x,z)<=1e-5),out:Wall<S>[]=[]
    for(let j=1;j<line.length;j++){
      const [ax,az]=line[j-1]!,[bx,bz]=line[j]!,l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/.4),at=(t:number)=>free(mix(ax,bx,t),mix(az,bz,t))
      const cut=(a:number,b:number)=>{const start=at(a);for(let q=0;q<24;q++){const m=(a+b)/2;if(at(m)===start)a=m;else b=m}return (a+b)/2}
      let from=at(0)?0:-1
      const add=(t0:number,t1:number)=>{
        if((t1-t0)*l<.02)return
        // The normal points to the street.
        const p={x:mix(ax,bx,t0),z:mix(az,bz,t0)},q={x:mix(ax,bx,t1),z:mix(az,bz,t1)},[a,b]=k>0?[q,p]:[p,q],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
        out.push({street:id,side,a,b,length,nx:dz/length,nz:-dx/length,yaw:-Math.atan2(dz,dx)})
      }
      for(let q=1;q<=n;q++){
        const was=at((q-1)/n),now=at(q/n)
        if(was&&!now){add(from,cut((q-1)/n,q/n));from=-1}
        if(!was&&now)from=cut((q-1)/n,q/n)
      }
      if(from>=0)add(from,1)
    }
    return out
  }
  const walls=all.flatMap(i=>[...fronts(i,'left'),...fronts(i,'right')])
  function clearance(x:number,z:number){
    let best=Infinity
    for(const {a,b,length} of walls){
      const dx=b.x-a.x,dz=b.z-a.z,t=clamp01(((x-a.x)*dx+(z-a.z)*dz)/length/length)
      best=Math.min(best,Math.hypot(x-a.x-dx*t,z-a.z-dz*t))
    }
    return best
  }
  /** How deep a point lies behind the nearest front. Zero or less in the open. */
  const behind=(x:number,z:number)=>Math.min(...all.map(i=>-room(i,x,z)))
  function street(x:number,z:number){
    let best=0,most=-Infinity
    for(const i of all){const r=room(i,x,z);if(r>most){most=r;best=i}}
    return streets[best]!
  }
  /** A path along the middle of a sidewalk between two distances. */
  function sidewalk(id:S,side:Side,from:number,to:number,step=4):Pair[]{
    const i=streets.findIndex(s=>s.id===id),k=side==='left'?1:-1,n=Math.ceil(Math.abs(to-from)/step)
    return Array.from({length:n+1},(_,q):Pair=>{
      const s=mix(from,to,q/n),p=[...pieces[i]!].reverse().find(p=>p.s<=s)??pieces[i]![0]!,t=clamp01((s-p.s)/p.length)
      const half=k<0?mix(p.a.other??p.a.half,p.b.other??p.b.half,t):mix(p.a.half,p.b.half,t),kerb=mix(p.a.road,p.b.road,t)+k*mix(p.a.off??0,p.b.off??0,t),d=k*(kerb+Math.min(1.15,(half-kerb)/2))
      return [mix(p.a.x,p.b.x,t)+p.tz*d,mix(p.a.z,p.b.z,t)-p.tx*d]
    })
  }
  return {walls,inside,fromRoad,clearance,behind,street,sidewalk,streets}
}
