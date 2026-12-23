// ENV_78 • The water of the Río Chili.
//
// One flat sheet that falls 1 in 100. White water stands where the stones, the
// pillars and the banks are, as in the river itself, and the ripples run
// through it. The sky is only a paler colour at low angles, so that the lights
// of the scene decide how bright it is and nothing glows at night.
import {BufferGeometry,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,Mesh,MeshStandardNodeMaterial,RepeatWrapping} from 'three/webgpu'
import {attribute,cameraViewMatrix,float,mix,positionWorld,cameraPosition,texture,time,uv,vec2,vec3,vec4} from 'three/tsl'
import {dice,fromBridge,piers,stones} from './banks'
import {river as whole,toRiver,waterLevel} from './layout'
import {openedMarina} from '../bolivar/mode'
import {river as south} from '../marina/plan'
import {piers as arches} from '../puenteBolognesi/place'

const tau=Math.PI*2
function smooth(map:DataTexture){
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.anisotropy=8
  map.needsUpdate=true
  return map
}
/** Small waves that repeat: slope across (r), slope along (g) and height (b). */
function waves(){
  const n=256,rnd=dice(4078),data=new Uint8Array(n*n*4),x=new Float32Array(n*n),y=new Float32Array(n*n),z=new Float32Array(n*n)
  for(let i=0;i<64;i++){
    const f=2+30*(i/64)**1.5,a=rnd()*tau,kx=Math.round(f*Math.cos(a)*.75),ky=Math.round(f*Math.sin(a)*1.1),k=Math.hypot(kx,ky)
    if(!k)continue
    const size=k**-1.15,phase=rnd()*tau
    for(let j=0;j<n*n;j++){
      const t=(kx*(j%n)+ky*Math.floor(j/n))*tau/n+phase,c=Math.cos(t)*size
      x[j]!+=kx*c;y[j]!+=ky*c;z[j]!+=Math.sin(t)*size
    }
  }
  const spread=(v:Float32Array)=>Math.sqrt(v.reduce((s,a)=>s+a*a,0)/v.length)*3
  const [a,b,c]=[spread(x),spread(y),spread(z)],byte=(t:number)=>127.5+127.5*Math.max(-1,Math.min(1,t))
  for(let j=0;j<n*n;j++)data.set([byte(x[j]!/a),byte(y[j]!/b),byte(z[j]!/c),255],4*j)
  return smooth(new DataTexture(data,n,n))
}

let ripples:DataTexture|undefined
/** One sheet of water along a part of the river, `half` wide on each side of its middle. It starts at `begin`, or at the first point. */
function reach(river:readonly (readonly [number,number,number])[],half:number,begin?:readonly [number,number]){
// ---- Metres down the river (v) and across it (u, east positive)
const path=(()=>{
  const lengths=[0]
  for(let i=1;i<river.length;i++)lengths.push(lengths[i-1]!+Math.hypot(river[i]![0]-river[i-1]![0],river[i]![1]-river[i-1]![1]))
  const dir=(i:number)=>{const [a,b]=[river[i]!,river[i+1]!],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l] as const}
  const turn=river.map((_,i)=>{const a=dir(Math.max(0,i-1)),b=dir(Math.min(river.length-2,i)),l=Math.hypot(a[0]+b[0],a[1]+b[1]);return [(a[0]+b[0])/l,(a[1]+b[1])/l] as const})
  return {lengths,turn,long:lengths.at(-1)!}
})()
function station(v:number){
  let i=1
  while(i<river.length-1&&path.lengths[i]!<v)i++
  const k=(v-path.lengths[i-1]!)/(path.lengths[i]!-path.lengths[i-1]!),[a,b]=[river[i-1]!,river[i]!],[p,q]=[path.turn[i-1]!,path.turn[i]!]
  const x=p[0]+(q[0]-p[0])*k,z=p[1]+(q[1]-p[1])*k,l=Math.hypot(x,z)
  return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,flow:[x/l,z/l] as const}
}
const place=(u:number,v:number)=>{const {x,z,flow}=station(v);return [x+flow[1]*u,z-flow[0]*u] as const}
function find(x:number,z:number){
  let v=0,best=Infinity
  for(let i=1;i<river.length;i++){
    const [a,b]=[river[i-1]!,river[i]!],l=path.lengths[i]!-path.lengths[i-1]!
    const k=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l/l)),d=Math.hypot(a[0]+(b[0]-a[0])*k-x,a[1]+(b[1]-a[1])*k-z)
    if(d<best){best=d;v=path.lengths[i-1]!+l*k}
  }
  for(let i=0;i<8;i++){const s=station(v);v+=(x-s.x)*s.flow[0]+(z-s.z)*s.flow[1]}
  const s=station(v)
  return [(x-s.x)*s.flow[1]-(z-s.z)*s.flow[0],v] as const
}

function geometry(){
  const pos:number[]=[],uvs:number[]=[],flow:number[]=[],index:number[]=[],across=[-1,-.55,0,.55,1],n=across.length
  const from=begin?find(...begin)[1]:0,to=path.long-6,rows=Math.ceil((to-from)/5)
  for(let j=0;j<=rows;j++)for(const [i,k] of across.entries()){
    const u=k*half,v=from+(to-from)*j/rows,[x,z]=place(u,v)
    pos.push(x,waterLevel(z),z);uvs.push(u,v);flow.push(...station(v).flow)
    if(i&&j){const d=j*n+i,c=d-1,b=d-n,a=b-1;index.push(a,c,b,b,c,d)}
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('uv',new Float32BufferAttribute(uvs,2)).setAttribute('flow',new Float32BufferAttribute(flow,2)).setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Where white water stands (r), how shallow it is (g) and how rough (b). */
function chart(){
  const w=128,h=2048,white=new Float32Array(w*h),shallow=new Float32Array(w*h),rough=new Float32Array(w*h),rnd=dice(3078)
  const column=(u:number)=>(u+half)/2/half*w,row=(v:number)=>v/path.long*h
  /** Add a shape around a point. a is across and d down the river, in metres. */
  function add(u:number,v:number,side:number,up:number,down:number,shape:(a:number,d:number)=>number,to=white){
    for(let j=Math.max(0,Math.floor(row(v-up)));j<=Math.min(h-1,Math.ceil(row(v+down)));j++)for(let i=Math.max(0,Math.floor(column(u-side)));i<=Math.min(w-1,Math.ceil(column(u+side)));i++){
      const k=j*w+i
      to[k]=Math.max(to[k]!,shape((i+.5)/w*2*half-half-u,(j+.5)/h*path.long-v))
    }
  }
  const bump=(t:number)=>Math.max(0,1-t*t)**2
  // Broken crests: an arc open downstream, sharp above and ragged below. They come in reaches.
  const reach=(v:number)=>.5+.3*Math.sin(v/19+1)+.25*Math.sin(v/7.3)
  const bridge=begin?find(-415.5,-555.7)[1]:find(-532,53)[1]
  for(let i=0;i<5200;i++){
    const v=rnd()*path.long,u=(rnd()*2-1)*12
    if(rnd()>reach(v)+.15+.5*bump((v-bridge)/60))continue
    const size=.28+.95*rnd()**2.4,tail=size*(1.1+2*rnd()),bend=(rnd()-.4)*.9/size,power=.3+.7*rnd()**1.5
    add(u,v,size*1.2,.5+size*.6,tail+size,(a,d)=>{const e=d-bend*a*a;return power*bump(a/size/1.2)*(e<0?bump(e/.4):bump(e/tail))})
    add(u,v,size*2.4,size*2,size*3,(a,d)=>bump(Math.hypot(a/2.4,(d-size*.5)/3)/size),rough)
  }
  for(const s of stones)if(s.wet&&(!openedMarina||begin?s.z<-392:s.z>-408)){
    const [u,v]=find(s.x,s.z),r=s.r
    add(u,v,r*3,r*2.2,r*8,(a,d)=>{
      const ring=bump((Math.hypot(a,d*.9)-r*1.05)/(r*.55))*(d<r*.4?1:.55),open=Math.abs(Math.abs(a)-r*(.95+.16*Math.max(0,d)/r))
      return Math.max(ring,d>0?bump(open/(r*.55))*bump(d/r/8)*.9:0,d>0&&Math.abs(a)<r?bump(d/r/4)*.65:0)
    })
    add(u,v,r*2,r*2,r*3,(a,d)=>bump(Math.hypot(a,d)/r/2)*.8,shallow)
  }
  // The feet of the pillars part the current. Walk around each and leave foam.
  if(begin)for(const [a,b,deep] of piers)for(let t=-deep-.1;t<=deep+11;t+=.3)for(const s of [a-.1,b+.1]){
    const past=Math.max(0,t-deep),[x,z]=fromBridge(s+(s<a?1:-1)*-past*.1,t)
    if(toRiver(x,z).bank>.5)continue
    const [u,v]=find(x,z),fade=(1-past/11)*(.7+.3*rnd())
    add(u,v,1,.6,.8,(p,q)=>fade*bump(Math.hypot(p,q/.8)))
    if(Math.abs(t+deep)<.3)for(let q=a;q<=b;q+=.3){const [m,n]=find(...fromBridge(q,t));add(m,n,.8,1.1,.5,(c,d)=>bump(Math.hypot(c/.8,d/(d<0?1.1:.5))))}
  }
  // ENV_87. The same round the feet of Puente Bolognesi.
  if(!begin)for(const p of arches)for(const [i,q] of p.foot.entries()){
    const r=p.foot[(i+1)%p.foot.length]!,l=Math.hypot(r.x-q.x,r.z-q.z)
    for(let t=0;t<l;t+=.35){const x=q.x+(r.x-q.x)*t/l,z=q.z+(r.z-q.z)*t/l;if(toRiver(x,z).bank<.5)for(const tail of [0,1.2,2.6,4.4]){const [u,v]=find(x,z);add(u,v+tail,.9,.6,.9,(c,d)=>(1-tail/6)*bump(Math.hypot(c/.9,d/.9)))}}
  }
  const data=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++){
    const lap=.4+.35*Math.sin(j*.13)+.35*Math.sin(j*.047+2)
    for(let i=0;i<w;i++){
      const k=j*w+i,[x,z]=place((i+.5)/w*2*half-half,(j+.5)/h*path.long),{bank}=toRiver(x,z),shore=Math.max(0,1-Math.abs(bank-.25)/1.1)
      data[4*k]=255*Math.min(1,Math.max(white[k]!,shore*lap*.7))
      data[4*k+1]=255*Math.min(1,Math.max(shallow[k]!,1-Math.min(1,Math.max(0,-bank)/3.2)))
      data[4*k+2]=255*Math.min(1,rough[k]!)
      data[4*k+3]=255
    }
  }
  return smooth(new DataTexture(data,w,h))
}
ripples??=waves()
const small=ripples
return function sheet(reduced:boolean,name:string):Mesh{
  const m=new MeshStandardNodeMaterial({metalness:0}),p=uv(),ripple=small,clock=reduced?float(0):time
  // Each layer runs down the river by whole repeats, so the numbers stay small.
  const layer=(wide:number,long:number,speed:number,shift:number)=>texture(ripple,vec2(p.x.div(wide).add(shift),p.y.div(long).sub(clock.mul(speed/long).fract())))
  const map=texture(chart(),vec2(p.x.div(2*half).add(.5),p.y.div(path.long)))
  const swell=layer(7.3,9.7,1.5,0),chop=layer(2.9,3.7,2.1,.37),fizz=layer(1.13,1.9,1.7,.71)
  const slope=swell.rg.sub(.5).mul(.34).add(chop.rg.sub(.5).mul(.42)).add(fizz.rg.sub(.5).mul(.26)).mul(map.b.mul(1.1).add(.55))
  // The ripples tear the standing breaks into strands. Loose caps ride on the biggest of them.
  const froth=chop.b.mul(.4).add(fizz.b.mul(.6)).sub(.5),caps=chop.b.mul(.6).add(swell.b.mul(.4)).smoothstep(.68,.92).mul(map.b.mul(.4).add(.08))
  const foam=map.r.mul(.66).add(froth.mul(1.7)).smoothstep(.25,.72).mul(map.r.smoothstep(.02,.35)).add(caps).clamp(0,1)
  const flow=attribute('flow','vec2'),out=vec2(flow.y,flow.x.negate()),tilt=out.mul(slope.x).add(flow.mul(slope.y))
  const normal=vec3(tilt.x.negate(),1,tilt.y.negate()).normalize(),eye=cameraPosition.sub(positionWorld).normalize()
  const fresnel=normal.dot(eye).clamp(0,1).oneMinus().pow(4).mul(.66).add(.04)
  const deep=mix(vec3(.024,.054,.033),vec3(.078,.1,.045),map.g).mul(swell.b.mul(.7).add(.65)),sky=vec3(.27,.37,.38)
  m.colorNode=mix(mix(deep,sky,fresnel),vec3(.78,.81,.8),foam.mul(.92))
  m.roughnessNode=mix(.2,.85,foam)
  m.normalNode=cameraViewMatrix.mul(vec4(normal,0)).xyz.normalize()
  const mesh=new Mesh(geometry(),m)
  mesh.name=name
  mesh.receiveShadow=true
  return mesh
}
}
/** ENV_87. The river to Puente Bolognesi is a sheet of its own. */
export function water({reduced=false}:{reduced?:boolean}={}):Mesh{
  const north=openedMarina?whole.filter(p=>p[1]<-400).concat([[-411,-394,11]]):whole
  const mesh=reach(north,15,[-318,-800])(reduced,'Río Chili')
  if(openedMarina)mesh.add(reach(south,19)(reduced,'Río Chili · sur'))
  return mesh
}
