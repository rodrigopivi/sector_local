// Finds faces that lie in the same place, look the same way and differ in colour or finish: they flicker.
// Each triangle is {p:[a,b,c], colour:[r,g,b] 0 to 255 as shown, finish:number, from:string}.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
/** Metres between two faces, and how much of them, that still count. */
export const limits={apart:.008,area:6e-4,colour:14,alike:.9995,reach:30}
const size=2,key=(x,y,z)=>x+','+y+','+z
const shown=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
export const screen=rgb=>rgb.map(v=>255*shown(v/255))

const leaf=({colour:[r,g,b],finish})=>finish===255&&g>r&&g>b+20
/** What two triangles in one plane share, as corners in that plane. */
function shared(a,b){
  let poly=a
  const side=(b[1][0]-b[0][0])*(b[2][1]-b[0][1])-(b[2][0]-b[0][0])*(b[1][1]-b[0][1])>0?1:-1
  for(let i=0;i<3&&poly.length;i++){
    const p=b[i],q=b[(i+1)%3],d=v=>side*((q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0])),next=[]
    for(let k=0;k<poly.length;k++){
      const s=poly[k],t=poly[(k+1)%poly.length],ds=d(s),dt=d(t)
      if(ds>=0)next.push(s)
      if(ds>=0!==dt>=0){const f=ds/(ds-dt);next.push([s[0]+(t[0]-s[0])*f,s[1]+(t[1]-s[1])*f])}
    }
    poly=next
  }
  return poly
}
function areaAndMiddle(poly){
  let area=0,x=0,y=0
  for(let i=1;i+1<poly.length;i++){
    const [a,b,c]=[poly[0],poly[i],poly[i+1]],t=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2
    area+=t;x+=t*(a[0]+b[0]+c[0])/3;y+=t*(a[1]+b[1]+c[1])/3
  }
  return [area,x/area,y/area]
}
export function overlaps(triangles,eyes){
  const cells=new Map(),near=(t,put)=>{
    const lo=[0,1,2].map(k=>Math.floor(Math.min(...t.p.map(v=>v[k]))/size)),hi=[0,1,2].map(k=>Math.floor(Math.max(...t.p.map(v=>v[k]))/size))
    for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)put(key(x,y,z))
  }
  for(const t of triangles){
    const n=cross(sub(t.p[1],t.p[0]),sub(t.p[2],t.p[0])),l=Math.hypot(...n)
    if(l<1e-9)continue
    t.n=n.map(v=>v/l);t.d=dot(t.n,t.p[0])
    near(t,k=>{let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(t)})
  }
  /** Is there a clear line from the face to this eye? */
  const clear=(o,eye)=>{
    const e=sub(eye,o),l=Math.hypot(...e),d=e.map(v=>v/l),seen=new Set()
    for(let s=0;s<=l+.5;s+=.5){
      const k=key(...o.map((v,i)=>Math.floor((v+d[i]*Math.min(s,l))/size)))
      if(seen.has(k))continue
      seen.add(k)
      for(const t of cells.get(k)??[]){
        const v=dot(t.n,d);if(Math.abs(v)<1e-6)continue
        const f=(t.d-dot(t.n,o))/v;if(f<1e-4||f>l)continue
        const q=o.map((c,i)=>c+d[i]*f),[a,b,c]=t.p
        if([[a,b],[b,c],[c,a]].every(([s,e])=>dot(cross(sub(e,s),sub(q,s)),t.n)>=-1e-7))return false
      }
    }
    return true
  }
  const found=[]
  for(const [cell,list] of cells){
    list.sort((a,b)=>a.d-b.d)
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j]
      if(b.d-a.d>limits.apart+.02)break
      if(dot(a.n,b.n)<limits.alike)continue
      // Compare in the plane at the place itself: far from the origin a slight turn moves the offset.
      const gap=Math.abs(dot(a.n,sub(b.p[0],a.p[0])))
      if(gap>limits.apart)continue
      // Leaves cross one another at every angle. Where two meet flat it is smaller than a coin.
      if(leaf(a)&&leaf(b))continue
      if(a.finish===b.finish&&a.colour.every((v,k)=>Math.abs(v-b.colour[k])<limits.colour))continue
      const u=Math.abs(a.n[1])>.9?[1,0,0]:[a.n[2],0,-a.n[0]],lu=Math.hypot(...u),U=u.map(v=>v/lu),V=cross(a.n,U)
      const flat=t=>t.p.map(p=>{const q=sub(p,a.p[0]);return [dot(q,U),dot(q,V)]}),poly=shared(flat(a),flat(b))
      if(poly.length<3)continue
      const [area,x,y]=areaAndMiddle(poly)
      if(area<limits.area)continue
      const at=a.p[0].map((v,k)=>v+U[k]*x+V[k]*y)
      if(key(...at.map(v=>Math.floor(v/size)))!==cell)continue
      found.push({at,n:a.n,gap,area,a,b})
    }
  }
  // Only what someone in the street can see from less than 30 m counts.
  return found.filter(({at,n,gap})=>{
    const o=at.map((v,k)=>v+n[k]*(gap+.001))
    return eyes.some(e=>{const d=sub(e,o),l=Math.hypot(...d);return l<limits.reach&&dot(d,n)>.04*l&&clear(o,e)})
  })
}
/** Places to look from: near and far before each front, at the height of a walker and of the camera behind one. */
export const lookout=feet=>feet.flatMap(({x,y,z,nx,nz,width})=>[-.45,0,.45].flatMap(u=>[[1.6,1.7],[5.5,1.7],[5,3.2]].map(([v,h])=>[x+nz*u*width+nx*v,y+h,z-nx*u*width+nz*v])))
/** Group what was found by the two colours, so one fault of a rule is one line. */
export function summary(found){
  const kinds=new Map(),name=t=>`${t.from}:${t.finish}:${t.colour.map(v=>Math.round(v/16).toString(16)).join('')}`
  for(const f of found){
    const k=[name(f.a),name(f.b)].sort().join(' / ')+(Math.abs(f.n[1])>.7?f.n[1]>0?' up':' down':''),e=kinds.get(k)??{count:0,area:0,gap:0,at:f.at}
    e.count++;e.area+=f.area;e.gap=Math.max(e.gap,f.gap);kinds.set(k,e)
  }
  return [...kinds].sort((a,b)=>b[1].area-a[1].area).map(([k,e])=>`${String(e.count).padStart(6)} ${e.area.toFixed(3).padStart(9)} m2  ${(e.gap*1000).toFixed(1).padStart(4)} mm  ${k}  at ${e.at.map(v=>v.toFixed(2))}`)
}
/** Triangles of one baked geometry. */
export function baked(g,from){
  const p=g.getAttribute('position'),c=g.getAttribute('color'),f=g.getAttribute('stoneFinish'),pane=g.getAttribute('paneInfo'),out=[]
  for(let t=0;t<g.index.count;t+=3){
    const v=[0,1,2].map(k=>g.index.getX(t+k))
    out.push({p:v.map(i=>[p.getX(i),p.getY(i),p.getZ(i)]),from,
      colour:pane?[40,50,60]:c?screen([0,1,2].map(k=>v.reduce((s,i)=>s+c.array[4*i+k],0)/3)):[0,0,0],
      // Only what decides between stone, wood, iron and lamp. The rest is shading beside an opening.
      finish:f?kind(f.array[4*v[0]+3],f.array[4*v[0]+2]):pane?300:301})
  }
  return out
}
const kind=(tag,strength)=>tag===54&&strength===0?54:[128,160,192,224].includes(tag)&&strength!==112?tag:255
/** Triangles of the shared parts of a street, as the vertex shader of partNodes() puts them. */
export function placed(mesh,{library,copyAt,ways}){
  const g=mesh.geometry,shelf=library.image.data,out=[],list=g.getAttribute('partIndex').array,index=g.index.array,W=library.image.width,row=Math.floor(W/48)
  for(let i=0;i<g.instanceCount;i++){
    const piece=list[i]>>>19,{x,y,z,up,wide,tall,deep,nx,nz,colour,cut,way}=copyAt(list[i]&0x7ffff)
    const tint=[colour>>16,colour>>8&255,colour&255]
    const corner=k=>{const f=4*(Math.floor(piece/row)*W+piece%row*48+2*k),[a,b,d,shade]=shelf.slice(f,f+4),[p,q,r]=[a*wide,b*tall,d*deep];return {p:[x+p*nz+r*nx,y+up+q,z-p*nx+r*nz],shade}}
    const c24=Array.from({length:24},(_,k)=>corner(k))
    for(let t=0;t<index.length;t+=3){
      const v=[0,1,2].map(k=>c24[index[t+k]]),s=way===ways.relief?1:(v[0].shade+v[1].shade+v[2].shade)/3
      if(Math.hypot(...cross(sub(v[1].p,v[0].p),sub(v[2].p,v[0].p)))<1e-9)continue
      out.push({p:v.map(q=>q.p),from:'parts',colour:screen(tint.map(q=>q*s)),finish:cut})
    }
  }
  return out
}
