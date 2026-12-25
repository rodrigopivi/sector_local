// The invented scene: a row of small lanes, each with one thing in the way. Metres. Everybody starts at z 0 and goes to +z.
// steps: raised ground, boxes from below the floor up to `top`. walls: boxes that stand on the floor. ramp: one slope.
export const lanes={},steps=[],walls=[],ramps=[]
let at=0
const lane=(name,fill,more={})=>{const x=at;at+=10;fill?.(x);lanes[name]={x,...more}}
const step=(x,z0,z1,top,half=2)=>steps.push({x,z:(z0+z1)/2,w:half,d:(z1-z0)/2,top,yaw:0}),wall=(x,z,w,d,yaw=0,top=3)=>walls.push({x,z,w,d,yaw,top})
const flight=(x,z,n,rise,going,flat)=>{for(let i=0;i<n;i++)step(x,z+i*going,z+(2*n-i)*going+flat,(i+1)*rise)}
lane('open')
lane('kerb 0.15',x=>step(x,3,8,.15))
lane('ledge 0.25',x=>step(x,3,8,.25))
lane('ledge 0.40',x=>step(x,3,8,.4))
lane('stairs',x=>flight(x,3,10,.16,.3,3))
lane('ramp 10 deg',x=>ramps.push({x,z0:3,z1:9,w:2,angle:10*Math.PI/180}))
lane('wall, straight',x=>wall(x,4.2,2,.2))
lane('wall, 30 deg',x=>wall(x,5,3.5,.2,Math.PI/3))
lane('inside corner',x=>{wall(x+1.4,5,2.5,.2,Math.PI/4);wall(x-1.4,5,2.5,.2,-Math.PI/4)})
lane('gap 0.70',x=>{wall(x-1.35,4,1,.2);wall(x+1.35,4,1,.2)})
lane('gap 0.60',x=>{wall(x-1.3,4,1,.2);wall(x+1.3,4,1,.2)})
lane('thin post',x=>wall(x+.1,4,.05,.05))
lane('bench, jump',x=>wall(x,4.5,1.5,.25,0,.45),{jump:3})
lane('kerb 0.10',x=>step(x,8,16,.1))
lane('crate')
lane('throw',x=>wall(x,9,3,.1))
lane('door',x=>wall(x,6,1,.025))
lane('stack')
lane('field',null)
at+=60
export const size=at
/** Middles of the floor pieces, 10 by 50 m. */
export const tiles=[];for(let x=-10;x<size;x+=10)for(const z of [-50,0,50,100])tiles.push([x,z])
/** Floor height, as the game asks for it. */
export function ground({x,z}){
  let y=0
  for(const s of steps)if(s.top>y&&Math.abs(x-s.x)<=s.w&&Math.abs(z-s.z)<=s.d)y=s.top
  for(const r of ramps)if(Math.abs(x-r.x)<=r.w&&z>=r.z0&&z<=r.z1)y=Math.max(y,(z-r.z0)*Math.tan(r.angle))
  return y
}
export const blocks=()=>walls.map(b=>({x:b.x,z:b.z,top:b.top,c:Math.cos(b.yaw),s:Math.sin(b.yaw),w:b.w,d:b.d}))
/** How deep a circle stands in the walls, metres. */
export function depth(p,r,list=walls){
  let most=0
  for(const b of list){if((p.y??0)>=b.top)continue;const c=Math.cos(b.yaw),s=Math.sin(b.yaw),x=p.x-b.x,z=p.z-b.z,u=c*x-s*z,v=s*x+c*z,a=u-Math.max(-b.w,Math.min(b.w,u)),h=v-Math.max(-b.d,Math.min(b.d,v)),d=Math.hypot(a,h);most=Math.max(most,d?r-d:r+Math.min(b.w-Math.abs(u),b.d-Math.abs(v)))}
  return most
}
/** The game's speeds, for the walkers of the libraries. */
export const SPEED={walk:2.2,run:6.4,sprint:8},GRAVITY=12,JUMP=4.6
export function drive(v,x,z,cruise,h){const tx=x*cruise,tz=z*cruise,dx=tx-v.x,dz=tz-v.z,l=Math.hypot(dx,dz),rate=tx*v.x+tz*v.z<0||!cruise||(!x&&!z)?32:cruise>7?18:14,k=l?Math.min(1,rate*h/l):0;v.x+=dx*k;v.z+=dz*k}
export const BIKE={reach:.565,radius:.3,kerb:.125,gain:3}
