// The real street of the trial: ground, solids, authored paths and benches of San Francisco, from the game's own modules.
export async function city(bounds={x0:4,x1:92,z0:-486,z1:-306}){
  const {createServer}=await import('vite'),v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/ENG_04/cache',logLevel:'silent'}),load=p=>v.ssrLoadModule('/src/'+p)
  const [W,P,T,S,N]=await Promise.all(['sanFrancisco/walkers.ts','pedestrians.ts','traversal.ts','portalStairs.ts','residents/navigation.ts'].map(load))
  const sample=T.groundSampler(),{blocks}=T.collisionLayout(S.portalDimensions.bays,S.portalDimensions.floor)
  // The last block of San Francisco, the crossing of Zela, the raised church forecourt and the park.
  const near=blocks.filter(b=>{const r=Math.hypot(b.w,b.d)+2;return b.x+r>bounds.x0&&b.x-r<bounds.x1&&b.z+r>bounds.z0&&b.z-r<bounds.z1})
  const ground=p=>sample(p),clear=(x,z)=>P.clearance(x,z,near),zela=W.CROSSINGS.find(c=>c.id==='zela').road
  const road=(x,z)=>x>=zela.x0&&x<=zela.x1&&z>=zela.z0&&z<=zela.z1
  const {routes}=P.crowdSimulation({west:true,market:true})
  return {W,P,N,routes,ground,clear,road,zela,bounds,blocks:near,close:()=>v.close()}
}
/** What a walker would meet, every 5 cm: missing ground, the highest step, the least room, metres on the road, and how much it turns. */
export function judge({ground,clear,road},path){
  let length=0,off=0,step=0,room=Infinity,onRoad=0,turns=0,last=ground(path[0]),heading
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1e-6)continue
    const h=Math.atan2(b.x-a.x,b.z-a.z);if(heading!==undefined)turns+=Math.abs(Math.atan2(Math.sin(h-heading),Math.cos(h-heading)));heading=h;length+=l
    const n=Math.ceil(l/.05);for(let k=1;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,y=ground({x,z});if(y===undefined){off++;continue}
      if(last!==undefined)step=Math.max(step,Math.abs(y-last));last=y;room=Math.min(room,clear(x,z));if(road(x,z))onRoad+=l/n}
  }
  const r=(v,k=2)=>+v.toFixed(k);return {length:r(length,1),step:r(step,3),room:r(room),road:r(onRoad,1),turns:Math.round(turns*180/Math.PI),off}
}
/** Control 1: the paths of the crowd as a graph. The shortest way along them. Paths join where a corner of one lies on another. */
export function graph({routes}){
  const nodes=[],node=p=>{const i=nodes.findIndex(q=>Math.hypot(q.x-p.x,q.z-p.z)<.05);return i<0?nodes.push({x:p.x,z:p.z,to:[]})-1:i},lines=[]
  const on=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l/l)):0;return {t,l,x:a.x+dx*t,z:a.z+dz*t,d:Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)}}
  for(const r of Object.values(routes)){const at=(r.loop?[...r.points,r.points[0]]:r.points).map(([x,z])=>node({x,z}));for(let i=1;i<at.length;i++)lines.push([at[i-1],at[i]])}
  const parts=[];for(const [a,b] of lines){const A=nodes[a],B=nodes[b],cut=[];nodes.forEach((p,i)=>{const o=on(p,A,B);if(o.d<.05)cut.push([o.t,i])});cut.sort((p,q)=>p[0]-q[0]);for(let i=1;i<cut.length;i++){const [,p]=cut[i-1],[,q]=cut[i],l=Math.hypot(nodes[p].x-nodes[q].x,nodes[p].z-nodes[q].z);if(p===q)continue;nodes[p].to.push([q,l]);nodes[q].to.push([p,l]);parts.push([p,q])}}
  /** The nearest place on any path, at most 1.3 m away, and the ways on from it. */
  const join=p=>{let best;for(const [a,b] of parts){const o=on(p,nodes[a],nodes[b]);if(o.d<(best?.d??1.3))best={...o,a,b}}return best}
  return {nodes,links:parts.length,ask(from,to,closed){
    const s=join(from),g=join(to);if(!s||!g||closed?.(g))return null
    if(s.a===g.a&&s.b===g.b)return [from,s,g,to]
    const cost=new Float64Array(nodes.length).fill(Infinity),came=new Int32Array(nodes.length).fill(-1),open=new Set();for(const [n,l] of [[s.a,s.t*s.l],[s.b,(1-s.t)*s.l]])if(!closed?.(nodes[n])){cost[n]=l;open.add(n)}
    while(open.size){let i=-1;for(const k of open)if(i<0||cost[k]<cost[i])i=k;open.delete(i);for(const [j,l] of nodes[i].to)if(cost[i]+l<cost[j]&&!closed?.(nodes[j],nodes[i])){cost[j]=cost[i]+l;came[j]=i;open.add(j)}}
    const a=cost[g.a]+g.t*g.l,b=cost[g.b]+(1-g.t)*g.l;if(Math.min(a,b)===Infinity)return null
    const path=[g,to];for(let i=a<b?g.a:g.b;i>=0;i=came[i])path.unshift({x:nodes[i].x,z:nodes[i].z});return [from,s,...path].filter((p,i,l)=>!i||Math.hypot(p.x-l[i-1].x,p.z-l[i-1].z)>.01)
  }}
}
/** The surface baked to a file: height in millimetres for each square, closed where a walker has no room. */
export function bake({ground,clear,road,bounds},cell=.25,room=.4){
  const nx=Math.floor((bounds.x1-bounds.x0)/cell)+1,nz=Math.floor((bounds.z1-bounds.z0)/cell)+1,data=new Int16Array(nx*nz).fill(-32768),dear=new Uint8Array(nx*nz)
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const x=bounds.x0+i*cell,z=bounds.z0+k*cell,y=clear(x,z)>=room?ground({x,z}):undefined;if(y!==undefined)data[k*nx+i]=Math.round(y*1000);if(road(x,z))dear[k*nx+i]=1}
  return {nx,nz,cell,x0:bounds.x0,z0:bounds.z0,data,dear}
}
/** Control 3: A* over the baked squares. `climb` in metres between neighbours, `price` of a metre on the road. avoid: people or things to go round. */
export function grid({nx,nz,cell,x0,z0,data,dear},{climb=.2,price=3}={}){
  const total=nx*nz,cost=new Float32Array(total),came=new Int32Array(total),mark=new Uint32Array(total),done=new Uint32Array(total),most=climb*1000;let turn=0,heapF=new Float32Array(1024),heapI=new Int32Array(1024),size=0
  const X=i=>x0+(i%nx)*cell,Z=i=>z0+Math.floor(i/nx)*cell,at=(x,z)=>{const u=Math.round((x-x0)/cell),v=Math.round((z-z0)/cell);return u<0||v<0||u>=nx||v>=nz?-1:v*nx+u}
  const push=(f,i)=>{if(size===heapF.length){const a=new Float32Array(2*size),b=new Int32Array(2*size);a.set(heapF);b.set(heapI);heapF=a;heapI=b}let k=size++;while(k){const up=(k-1)>>1;if(heapF[up]<=f)break;heapF[k]=heapF[up];heapI[k]=heapI[up];k=up}heapF[k]=f;heapI[k]=i}
  const pop=()=>{const top=heapI[0],f=heapF[--size],i=heapI[size];let k=0;for(;;){let c=2*k+1;if(c>=size)break;if(c+1<size&&heapF[c+1]<heapF[c])c++;if(f<=heapF[c])break;heapF[k]=heapF[c];heapI[k]=heapI[c];k=c}heapF[k]=f;heapI[k]=i;return top}
  return {seen:0,ask(from,to,avoid=[]){
    const free=i=>{for(const o of avoid)if((X(i)-o.x)**2+(Z(i)-o.z)**2<o.r*o.r)return false;return true},open=i=>i>=0&&data[i]!==-32768
    const near=p=>{let b=-1,d=1.3;const r=Math.ceil(1.3/cell);for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){const i=at(p.x+u*cell,p.z+v*cell);if(!open(i)||!free(i))continue;const e=Math.hypot(X(i)-p.x,Z(i)-p.z);if(e<d){d=e;b=i}}return b}
    const s=near(from),g=near(to);this.seen=0;if(s<0||g<0)return null
    turn++;size=0;const gx=X(g),gz=Z(g);cost[s]=0;came[s]=-1;mark[s]=turn;push(0,s);let found=false
    while(size){const i=pop();if(done[i]===turn)continue;done[i]=turn;this.seen++;if(i===g){found=true;break}
      const u=i%nx,v=(i-u)/nx;for(let dv=-1;dv<=1;dv++)for(let du=-1;du<=1;du++){if(!du&&!dv||u+du<0||v+dv<0||u+du>=nx||v+dv>=nz)continue
        const j=i+dv*nx+du;if(done[j]===turn||data[j]===-32768||Math.abs(data[j]-data[i])>most)continue
        if(du&&dv&&(data[i+du]===-32768||data[i+dv*nx]===-32768||Math.abs(data[i+du]-data[i])>most||Math.abs(data[i+dv*nx]-data[i])>most))continue
        const c=cost[i]+cell*(du&&dv?Math.SQRT2:1)*(dear[j]?price:1);if(mark[j]===turn&&c>=cost[j]||avoid.length&&!free(j))continue
        mark[j]=turn;cost[j]=c;came[j]=i;const dx=Math.abs(X(j)-gx),dz=Math.abs(Z(j)-gz);push(c+Math.max(dx,dz)+(Math.SQRT2-1)*Math.min(dx,dz),j)}}
    if(!found)return null
    const cells=[];for(let i=g;i>=0;i=came[i])cells.push(i);cells.reverse()
    // Straight where that is open and costs no more than the way found.
    const straight=(a,b)=>{const ax=X(a),az=Z(a),l=Math.hypot(X(b)-ax,Z(b)-az),n=Math.ceil(l/(cell/2));let last=data[a],c=0;for(let k=1;k<=n;k++){const j=at(ax+(X(b)-ax)*k/n,az+(Z(b)-az)*k/n);if(!open(j)||Math.abs(data[j]-last)>most||avoid.length&&!free(j))return false;last=data[j];c+=l/n*(dear[j]?price:1)}return c<=cost[b]-cost[a]+1e-3}
    const path=[from];let i=0;while(i<cells.length-1){let lo=i+1,step=8;while(lo+step<cells.length&&straight(cells[i],cells[lo+step]))lo+=step,step*=2;while(step>=1){if(lo+step<cells.length&&straight(cells[i],cells[lo+step]))lo+=step;else step>>=1}i=lo;path.push({x:X(cells[i]),z:Z(cells[i])})}
    path.push(to);return path
  }}
}
