// How far the camera goes against the player in one frame, before and after:
//   node tasks/evidence/CORE_51/measure.mjs BEFORE OUT.json     BEFORE is an unpacked copy of 2682f29
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'vite'
const D=1/60,half=Math.PI/2
/** The follow camera of one checkout, and with `world` the city it moves in. */
export async function load(root,world){
  const server=await createServer({root:resolve(root),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:resolve('qa-output/CORE_51/cache-'+process.pid),logLevel:'error'}),get=p=>server.ssrLoadModule(p)
  const {followCamera}=await get('/src/follow.ts')
  const out=world?{T:await get('three/webgpu'),...await get('/src/traversal.ts'),...await get('/src/plaza.ts'),...await get('/src/gardenLayout.ts'),...await get('/src/vehicles/parking.ts'),followCamera}:{followCamera}
  await server.close();return out
}
export const inside=(b,x,y,z,m=0)=>y<b.top&&Math.abs((x-b.x)*b.c-(z-b.z)*b.s)<b.w+m&&Math.abs((x-b.x)*b.s+(z-b.z)*b.c)<b.d+m
/** What the rule looks past. */
export const thin=b=>{const m=Math.max(b.w,b.d);return m<=1.1&&(m<.9&&Math.min(b.w,b.d)<=.6||b.top<1.3)}
/** The way of a player from one place toward another, with collision. */
export function walk(city,from,to,speed){
  const t=city.createTraversal(city.estimates.bays,city.estimates.floor,from),dx=to.x-from.x,dz=to.z-from.z,l=Math.hypot(dx,dz),feet=[{...t.feet}],k=speed<3?.5:1
  for(let i=0;i<l/speed/D+30;i++){t.step(D,dx/l*k,dz/l*k,speed>7);feet.push({...t.feet});if(((t.feet.x-from.x)*dx+(t.feet.z-from.z)*dz)/l>l)break}
  return {feet,blocks:t.blocks}
}
/** All numbers of the camera, frame by frame. `orbit` are pixels of the mouse in each frame. */
export function film(T,follow,way,yaw,orbit=0,reduced=false){
  const camera=new T.PerspectiveCamera(65,16/9),rig=follow(camera,way.blocks),log=[]
  rig.center(yaw);for(let i=0;i<60;i++)rig.follow(way.feet[0],D,reduced)
  for(const f of way.feet){if(orbit)rig.orbit(orbit,0);rig.follow(f,D,reduced);log.push({eye:camera.position.toArray(),turn:camera.quaternion.toArray(),feet:f})}
  return log
}
/** Millimetres that the camera moved nearer, farther, up or down in the last frame. */
export const pull=(a,b)=>{const r=l=>Math.hypot(l.eye[0]-l.feet.x,l.eye[2]-l.feet.z);return 1e3*Math.hypot(r(b)-r(a),b.eye[1]-a.eye[1])}

if(process.argv[1]?.endsWith('measure.mjs')){
  const city=await load('.',true),old=await load(process.argv[2]),rules=[old.followCamera,city.followCamera],{T}=city
  const all=city.collisionLayout(city.estimates.bays,city.estimates.floor).blocks,some=(l,n)=>l.filter((_,i)=>i%Math.ceil(l.length/n)===0),spots=l=>l.map(([x,z])=>({x,z}))
  const things={'lamp posts':spots(city.lamps),'palms and trees':some(spots([...city.palms,...city.trees]),12),'parked bicycles':city.parkedBicycles,'benches':some(spots(city.benches),12),
    'street posts':some(all.filter(b=>b.w===b.d&&b.w<.41&&b.w>.05),12),'arcade piers':some(all.filter(b=>b.w>.7&&b.w<.76&&b.d>.7&&b.d<.76),12)}
  const out=[]
  for(const [name,list] of Object.entries(things))for(const [pace,speed] of [['walking',2.2],['sprinting',8]]){
    const sums=rules.map(()=>({films:0,over:0,jumps:0,worst:0,list:[],wall:0,thin:0,hidden:0,longest:0,frames:0}));let equal=0
    for(const c of list)for(let a=0;a<8;a++)for(const off of [.95,1.6,2.6]){
      const t=a*Math.PI/4+.1,d={x:Math.sin(t),z:Math.cos(t)},from={x:c.x-d.x*5+d.z*off,z:c.z-d.z*5-d.x*off},to={x:from.x+d.x*10,z:from.z+d.z*10}
      if(all.some(b=>inside(b,from.x,.5,from.z,.35)))continue
      const way=walk(city,from,to,speed),near=way.blocks.filter(b=>Math.hypot(b.x-c.x,b.z-c.z)<Math.hypot(b.w,b.d)+20)
      for(const [turn,orbit] of [[0,0],[half/2,0],[half,0],[-half/2,0],[Math.PI,0],[0,6]]){
        const logs=rules.map(f=>film(T,f,way,Math.atan2(-d.x,-d.z)+turn,orbit))
        if(logs[0].every((l,i)=>[...l.eye,...l.turn].every((v,k)=>v===[...logs[1][i].eye,...logs[1][i].turn][k])))equal++
        logs.forEach((log,n)=>{
          const s=sums[n];s.films++;let most=0,run=0
          log.forEach((l,i)=>{
            s.frames++;if(i){const p=pull(log[i-1],l);if(p>300)s.jumps++;most=Math.max(most,p)}
            const [x,y,z]=l.eye,X=x-l.feet.x,Z=z-l.feet.z,L=Math.hypot(X,Z)||1;let hid=false
            for(const b of near){
              if(inside(b,x,y,z))s[thin(b)?'thin':'wall']++
              const px=b.x-l.feet.x,pz=b.z-l.feet.z,along=(px*X+pz*Z)/L;if(b.top>y&&along>0&&along<L&&Math.abs(px*Z-pz*X)/L<.3)hid=true
            }
            run=hid?run+1:0;if(hid)s.hidden++;s.longest=Math.max(s.longest,run)
          })
          if(most>300)s.over++;s.worst=Math.max(s.worst,most);s.list.push(most)
        })
      }
    }
    sums.forEach((s,n)=>{const l=s.list.sort((a,b)=>a-b),row={what:name,pace,rule:n?'after':'before',films:s.films,'films over 300 mm':s.over,'frames over 300 mm':s.jumps,'worst mm':Math.round(s.worst),'middle mm':Math.round(l[l.length>>1]),frames:s.frames,'frames inside a wall':s.wall,'frames inside a post':s.thin,'frames a post crosses the player':s.hidden,'longest crossing, frames':s.longest,...(n?{'films equal in every number':equal}:{})};out.push(row);console.log(JSON.stringify(row))})
  }
  writeFileSync(process.argv[3],JSON.stringify(out,null,1)+'\n')
}
