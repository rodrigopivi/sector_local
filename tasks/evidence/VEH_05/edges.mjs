// Finds sidewalk edges on the whole map and rides over them. PART=0/4 node tasks/evidence/VEH_05/edges.mjs [OUT.json]
import {writeFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {groundSampler,collisionLayout}=await load('traversal'),{createBicycle}=await load('vehicles/bicycle'),{surfaceAt}=await load('vehicles/surface')
await server.close()
const ground=groundSampler(),{blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
const cells=new Map()
for(const b of blocks){const r=Math.hypot(b.w,b.d)+1;for(let i=Math.floor((b.x-r)/8);i<=Math.floor((b.x+r)/8);i++)for(let j=Math.floor((b.z-r)/8);j<=Math.floor((b.z+r)/8);j++){const k=i+','+j;cells.has(k)||cells.set(k,[]);cells.get(k).push(b)}}
const near=(x,z)=>cells.get(Math.floor(x/8)+','+Math.floor(z/8))??[]
const gap=(x,z)=>{let m=9;for(const b of near(x,z)){const dx=x-b.x,dz=z-b.z;m=Math.min(m,Math.hypot(Math.max(0,Math.abs(b.c*dx-b.s*dz)-b.w),Math.max(0,Math.abs(b.s*dx+b.c*dz)-b.d)))}return m}
const t0=Date.now(),S=.5,[part,parts]=(process.env.PART??'0/1').split('/').map(Number),wide=720/parts,X=[-460,340],Z=[-460+wide*part,-460+wide*(part+1)],edges=[],taken=new Set()
let row=new Map()
for(let z=Z[0];z<=Z[1];z+=S){let last;const now=new Map()
  for(let x=X[0];x<=X[1];x+=S){const y=ground({x,z});now.set(x,y)
    for(const [y2,dx,dz] of [[last,-S,0],[row.get(x),0,-S]]){
      if(y===undefined||y2===undefined||Math.abs(y-y2)<.05||Math.abs(y-y2)>.4)continue
      const key=Math.round(x/3)+','+Math.round(z/3);if(taken.has(key))continue
      const cx=x+dx/2,cz=z+dz/2;if(gap(cx,cz)>.8){taken.add(key);edges.push([cx,cz])}}
    last=y}
  row=now}
// The direction in which the floor rises, and the profile across.
const found=[],flights=[],beds=[]
for(const [x,z] of edges){
  let gx=0,gz=0
  for(let a=0;a<24;a++){const u=Math.cos(a*Math.PI/12),w=Math.sin(a*Math.PI/12),y=ground({x:x+u*.5,z:z+w*.5});if(y!==undefined){gx+=u*y;gz+=w*y}}
  const l=Math.hypot(gx,gz);if(l<.05)continue;gx/=l;gz/=l
  const p=[];for(let d=-1.3;d<=1.301;d+=.05)p.push(ground({x:x+gx*d,z:z+gz*d}))
  if(p.some(y=>y===undefined))continue
  const mid=p,risers=[];let run=0
  for(let i=1;i<mid.length;i++){const d=mid[i]-mid[i-1];if(Math.abs(d)>.012&&d*run>=0)run+=d;else{if(Math.abs(run)>.03)risers.push(+run.toFixed(3));run=Math.abs(d)>.012?d:0}}
  if(Math.abs(run)>.03)risers.push(+run.toFixed(3))
  const ups=risers.filter(v=>v>0),downs=risers.filter(v=>v<0),flight=[ups,downs].some(l=>l.length>1)
  if(!risers.length)continue
  // Room to ride: nothing solid within 45 cm for 1.3 m on both sides.
  let room=true;for(let d=-1.3;d<=1.3;d+=.13)if(gap(x+gx*d,z+gz*d)<.45)room=false
  if(!room)continue
  // Garden beds stay closed to the bicycle.
  if([-.9,-.6,.6,.9].some(d=>{const q={x:x+gx*d,z:z+gz*d};return surfaceAt(q,ground(q))==='grass'})){beds.push([x,z,gx,gz]);continue}
  if(flight)flights.push({x,z,risers});else found.push({x,z,gx,gz,rise:Math.max(...risers.map(Math.abs))})
}
const results=[];const count={}
for(const e of found)for(const way of ['up','down'])for(const [speed,c] of [['start',{drive:1}],['cruise',{drive:1}],['sprint',{drive:1,sprint:true}]])for(const angle of [0,45,65]){
  const s=way==='up'?1:-1,a=angle*Math.PI/180,dx=s*(e.gx*Math.cos(a)-e.gz*Math.sin(a)),dz=s*(e.gz*Math.cos(a)+e.gx*Math.sin(a))
  const back=angle?1.5:1.25
  const sx=e.x-dx*back,sz=e.z-dz*back
  if(angle&&[0,.4,.8,1.2,1.5].some(d=>gap(e.x-dx*d,e.z-dz*d)<.75||gap(e.x+dx*d,e.z+dz*d)<.75||ground({x:e.x+dx*d,z:e.z+dz*d})===undefined||ground({x:e.x-dx*d,z:e.z-dz*d})===undefined))continue
  const bike=createBicycle({ground,blocks:near(e.x,e.z),start:{x:sx,z:sz,yaw:Math.atan2(-dx,-dz)},walkways:false})
  if(Math.hypot(bike.state.x-sx,bike.state.z-sz)>.02)continue
  if(speed!=='start')bike.state.speed=speed==='cruise'?8:11
  const reach=.7*Math.cos(a);let stop=null,low=99;const side=()=>s*((bike.state.x-e.x)*e.gx+(bike.state.z-e.z)*e.gz)
  for(let i=0;i<360&&side()<reach;i++){bike.step(1/60,{brake:0,steer:0,...c});if(bike.state.stopped){stop=bike.state.stopped;break}low=Math.min(low,bike.state.speed)}
  const ok=!stop&&side()>=reach,k=[way,speed,angle].join(' ');count[k]??={ok:0,stop:0,kinds:{}};ok?count[k].ok++:(count[k].stop++,count[k].kinds[stop??'slow']=(count[k].kinds[stop??'slow']??0)+1)
  results.push({...e,way,speed,angle,ok,stop,left:+bike.state.speed.toFixed(2)})
}
const h={};for(const e of found){const k=(Math.floor(e.rise/.02)*.02).toFixed(2);h[k]=(h[k]??0)+1}
console.log('edges',edges.length,'sidewalk edges with room',found.length,'flights',flights.length,'garden edges',beds.length,'heights',JSON.stringify(Object.fromEntries(Object.entries(h).sort())),(Date.now()-t0)/1000+' s')
for(const [k,v] of Object.entries(count))console.log(k.padEnd(16),'over',v.ok,'stopped',v.stop,JSON.stringify(v.kinds))
const bad=results.filter(r=>!r.ok);console.log(bad.length,'of',results.length,'stop');if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({flights,beds,all:found,bad:bad.map(b=>({...b,x:+b.x.toFixed(2),z:+b.z.toFixed(2),gx:+b.gx.toFixed(2),gz:+b.gz.toFixed(2)}))}))
