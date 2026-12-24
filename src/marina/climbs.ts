// ENV_88 • The climbs of Ugarte, Moral and San Agustín from La Marina: concrete
// road, stepped sidewalks with yellow kerbs, the walls and houses along them,
// and the service station on the corner of San Agustín.
//
// Rodrigo's pictures of 23 December 2026 show which kind of front stands where.
// They were looked at only: nothing is copied or traced, and names, logos,
// painted walls and people are left out. Every size here is an ESTIMATE.
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu'
import type {streetBatch} from '../streetFacade'
import {near,widths} from '../chili/layout'
import {forecourt,fromForecourt,height,street,toForecourt} from '../bolivar/layout'
import {bends,carriage,half,lane,station,treads,type Climb,type Flank} from './plan'
import {chance,type Brush} from '../chili/park'

type Batch=ReturnType<typeof streetBatch>
const climbs=['ugarte','moral','agustin'] as const,flanks=['south','north'] as const
const sign=(f:Flank)=>f==='south'?1:-1
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
/** Where the new road begins, past the corners of Villalba and Cruz Verde. */
const first=8
const yellow=0xc99b2e

// ---- Road and sidewalks
/** Metres along a street at which a line beside it reaches La Marina. */
const ends=new Map<string,number>()
export function mouth(way:Climb,u:number){
  const k=way+u.toFixed(3),known=ends.get(k)
  if(known!==undefined)return known
  const at=lane(way,u),free=(s:number)=>{const p=at(s);return near('east',p.x,p.z).d-widths.park+.05}
  let lo=60
  while(free(lo+1)>0)lo++
  let hi=lo+1
  for(let i=0;i<20;i++){const m=(lo+hi)/2;if(free(m)>0)lo=m;else hi=m}
  ends.set(k,lo)
  return lo
}
/** Part of San Agustín's south sidewalk that lies open to the forecourt. */
const opening=(()=>{
  const at=lane('agustin',half.agustin-.02),open=(s:number)=>{const p=at(s);return Math.abs(toForecourt(p.x,p.z).side)<station.half}
  let a=140;while(!open(a))a+=.1
  let b=a;while(open(b))b+=.1
  return [a,b] as const
})()
/** Inside the ground drawn here, for the paving of the other streets. Positive inside. */
export function own(x:number,z:number,s:number,d:number,way:Climb|undefined){
  const {side,out}=toForecourt(x,z),yard=x<-405&&x>-450&&z<-38&&z>-80?Math.min(station.half+.6-Math.abs(side),out,forecourt.end+.6-out):-9
  return Math.max(yard,way?Math.min(s-first,half[way]+.5-d):-9)
}
type P=readonly [number,number,number]
/** Slabs of the road and the sidewalks. Their own measure keeps the joints square to the street. */
export function climbWalks(){
  const pos:number[]=[],uvs:number[]=[],index:number[]=[]
  const quad=(p:readonly [P,P,P,P],uv:readonly (readonly [number,number])[])=>{
    const n=pos.length/3
    for(let i=0;i<4;i++){pos.push(...p[i]!);uvs.push(...uv[i]!)}
    // Seen from above, or from below the street for a riser.
    const [a,b,c]=p,up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    index.push(...(up>=0?[n,n+1,n+2,n,n+2,n+3]:[n,n+2,n+1,n,n+3,n+2]))
  }
  for(const way of climbs){
    const r=carriage[way],cuts=[-r-.1,-r/3,r/3,r+.1],lines=cuts.map(u=>lane(way,u)),last=cuts.map(u=>mouth(way,u)),stop=Math.floor((Math.min(...last)-first)/2)*2+first
    const rows=Array.from({length:(stop-first)/2+1},(_,i)=>cuts.map(()=>first+i*2))
    for(let i=1;i<=6;i++)rows.push(last.map(e=>mix(stop,e,i/6)))
    // The road, in big cast slabs.
    for(let i=1;i<rows.length;i++)for(let j=1;j<cuts.length;j++){
      const at=(row:number[],k:number):P=>{const {x,z}=lines[k]!(row[k]!);return [x,street(x,z)+.004,z]}
      const uv=(row:number[],k:number)=>[cuts[k]!/22,row[k]!/22] as const
      quad([at(rows[i-1]!,j-1),at(rows[i-1]!,j),at(rows[i]!,j),at(rows[i]!,j-1)],[uv(rows[i-1]!,j-1),uv(rows[i-1]!,j),uv(rows[i]!,j),uv(rows[i]!,j-1)])
    }
    for(const side of flanks){
      const k=sign(side),a=lane(way,k*(r+.16)),b=lane(way,k*(half[way]+.3))
      const strip=(s0:number,s1:number,t0:number,t1:number,y0?:number,y1?:number)=>{
        const p=a(s0),q=b(t0),c=b(t1),d=a(s1),lift=.006
        const y=(o:{x:number,z:number},u:number,given?:number)=>given===undefined?height(...inward(way,side,u,o))+lift:given+.13+lift
        quad([[p.x,y(p,s0,y0),p.z],[q.x,y(q,t0,y0),q.z],[c.x,y(c,t1,y1),c.z],[d.x,y(d,s1,y1),d.z]],[[r/9,s0/9],[half[way]/9,t0/9],[half[way]/9,t1/9],[r/9,s1/9]])
      }
      for(const [s0,s1,y0,y1] of pieces(way,side)){
        const n=Math.max(1,Math.ceil((s1-s0)/3))
        for(let i=0;i<n;i++){
          const f=mix(s0,s1,i/n),t=mix(s0,s1,(i+1)/n)
          strip(f,t,f,t,y0===undefined?undefined:mix(y0,y1!,i/n),y1===undefined?undefined:mix(y0!,y1,(i+1)/n))
        }
      }
      const e0=mouth(way,k*(r+.16)),e1=mouth(way,k*(half[way]+.02)),s=Math.min(e0,e1)-.5
      for(let i=0;i<5;i++)strip(mix(s,e0,i/5),mix(s,e0,(i+1)/5),mix(s,e1,i/5),mix(s,e1,(i+1)/5))
      // Risers.
      for(const t of risers(way,side)){const [p,q]=k>0?[b(t.s),a(t.s)]:[a(t.s),b(t.s)];quad([[p.x,t.low+.13,p.z],[p.x,t.high+.136,p.z],[q.x,t.high+.136,q.z],[q.x,t.low+.13,q.z]],[[r/9,0],[r/9,.05],[half[way]/9,.05],[half[way]/9,0]])}
    }
  }
  // The forecourt, from the kerb of the street to its back wall.
  const n=10,m=12,edge=(v:number)=>{let lo=0,hi=8;const f=(o:number)=>{const p=fromForecourt(v,o);return fromMiddle(p.x,p.z)<half.agustin+.22};for(let i=0;i<20;i++){const c=(lo+hi)/2;if(f(c))lo=c;else hi=c}return lo}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const at=(a:number,b:number):P=>{const v=mix(-station.half,station.half,a/n),{x,z}=fromForecourt(v,mix(edge(v),forecourt.end,b/m));return [x,street(x,z)+.005,z]}
    quad([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],[[i/n*1.2,j/m*1.4],[(i+1)/n*1.2,j/m*1.4],[(i+1)/n*1.2,(j+1)/m*1.4],[i/n*1.2,(j+1)/m*1.4]])
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('uv',new Float32BufferAttribute(uvs,2)).setIndex(index)
  g.computeVertexNormals()
  return g
}
const middle=lane('agustin',0)
function fromMiddle(x:number,z:number){
  // The forecourt lies beside two pieces of the street. The nearer one counts.
  let d=Infinity
  for(let s=150;s<206;s+=.5){const p=middle(s);d=Math.min(d,Math.hypot(p.x-x,p.z-z))}
  return d
}
/** A point just inside the sidewalk, so its height is not read across the wall or the kerb. */
function inward(way:Climb,side:Flank,s:number,o:{x:number,z:number}):[number,number]{
  const m=lane(way,sign(side)*(carriage[way]+half[way])/2)(s)
  return [mix(o.x,m.x,.03),mix(o.z,m.z,.03)]
}
/** Pieces of one sidewalk between La Marina and the corner: from, to, and their levels where it is stepped. */
function pieces(way:Climb,side:Flank){
  const k=sign(side),end=Math.min(mouth(way,k*(carriage[way]+.16)),mouth(way,k*(half[way]+.02)))-.5,list=treads[way][side],out:(readonly [number,number,number?,number?])[]=[]
  let s=first
  for(const t of list){if(t.from>s+.01)out.push([s,t.from]);out.push([t.from,t.to,t.a,t.b]);s=t.to}
  const cuts=way==='agustin'&&side==='south'?[opening[0]-1.5,opening[0],opening[1],opening[1]+1.5].filter(c=>c>s&&c<end):[]
  for(const c of [...cuts,end]){out.push([s,c]);s=c}
  return out
}
function risers(way:Climb,side:Flank){
  const list=treads[way][side]
  return list.slice(1).flatMap((t,i)=>{const high=list[i]!.b;return high-t.a>.01?[{s:t.from,low:t.a,high}]:[]})
}
/** Yellow kerbs. Their faces reach down to the road and their tops follow the steps. */
export function kerbs(m:Brush){
  for(const way of climbs)for(const side of flanks){
    const k=sign(side),r=carriage[way],a=lane(way,k*r),b=lane(way,k*(r+.17))
    const face=(p:P[])=>m.face(k>0?p:[...p].reverse(),yellow,'road')
    const end=Math.min(mouth(way,k*r),mouth(way,k*(r+.17)))
    for(const [s0,to,y0,y1] of [...pieces(way,side),[pieces(way,side).at(-1)![1],end] as const]){
      const n=Math.max(1,Math.ceil((to-s0)/2))
      for(let i=0;i<n;i++){
        const f=mix(s0,to,i/n),t=mix(s0,to,(i+1)/n),p=a(f),q=a(t),c=b(t),d=b(f)
        const y=(s:number,o:{x:number,z:number},u:number)=>y0===undefined?height(...inward(way,side,s,o))+.012:mix(y0,y1!,u)+.142
        const Y=y(f,d,i/n),Z=y(t,c,(i+1)/n)
        face([[p.x,street(p.x,p.z)-.16,p.z],[q.x,street(q.x,q.z)-.16,q.z],[q.x,Z,q.z],[p.x,Y,p.z]])
        face([[p.x,Y,p.z],[q.x,Z,q.z],[c.x,Z,c.z],[d.x,Y,d.z]])
      }
    }
    for(const t of risers(way,side)){const p=a(t.s),d=b(t.s);face([[d.x,t.low+.13,d.z],[d.x,t.high+.142,d.z],[p.x,t.high+.142,p.z],[p.x,t.low+.13,p.z]])}
  }
}

// ---- Fronts
type Wall={kind:'wall',from:number,to:number,/** Over the street. */high:number,tint:number,base?:number,stone?:boolean,cap?:number,gate?:boolean,/** Metres between buttresses. */piers?:number}
type House={kind:'house',from:number,to:number,/** Over the street at its upper end. */high:number,tint:number,base?:number,stone?:boolean,
  /** Rows of windows: height of the sill over the upper end, width, height, metres between, barred. */
  rows?:readonly (readonly [number,number,number,number,boolean?])[],
  /** Doors: metres from the upper end, width, height, colour, arched. */
  doors?:readonly (readonly [number,number,number,number,boolean?])[],cap?:number,deep?:number,/** Bare brick on the sides. */sides?:number,tiles?:boolean,piers?:number}
type Front=Wall|House
const cream=0xe9e2d2,white=0xf6f3ea,stone=0xe3d9c6,salmon=0xc9736b,grey=0xb9b7b2,brick=0xa9775f,dark=0x3a3734,wood=0x6b3324,iron=0x292929,glass=0x2f3437,blue=0x6d8fae,ochre=0xc08a3a
const fronts:Record<Climb,Record<Flank,readonly Front[]>>={
  ugarte:{
    south:[
      {kind:'wall',from:4.6,to:24,high:4.9,tint:stone,stone:true,base:0x8f867a},
      {kind:'house',from:24,to:47,high:4.6,tint:salmon,rows:[[2.9,2.6,.9,3.8,true]],doors:[[19.6,3,2.6,dark]],piers:0xf0ece2,cap:0xf0ece2},
      {kind:'house',from:47,to:62,high:7.8,tint:salmon,rows:[[4.4,.9,2.2,3.7]],doors:[[4,2.6,3.2,wood,true],[11,2.6,3.2,wood,true]],piers:0xd9d8d3,cap:0xd9d8d3,base:dark,sides:brick},
      {kind:'wall',from:62,to:80,high:2.7,tint:salmon,base:dark,cap:0xa85d56},
      {kind:'wall',from:80,to:92,high:3.1,tint:0xa9c0c9},
      {kind:'wall',from:92,to:95.6,high:2.6,tint:iron,gate:true},
      {kind:'house',from:95.6,to:200,high:6.8,tint:white,base:ochre,rows:[[3.4,2.6,1.5,4.2,true]],cap:0xb5876c,sides:brick},
    ],
    north:[
      {kind:'wall',from:4.6,to:20,high:4.7,tint:stone,stone:true,base:0x5e5850},
      {kind:'house',from:20,to:36,high:5.2,tint:stone,stone:true,base:0x4c4742,rows:[[1.9,1,1.7,4.6,true]],doors:[[2.4,1.3,2.5,wood]],cap:0xcfc4b0},
      {kind:'house',from:36,to:62,high:6.6,tint:0xe8dfcc,stone:true,base:0x4c4742,rows:[[1.1,1,1.5,3.7,true],[3.9,1,1.5,3.7,true]],cap:0xcfc4b0,tiles:true},
      {kind:'wall',from:62,to:67,high:2.5,tint:iron,gate:true},
      {kind:'wall',from:67,to:82,high:1.7,tint:brick},
      {kind:'wall',from:82,to:91,high:2.5,tint:0x8f9072},
      {kind:'wall',from:91,to:95,high:2.7,tint:white,gate:true},
      {kind:'house',from:95,to:200,high:5.6,tint:0x55555a,deep:7},
    ],
  },
  moral:{
    south:[
      {kind:'house',from:4.6,to:20,high:6.8,tint:0xd8d8d6,base:dark,rows:[[3.9,1.3,1.4,3.8]],doors:[[5,2.6,2.7,dark],[11,1.1,2.3,wood]]},
      {kind:'wall',from:20,to:30,high:3.6,tint:cream,stone:true,base:0xa79b87},
      {kind:'wall',from:30,to:34,high:3,tint:0xa9aba6,gate:true},
      {kind:'wall',from:34,to:45,high:3.4,tint:white,stone:true},
      {kind:'house',from:45,to:52,high:3.5,tint:0xe4b3a0,base:0xb5564c,doors:[[3,1,2.2,dark]],deep:5},
      {kind:'wall',from:52,to:74,high:2.9,tint:0xe4e0d6,base:0xb8b1a4},
      {kind:'wall',from:74,to:112,high:3.1,tint:0xdcd8cf,base:0xb0aa9e},
      {kind:'wall',from:112,to:200,high:3,tint:white,base:0x9c958a},
    ],
    north:[
      {kind:'house',from:4.6,to:22,high:4.8,tint:stone,stone:true,base:0x9a917f,rows:[[1.9,1.1,1.6,5.2,true]],doors:[[12.6,1.5,2.7,wood,true]],cap:0xcfc4b0},
      {kind:'house',from:22,to:36,high:4.4,tint:white,rows:[[1.6,1.1,1.7,7,true]],doors:[[11,3,3,0x7a2f28]],cap:0xe6e0d2},
      {kind:'house',from:36,to:54,high:4.2,tint:cream,base:dark,rows:[[1.7,1.3,1.1,6]],doors:[[9.5,1.1,2.2,0x4a2721],[13.4,1.1,2.2,dark]]},
      {kind:'wall',from:54,to:70,high:3.5,tint:white,stone:true,cap:0x4c4f4e},
      {kind:'house',from:70,to:85,high:3.8,tint:0xcfccc6,doors:[[3.4,3.4,2.6,0x868a89],[10.6,1.3,2.3,dark]]},
      {kind:'wall',from:85,to:91,high:3.2,tint:white,base:0xb07a72},
      {kind:'house',from:91,to:200,high:6.2,tint:white,base:0x4f5b4e,rows:[[1.5,1,1.3,4.4,true],[4.1,.95,1.2,4.4]],doors:[[6.6,1.1,2.3,0x8c6a33],[22,1.1,2.3,wood],[36,1.1,2.3,wood]]},
    ],
  },
  agustin:{
    south:[
      // Cruz Verde opens here up to its corner at 9.2 m (ENV_89).
      {kind:'wall',from:9.2,to:20,high:5,tint:stone,stone:true,base:0xa79b87},
      {kind:'house',from:20,to:42,high:5.4,tint:white,stone:true,rows:[[3.4,2.4,1.3,5.4]],doors:[[16,1.1,2.2,dark,true]],cap:0xe2dccd},
      {kind:'house',from:42,to:64,high:6.2,tint:0xded8cc,rows:[[1.5,1.1,1.3,3.7,true],[4.2,1.6,1.2,3.7]],doors:[[2.4,1.1,2.2,wood],[13.6,1.1,2.2,wood]]},
      {kind:'house',from:64,to:72,high:5.6,tint:stone,stone:true,doors:[[4,3.4,3.9,iron,true]]},
      {kind:'house',from:72,to:90,high:5.4,tint:0xe9e6df,rows:[[.9,2.2,1.5,3.8,true],[3.6,2.8,1.3,4.6]],doors:[[2,1.2,2.2,dark]]},
      {kind:'wall',from:90,to:126,high:4.3,tint:white,stone:true,cap:0xe2dccd},
      {kind:'wall',from:126,to:144,high:3.9,tint:0xcfc4b0,stone:true,cap:0xb9ae9b},
      {kind:'house',from:144,to:157,high:4.6,tint:0xe6e2da,base:0xb9ae9b,doors:[[3,2.2,2.9,dark,true],[8.4,2.2,2.9,dark,true]]},
      {kind:'wall',from:157,to:opening[0],high:3,tint:0x7c8083},
      {kind:'wall',from:opening[1],to:220,high:.75,tint:0x7f97ae},
    ],
    north:[
      {kind:'wall',from:4.6,to:20,high:5,tint:stone,stone:true,base:0x5e5850},
      {kind:'house',from:20,to:40,high:5.8,tint:white,rows:[[3.7,1.5,1.4,4.6]],doors:[[4,3,2.6,wood],[12.4,3.2,3,0x7b4a2e,true]]},
      {kind:'house',from:40,to:62,high:6.2,tint:white,stone:true,rows:[[1.5,1.1,1.3,4.8,true],[4.2,1.7,1.4,4.8,true]],doors:[[9.8,3,2.6,wood]]},
      {kind:'wall',from:62,to:98,high:4.3,tint:0xeef0ef,piers:3},
      {kind:'wall',from:98,to:116,high:4.7,tint:0xe6dcc4,cap:0xd2c6ac},
      {kind:'house',from:116,to:142,high:7.2,tint:0xf0f0ee,rows:[[1.5,1.3,1.4,4.8,true],[4.6,1.3,1.4,4.8,true]],doors:[[7.6,3.4,3,0x33383c]]},
      {kind:'house',from:142,to:172,high:9.6,tint:grey,rows:[[1.6,2.2,1.3,3.3],[4.6,2.2,1.3,3.3],[7.3,2.2,1.3,3.3]],sides:brick,deep:6.4},
      {kind:'wall',from:172,to:220,high:2.7,tint:white,base:0xb9b4aa},
    ],
  },
}

/** Boxes with the call of the street's own batch. Cut stone goes there, and paint, brick, glass and lamps go to the plainer finish of the houses by the river. */
function painter(stone:Batch,paint:Brush){
  let n=0
  const box=(x:number,y:number,z:number,nx:number,nz:number,w:number,h:number,d:number,tint:number,kind?:Parameters<Batch['box']>[9],_jambs=0,_light=0,slope=0)=>{
    if(kind){stone.box(x,y,z,nx,nz,w,h,d,tint,kind,0,0,slope);return}
    const at=(u:number,v:number,t:number):P=>[x+nz*u+nx*v,y+t+slope*v,z-nx*u+nz*v],c=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]] as const
    const use=tint===brick?'brick':tint===glass?chance(n+++4200)<.3?'lit':'glass':tint===0xffdda2?'lit':'wall',dye=use==='lit'&&tint===glass?0x4a4237:tint
    for(let i=0;i<4;i++){const a=c[i]!,b=c[(i+1)%4]!;paint.face([at(a[0],a[1],-h/2),at(b[0],b[1],-h/2),at(b[0],b[1],h/2),at(a[0],a[1],h/2)],dye,use)}
    paint.face(c.map(([u,v])=>at(u,v,h/2)),dye,use)
    if(tint===0xffdda2||h<.9&&w>3&&d>3)paint.face([...c].reverse().map(([u,v])=>at(u,v,-h/2)),dye,use)
  }
  /** The round head of a door, facing the street. */
  const arch=(x:number,y:number,z:number,nx:number,nz:number,r:number,tint:number)=>
    paint.face(Array.from({length:13},(_,i):P=>{const a=Math.PI*i/12,u=r*Math.cos(a);return [x+nz*u,y+r*Math.sin(a),z-nx*u]}),tint,'wall')
  return {box,arch}
}
export function drawClimb(batch:Batch,paint:Brush,way:Climb){
  const m=painter(batch,paint)
  for(const side of flanks){
    const k=sign(side),line=lane(way,k*half[way]),end=mouth(way,k*half[way])
    // Nearest point of the front to a distance, its direction along the wall down the hill and into the street.
    const at=(s:number,back=0)=>{const p=line(s),nx=-k*p.tz,nz=k*p.tx;return {x:p.x+nx*-back,z:p.z+nz*-back,nx,nz,tx:p.tx,tz:p.tz}}
    const ground=(s:number)=>{const p=line(s);return street(p.x,p.z)}
    /** On the sidewalk before a door. */
    const step=(p:{x:number,z:number,nx:number,nz:number}):[number,number]=>[p.x+p.nx*.35,p.z+p.nz*.35]
    /** A slab that leans with the street: from, to, foot and top over the street, thickness and how far it stands out. */
    const lean=(a:number,b:number,foot:number,top:number,thick:number,out:number,tint:number,kind?:'ashlar'|'plinth')=>{
      const cuts=[a,...bends(way).filter(s=>s>a+.8&&s<b-.8),b]
      for(let i=1;i<cuts.length;i++){
        const n=Math.ceil((cuts[i]!-cuts[i-1]!)/7)
        for(let j=0;j<n;j++){
          const s=mix(cuts[i-1]!,cuts[i]!,j/n),t=mix(cuts[i-1]!,cuts[i]!,(j+1)/n),p=at(s),q=at(t),l=Math.hypot(q.x-p.x,q.z-p.z),y0=ground(s),y1=ground(t),off=thick/2-out
          m.box((p.x+q.x)/2-p.nx*off,(y0+y1)/2+(foot+top)/2,(p.z+q.z)/2-p.nz*off,(q.x-p.x)/l,(q.z-p.z)/l,thick,top-foot,l+.02,tint,kind,0,0,(y1-y0)/l)
        }
      }
    }
    // Beside a front without a base it stands out at the end as well, so it does not share the plane of the wall (ENV_89).
    const row=fronts[way][side],bare=(f:Front|undefined)=>!f||f.kind==='wall'&&!!f.gate||f.base===undefined
    const first=(f:Front)=>bare(row[row.indexOf(f)-1])?.04:0,last=(f:Front)=>f.to>=end||bare(row[row.indexOf(f)+1])?.04:0
    for(const f of row){
      const from=f.from,to=Math.min(f.to,end)
      if(to-from<.3)continue
      if(f.kind==='wall'){
        if(f.gate){
          // A gate between two posts: bars of iron, or a plain sheet.
          for(const s of [from+.12,to-.12])lean(s-.12,s+.12,-.3,f.high+.25,.3,0,f.tint===iron?iron:0xe9e5da)
          if(f.tint===iron)for(let s=from+.3;s<to-.3;s+=.32)lean(s-.02,s+.02,.12,f.high,.04,-.1,iron)
          else lean(from+.24,to-.24,.12,f.high,.08,-.08,f.tint)
          for(const y of [.35,f.high-.3])lean(from+.24,to-.24,y,y+.07,.07,-.07,f.tint===iron?iron:0xc9c7bf)
          continue
        }
        lean(from,to,-1.6,f.high,.45,0,f.tint,f.stone?'ashlar':undefined)
        if(f.base!==undefined)lean(from-(first(f)||-.015),to+(last(f)||-.015),-.3,.75,.54,.07,f.base,f.stone?'ashlar':undefined)
        if(f.cap!==undefined)lean(from,to,f.high,f.high+.14,.6,.06,f.cap)
        if(f.piers)for(let s=from+f.piers;s<to-.5;s+=f.piers)lean(s-.2,s+.2,-.3,f.high+.05,.5,.12,f.tint)
        continue
      }
      house(f,from,to)
    }
    function house(f:House,from:number,to:number){
      const cuts=[from,...bends(way).filter(s=>s>from+2&&s<to-2),to],y=ground(from),deep=f.deep??7,kind=f.stone?'ashlar' as const:undefined
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1]!,b=cuts[i]!,p=at(a),q=at(b),l=Math.hypot(q.x-p.x,q.z-p.z),tx=(q.x-p.x)/l,tz=(q.z-p.z)/l,nx=-k*tz,nz=k*tx,low=Math.min(ground(a),ground(b))-1.4,X=(p.x+q.x)/2,Z=(p.z+q.z)/2
        // Long houses step down with the street, so they do not grow into towers.
        const top=y+f.high-Math.max(0,(y-ground((a+b)/2))-2.2)
        m.box(X-.4*nx,(low+top)/2,Z-.4*nz,nx,nz,l+.02,top-low,.8,f.tint,kind)
        // The mass behind keeps off the corner of Villalba and the sidewalk of La Marina.
        let s=from<6?1.8:0,e=l
        const free=(u:number)=>{const X=p.x+tx*u-nx*deep,Z=p.z+tz*u-nz*deep;return near('east',X,Z).d>widths.park+.4}
        while(e>s+1&&!free(e))e-=.25
        m.box(p.x+tx*(s+e)/2-nx*(deep/2+.35),(low+top)/2-.12,p.z+tz*(s+e)/2-nz*(deep/2+.35),nx,nz,e-s,top-low-.2,deep-.7,f.sides??f.tint,kind)
        if(f.cap!==undefined)m.box(X-.36*nx,top+.09,Z-.36*nz,nx,nz,l+.06,.18,1,f.cap)
        if(f.tiles)m.box(p.x+tx*(s+e)/2-nx*(deep/2-.1),top+.28,p.z+tz*(s+e)/2-nz*(deep/2-.1),nx,nz,e-s+.5,.24,deep+.8,0x9a5b43)
        // Next to another base it stops 15 mm inside the end of the house, whose side stays in one colour (ENV_90).
        if(f.base!==undefined)lean(i===1?a-(first(f)||-.015):a,i===cuts.length-1?b+(last(f)||-.015):b,-.3,.85,.9,.05,f.base,kind)
        if(f.piers!==undefined)for(let s=0;s<=l;s+=3.75)m.box(p.x+tx*Math.min(l-.16,Math.max(.16,s))-.3*nx,(low+top)/2,p.z+tz*Math.min(l-.16,Math.max(.16,s))-.3*nz,nx,nz,.32,top-low,.8,f.piers)
        const put=(s:number,Y:number,w:number,h:number,d:number,out:number,tint:number)=>m.box(p.x+tx*(s-a)+nx*out,Y,p.z+tz*(s-a)+nz*out,nx,nz,w,h,d,tint)
        const doors=(f.doors??[]).map(([s,w,h,t,arch])=>({s:from+s,w,h,t,arch})).filter(d=>d.s-d.w/2>a&&d.s+d.w/2<b)
        for(const d of doors){
          const foot=height(...step(at(d.s)))+.02,rise=d.arch?d.w/2:0,straight=d.h-rise
          put(d.s,foot+straight/2,d.w,straight,.12,-.02,d.t)
          if(d.arch)m.arch(p.x+tx*(d.s-a)+nx*.04,foot+straight,p.z+tz*(d.s-a)+nz*.04,nx,nz,rise,d.t)
          else put(d.s,foot+d.h+.09,d.w+.3,.18,.16,-.01,f.stone?0xcfc4b0:0xd9d4c8)
          if(d.w>2)put(d.s,foot+straight/2,.05,straight,.15,-.02,dark)
        }
        for(const [sill,w,h,every,bars] of f.rows??[]){
          const n=Math.floor((l-1.2)/every)
          for(let i=0;i<n;i++){
            const s=a+(l-(n-1)*every)/2+i*every,here=ground(s),Y=top-f.high+sill+h/2
            // Not over a door, not below the sidewalk and not a storey over it for the lowest row.
            if(doors.some(d=>Math.abs(d.s-s)<(d.w+w)/2+.2&&Y-h/2<here+d.h+.35)||Y-h/2<here+.7)continue
            put(s,Y,w,h,.06,-.02,glass);put(s,Y-h/2-.06,w+.26,.12,.2,0,f.stone?0xcfc4b0:0xe2ddd0);put(s,Y+h/2+.06,w+.2,.12,.14,-.01,f.stone?0xcfc4b0:0xe2ddd0)
            if(bars)for(let u=-w/2;u<=w/2+.01;u+=w/Math.max(3,Math.round(w/.3)))put(s+u,Y,.028,h+.04,.03,.06,iron)
            else put(s,Y,.05,h,.04,.02,0xe2ddd0)
          }
        }
      }
    }
  }
  for(const p of poles(way)){
    const y=height(p.x,p.z)
    m.box(p.x,y+3.5,p.z,p.nx,p.nz,.2,7,.2,0xb4b0a6);m.box(p.x,y+.75,p.z,p.nx,p.nz,.22,1.5,.22,0x33322f)
    m.box(p.x+p.nx*.75,y+6.75,p.z+p.nz*.75,p.nx,p.nz,.07,.07,1.6,0x8f918f);m.box(p.x+p.nx*1.6,y+6.7,p.z+p.nz*1.6,p.nx,p.nz,.2,.1,.5,0xffdda2)
  }
  if(way==='agustin')serviceStation(m)
}
/** Concrete posts with one lamp each, on alternate sides of the road. */
function poles(way:Climb){
  const out:{x:number,z:number,nx:number,nz:number}[]=[]
  for(let s=16,i=0;s<mouth(way,0)-6;s+=25,i++){
    const side=flanks[i%2]!,k=sign(side)
    if(side==='south'&&way==='agustin'&&s>opening[0]-3&&s<opening[1]+3)continue
    const p=lane(way,k*(carriage[way]+.34))(s)
    out.push({x:p.x,z:p.z,nx:k*p.tz,nz:-k*p.tx})
  }
  return out
}
export const climbLamps=()=>[...climbs.flatMap(poles).map(p=>({x:p.x+p.nx*1.6,z:p.z+p.nz*1.6})),...[-6,0].flatMap(v=>[15,23].map(o=>{const {x,z}=fromForecourt(v,o);return {x,z}}))]

/** A plain station in the colours of the pictures. It carries no name, sign or price. */
function serviceStation(m:Pick<Batch,'box'>){
  const box=(side:number,out:number,foot:number,top:number,w:number,d:number,tint:number,at?:number)=>{
    const {x,z,nx,nz}=fromForecourt(side,out),y=at??street(x,z)
    m.box(x,y+(foot+top)/2,z,nx,nz,w,top-foot,d,tint)
  }
  const H=station.half,L=forecourt.end,c=forecourt.canopy,level=(()=>{const p=fromForecourt(c.side,c.out);return street(p.x,p.z)})()
  // Canopy: white with a yellow underside and band.
  box(c.side,c.out,c.low+.08,c.high,c.width,c.deep,white,level);box(c.side,c.out,c.low,c.low+.08,c.width-.3,c.deep-.3,0xd9a441,level);box(c.side,c.out,c.low+.12,c.low+.34,c.width+.06,c.deep+.06,0xd07a2d,level)
  for(const v of [-2.4,2.4])for(const o of [-3.4,0,3.4])box(c.side+v,c.out+o,c.low-.05,c.low+.01,.7,.7,0xffdda2,level)
  for(const t of forecourt.things){
    if(t.id==='post')box(t.side,t.out,-.1,c.low+.1,t.width,t.deep,0x5d6673)
    else if(t.id==='pump'){box(t.side,t.out,0,.16,1.3,2,0xb8b4aa);box(t.side,t.out,.16,t.top,t.width,t.deep,0xd8dadb);box(t.side,t.out,1.15,1.65,t.width+.03,t.deep-.3,0x22303f);box(t.side,t.out,t.top,t.top+.3,t.width+.08,t.deep+.08,0x35598c)}
    else{box(t.side,t.out,-.1,t.top-.12,t.width,t.deep,0x7f97ae);box(t.side,t.out,t.top-.12,t.top+.28,t.width-.3,t.deep-.3,0x46602f);for(let i=0;i<9;i++)box(t.side-3.7+i*.92,t.out+(i%2?.3:-.3),t.top+.26,t.top+.36,.2,.2,0xb5392c)}
  }
  // Walls round the yard, with a row of plain orange panels, and a low open wash house at the back.
  for(const [side,out,w,d] of [[0,L+.2,2*H+1,.4],[-H-.2,(L+4)/2,.4,L-3]] as const)box(side,out,-1.2,3,w,d,0x7c8083)
  for(let i=0;i<6;i++)box(-H+2.2+i*2.3,L-.02,1.7,2.3,1.7,.06,0xcf6a33)
  box(7.4,L-2.6,2.9,3.6,9.4,4.6,0xc2482f);box(7.4,L-2.6,2.82,2.9,9,4.2,0xe6e2da)
  // The block on the corner: two white storeys with dark glass, and a low red shop beside it.
  box(H+4.4,14.5,-2.6,7.2,8.4,9.6,white);box(H+.14,13.4,.9,6.2,.1,3.4,glass);box(H+4.4,9.66,.9,6.2,3.6,.1,glass)
  box(H+4.9,22.4,-2.6,3.4,7.4,6,0xb8322c);box(H+1.16,22.4,.3,2.3,.1,2.6,glass);box(H+.25,(L+19.6)/2,-1.4,1.2,.4,L-19,0x7f97ae)
  box(H+.2,7.6,-.6,.75,.35,3.6,0x7f97ae)
  // The tall sign at the corner, blue and white and without letters.
  box(H+6.2,8.2,-2.6,5.6,1.7,.5,0x2f5fa8);box(H+6.2,8.2,5.6,7.4,1.8,.56,0xe9e7e0);box(H+6.2,8.2,5.9,7.1,1.2,.6,0xdf8a35)
}
