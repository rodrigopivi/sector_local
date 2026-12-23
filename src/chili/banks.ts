// ENV_78 • Bed, boulders, river wall and bushes along the Río Chili.
//
// The ground is land() of the plan, from the water to the river wall on the
// east and to 14 m from the water on the west. Where no wall stands, north of
// La Marina, the east bank also ends 14 m from the water. ENV_79 goes on from
// there. Every stone and plant is invented; the open photographs of REF_17
// show how thick they lie.
import {BufferGeometry,Color,CylinderGeometry,DataTexture,Float32BufferAttribute,Group,IcosahedronGeometry,InstancedMesh,LinearMipmapLinearFilter,Mesh,MeshStandardNodeMaterial,Object3D,PlaneGeometry,RepeatWrapping,SRGBColorSpace,Texture,TextureLoader,Vector3,type Material,type MeshStandardMaterial,type Node} from 'three/webgpu'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {cameraViewMatrix,mix,normalWorldGeometry,positionGeometry,positionWorld,texture,uv,vec2,vec3,vec4,type ShaderNodeObject} from 'three/tsl'
import leafFile from '../../assets/runtime/foliage/leaf-cluster.png'
import {arcadeGrain} from '../arcadeFinish'
import {tintedPart} from '../broadleaf'
import {stand} from '../bridge/bridge'
import {surface} from '../jerusalen/street'
import {vegetation} from '../vegetation'
import {avenueHeight,banks as sides,land,lines,near,onAvenue,road,southEnd,toRiver,waterLevel,widths,type Pair} from './layout'

type Value=ShaderNodeObject<Node>
const range={north:-800,south:-340},mid=-555.7,reach=14,thick=.45
/** Repeatable numbers from 0 to 1. */
export function dice(seed:number){
  return ()=>{
    seed=(seed+0x6d2b79f5)|0
    let t=Math.imul(seed^seed>>>15,1|seed)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}

// ---- The bridge in plan: s along it, t across, south positive
const cos=Math.cos(stand.yaw),sin=Math.sin(stand.yaw)
export const toBridge=(x:number,z:number):Pair=>[(x-stand.x)*cos-(z-stand.z)*sin,(x-stand.x)*sin+(z-stand.z)*cos]
export const fromBridge=(s:number,t:number):Pair=>[stand.x+s*cos+t*sin,stand.z-s*sin+t*cos]
/** Stone in the water, with the wider feet: s from, s to, half depth. */
export const piers=[[-46.8,-34.7,5.1],[-24.87,-19.63,6.93],[-9.83,-4.63,6.93]] as const
/** Nothing loose lies under the bridge or against its feet. */
const clear=(x:number,z:number,r:number)=>Math.abs(toBridge(x,z)[1])>7.1+r

// ---- The river wall
type Knot=readonly [number,number]
function shifted(points:readonly Knot[],by:number):Pair[]{
  const dir=(i:number)=>{const [a,b]=[points[i]!,points[i+1]!],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l] as const}
  return points.map(([x,z],i)=>{
    const a=dir(Math.max(0,i-1)),b=dir(Math.min(points.length-2,i)),k=by/(1+a[0]*b[0]+a[1]*b[1])
    return [x-(a[1]+b[1])*k,z+(a[0]+b[0])*k]
  })
}
/** Inner foot of the wall: the outline, then the same line beside the road past the south rail. */
export const wallLine:readonly Pair[]=(()=>{
  const line=sides.find(b=>b.side==='river')!.line,west:readonly (readonly [number,number,number])[]=lines.west
  const a=west.at(-2)!,b=west.at(-1)!,end=-345,on:Pair=[b[0]+(b[0]-a[0])*(end-b[1])/(b[1]-a[1]),end]
  return [...line,...shifted([west.at(-3)!,a,on].map(p=>[p[0]!,p[1]!] as const),widths.river).filter(p=>p[1]>southEnd+.5)]
})()
const outside=shifted(wallLine,thick)
function xAt(line:readonly Pair[],z:number){
  let i=1
  while(i<line.length-1&&line[i]![1]<z)i++
  const [a,b]=[line[i-1]!,line[i]!]
  return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])
}
/** Pairs of points, inside and outside, no more than 2 m apart. The bridge pillar stands between the two runs. */
export const wallRuns=(()=>{
  const all:[Pair,Pair][]=[]
  for(let i=1;i<wallLine.length;i++){
    const [a,b,c,d]=[wallLine[i-1]!,wallLine[i]!,outside[i-1]!,outside[i]!]
    const cuts=[0],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(a[1]>-482.5?6:2))
    for(let j=1;j<n;j++)cuts.push(j/n)
    // Both runs end 8 cm inside the pillar.
    const [t0,t1]=[toBridge(...a)[1],toBridge(...b)[1]]
    for(const t of [-4.945,4.945])if(t0<t&&t1>t)cuts.push((t-t0)/(t1-t0))
    for(const k of cuts.sort((p,q)=>p-q))all.push([[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],[c[0]+(d[0]-c[0])*k,c[1]+(d[1]-c[1])*k]])
  }
  all.push([wallLine.at(-1)!,outside.at(-1)!])
  const t=(p:[Pair,Pair])=>toBridge(...p[0])[1]
  return [all.filter(p=>t(p)<-4.94),all.filter(p=>t(p)>4.94)]
})()
function wallGeometry(){
  const pos:number[]=[],uvs:number[]=[],index:number[]=[]
  let along=0
  function face(rows:[Pair,number,Pair,number][],marks:number[],across:(i:number)=>[number,number],flip=false){
    const first=pos.length/3
    rows.forEach(([p,y,q,v],i)=>{
      pos.push(p[0],y,p[1],q[0],v,q[1]);const [a,b]=across(i);uvs.push(marks[i]!,a,marks[i]!,b)
      const k=first+2*i
      if(i)index.push(...(flip?[k-2,k-1,k,k-1,k+1,k]:[k-2,k,k-1,k-1,k,k+1]))
    })
  }
  for(const run of wallRuns){
    const marks=run.map(([p],i)=>along+=i?Math.hypot(p[0]-run[i-1]![0][0],p[1]-run[i-1]![0][1]):0)
    const top=run.map(([p])=>avenueHeight(...p)+.95),foot=run.map(([,q])=>land(...q)-.6),floor=run.map(([p])=>avenueHeight(...p)-.3)
    face(run.map(([p],i)=>[p,floor[i]!,p,top[i]!]),marks,i=>[floor[i]!-top[i]!,0],true)
    face(run.map(([p,q],i)=>[p,top[i]!,q,top[i]!]),marks,()=>[0,.4],true)
    face(run.map(([,q],i)=>[q,top[i]!,q,foot[i]!]),marks,i=>[0,foot[i]!-top[i]!],true)
    for(const i of [0,run.length-1]){
      const [p,q]=run[i]!
      face([[p,foot[i]!,p,top[i]!],[q,foot[i]!,q,top[i]!]],[marks[i]!,marks[i]!+thick],()=>[foot[i]!-top[i]!,0],i===0)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('uv',new Float32BufferAttribute(uvs,2)).setIndex(index)
  g.computeVertexNormals()
  return g
}
/** Poured concrete: joints each 5 m, three lifts, streaks from the top. uv is in metres, downward from the top. */
function concrete(stone:MeshStandardMaterial){
  const m=new MeshStandardNodeMaterial({normalMap:stone.normalMap,metalness:0}),p=uv(),grain=(a:number,b:number)=>texture(arcadeGrain,p.mul(vec2(a,b))).r
  m.normalScale.setScalar(.35)
  const pixel=p.x.fwidth().max(p.y.fwidth()),line=(d:Value)=>d.smoothstep(pixel.mul(.5).add(.008),pixel.add(.02)).oneMinus().mul(pixel.mul(18).add(1).reciprocal())
  const joint=line(p.x.div(5).sub(p.x.div(5).round()).abs().mul(5)),lift=line(p.y.div(1.2).sub(p.y.div(1.2).round()).abs().mul(1.2)).mul(p.y.negate().step(.3).oneMinus())
  const streak=grain(.012,.0011).mul(.6).add(grain(.05,.002).mul(.4)),damp=positionWorld.y.sub(level(positionWorld.z)).smoothstep(1,4.6).oneMinus()
  const shade=grain(.0045,.006).mul(.36).add(grain(.11,.13).mul(.16)).add(streak.mul(.3)).add(.6).sub(joint.mul(.4)).sub(lift.mul(.16)).sub(damp.mul(.22))
  m.colorNode=mix(vec3(.40,.375,.33),vec3(.45,.43,.4),grain(.002,.004)).mul(shade)
  m.roughnessNode=shade.mul(.1).add(.85)
  return m
}

// ---- The ground
const level=(z:Value)=>z.sub(mid).mul(-.01).add(road-16.9)
/** X at a distance from the water on one side, in the row of a Z. */
function edge(z:number,bank:number,west:boolean){
  let inner=xAt([[-300,-830],[-338.6,-771.3],[-393.2,-693.3],[-419,-649.2],[-419.5,-588.9],[-415.5,mid],[-411.8,-521.6],[-412.2,-462.9],[-410.6,-400.5],[-404,-330]],z),outer=inner+(west?-60:60)
  for(let i=0;i<40;i++){const x=(inner+outer)/2;if(toRiver(x,z).bank<bank)inner=x;else outer=x}
  return (inner+outer)/2
}
const wallStart=wallLine[0]![1]
/** Where the east ground ends: in the middle of the wall, or 14 m from the water. */
const eastEnd=(z:number)=>z<wallStart||z>wallLine.at(-1)![1]?edge(z,reach,false):(xAt(wallLine,z)+xAt(outside,z))/2
const cuts=[{name:'norte',from:range.north,to:-630},{name:'puente',from:-630,to:-488},{name:'sur',from:-488,to:range.south}] as const
function ground(from:number,to:number,step:number){
  const s=surface(land)
  const rows=(a:number,b:number)=>Array.from({length:Math.ceil((b-a)/step)+1},(_,i)=>Math.min(b,a+i*step))
  s.strip(rows(from,to).map(z=>[14,12,9.5,7,5,3,1.4,.5,0,-1.6].map(b=>[edge(z,b,true),z])))
  // The bank is wide where the avenue is far away.
  const east=(z:number,end=eastEnd(z)):[number,number][]=>{
    const at=[-1.6,0,.5,1.4,2.6].map(b=>edge(z,b,false)),x=Math.min(edge(z,4,false),end-.3)
    return [...at.map(v=>Math.min(v,end-.4)),x,...[.12,.28,.46,.64,.82,1].map(k=>x+(end-x)*k)].map(v=>[v,z])
  }
  const stops=[from,...[wallStart,wallLine.at(-1)![1]].filter(z=>z>from&&z<to),to]
  for(let i=1;i<stops.length;i++){
    const [a,b]=[stops[i-1]!,stops[i]!],middle=(a+b)/2,open=middle<wallStart||middle>wallLine.at(-1)![1]
    s.strip(rows(a,b).map(z=>east(z,open?edge(z,reach,false):(xAt(wallLine,z)+xAt(outside,z))/2)))
  }
  return s.geometry()
}
/** Rounded stones seen from above, 5 m wide: slope, tone and height. */
function pebbles(){
  const n=512,cells=15,rnd=dice(78),data=new Uint8Array(n*n*4),height=new Float32Array(n*n)
  const seeds=Array.from({length:cells*cells},()=>[rnd(),rnd(),.72+.6*rnd(),rnd()] as const)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n*cells,y=j/n*cells,cx=Math.floor(x),cy=Math.floor(y)
    let a=9,b=9,tone=0
    for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
      const [p,q,w,t]=seeds[((cy+v+cells)%cells)*cells+(cx+u+cells)%cells]!,d=Math.hypot(cx+u+p-x,cy+v+q-y)*w
      if(d<a){b=a;a=d;tone=t}else if(d<b)b=d
    }
    const k=j*n+i,rim=Math.min(1,(b-a)*2.4)
    height[k]=Math.sqrt(1-(1-rim)**2)
    data[4*k+2]=255*tone
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const at=(x:number,y:number)=>height[((y+n)%n)*n+(x+n)%n]!,k=j*n+i
    data[4*k]=127.5+Math.max(-1,Math.min(1,(at(i-2,j)-at(i+2,j))*1.7))*127
    data[4*k+1]=127.5+Math.max(-1,Math.min(1,(at(i,j-2)-at(i,j+2))*1.7))*127
    data[4*k+3]=255*height[k]!
  }
  const map=new DataTexture(data,n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=1006
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
/** Stones by the water, dust and dry grass higher up. */
function bed(){
  const m=new MeshStandardNodeMaterial({metalness:0}),p=positionWorld,above=p.y.sub(level(p.z))
  const cloud=texture(arcadeGrain,p.xz.mul(.0009)).r,fine=texture(arcadeGrain,p.xz.mul(.031)).r,tuft=texture(arcadeGrain,p.xz.mul(.0071)).r
  const cell=texture(pebbles(),p.xz.mul(.2)),stony=above.add(cloud.mul(4)).sub(tuft.mul(1.6)).smoothstep(4.6,7.4).oneMinus()
  const rock=mix(vec3(.2,.185,.17),vec3(.4,.36,.33),cell.b).mul(cell.a.mul(.85).add(.15)),dust=mix(vec3(.27,.23,.17),vec3(.37,.32,.25),fine)
  const grass=mix(vec3(.11,.135,.045),vec3(.24,.235,.1),fine),wild=tuft.mul(.7).add(cloud.mul(.5)).smoothstep(.45,.75)
  const wet=above.add(fine.mul(.25)).smoothstep(.15,.6).oneMinus()
  m.colorNode=mix(mix(dust,grass,wild),rock,stony).mul(fine.mul(.24).add(.86)).mul(wet.mul(-.55).add(1))
  m.roughnessNode=wet.mul(-.5).add(.95)
  const tilt=cell.rg.sub(.5).mul(stony.mul(1.5))
  m.normalNode=cameraViewMatrix.mul(vec4(normalWorldGeometry.add(vec3(tilt.x,0,tilt.y)),0)).xyz.normalize()
  return m
}

// ---- Boulders
export type Stone={x:number,y:number,z:number,/** Mean radius. */r:number,wet:boolean}
const wallGap=(x:number,z:number)=>z<wallStart?Infinity:near('west',x,z).side<0?near('west',x,z).d-widths.river-thick:z>-400?xAt(outside,z)-x:-1
/** Biggest first; each keeps most of its width free. */
export const stones:readonly Stone[]=(()=>{
  const rnd=dice(1078),out:Stone[]=[],grid=new Map<string,Stone[]>(),key=(x:number,z:number)=>`${Math.floor(x/1.7)},${Math.floor(z/1.7)}`
  function put(x:number,z:number,r:number,pack:number){
    const {bank,west}=toRiver(x,z)
    if(bank>(west?reach-r:80)||!clear(x,z,r)||onAvenue(x,z))return
    if(!west&&bank>0&&wallGap(x,z)<r*1.15)return
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const o of grid.get(key(x+i*1.7,z+j*1.7))??[])if(Math.hypot(o.x-x,o.z-z)<(o.r+r)*pack)return
    const wet=bank<0,stone={x,z,r,wet,y:wet?waterLevel(z)-r*(.05+.3*rnd()):land(x,z)+r*(.18+.25*rnd())},k=key(x,z)
    out.push(stone);grid.set(k,[...grid.get(k)??[],stone])
  }
  /** Along both edges, thinning away from the water. */
  function heap(tries:number,a:number,b:number,from:number,to:number,fall:number){
    for(let i=0;i<tries;i++){
      const z=from+(to-from)*rnd(),west=rnd()<.5,bank=.1-fall*Math.log(1-rnd()*.96),r=(a+(b-a)*rnd()**1.6)/2
      put(edge(z,bank,west),z,r,.8)
    }
  }
  function midstream(count:number,a:number,b:number,from:number,to:number){
    for(let i=0;i<count;i++){
      const z=from+(to-from)*rnd(),side=rnd()<.5,depth=11*rnd()**1.8
      put(edge(z,-depth-.2,side),z,(a+(b-a)*rnd()**2)/2,1.3)
    }
  }
  midstream(60,.5,1.5,-625,-490);midstream(40,.8,1.6,range.north,-630);midstream(46,.8,1.6,-488,range.south)
  // The gravel bar below the middle pillar, as in the 2025 photograph.
  for(let i=0;i<26;i++){const [x,z]=fromBridge(-22+2.2*(rnd()-.5)*(1+i/26),14+8*(rnd()-.5));put(x,z,.16+.34*rnd()**2,.85)}
  heap(420,1.05,1.6,-628,-490,5);heap(900,.7,1.05,-625,-492,5);heap(1200,.4,.7,-605,-505,4);heap(500,.2,.4,-585,-528,3)
  heap(1100,.9,1.6,range.north,-630,4.5);heap(1300,.9,1.6,-486,range.south,5)
  return out
})()
/** A river stone: a ball with a few worn sides, open underneath. */
function pebble(detail:number,seed:number){
  const rnd=dice(seed),ball=new IcosahedronGeometry(1,detail)
  ball.deleteAttribute('uv').deleteAttribute('normal')
  const g=mergeVertices(ball,1e-4),p=g.getAttribute('position'),v=new Vector3()
  const worn=Array.from({length:6},()=>({n:new Vector3(rnd()-.5,rnd()-.35,rnd()-.5).normalize(),d:.74+.16*rnd()}))
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    for(const {n,d} of worn){const over=v.dot(n)-d;if(over>0)v.addScaledVector(n,-over*.72)}
    p.setXYZ(i,v.x*1.12,v.y*.86,v.z*.98)
  }
  g.computeVertexNormals()
  const index=Array.from(g.index!.array),keep:number[]=[]
  for(let i=0;i<index.length;i+=3)if([0,1,2].some(k=>p.getY(index[i+k]!)>-.42))keep.push(...index.slice(i,i+3))
  return g.setIndex(keep)
}
function boulderFinish(){
  const m=new MeshStandardNodeMaterial({metalness:0}),p=positionWorld
  const plane=vec2(p.x.add(p.y.mul(.63)),p.z.add(p.y.mul(.71))),speck=texture(arcadeGrain,plane.mul(.21)).r,blotch=texture(arcadeGrain,plane.mul(.017)).r
  const wet=p.y.sub(level(p.z)).add(blotch.mul(.2)).smoothstep(.08,.42).oneMinus(),seat=positionGeometry.y.smoothstep(-.45,.4).mul(.62).add(.38)
  m.colorNode=vec3(speck.mul(.42).add(blotch.mul(.5)).add(.54)).mul(seat).mul(wet.mul(-.55).add(1))
  m.roughnessNode=wet.mul(-.5).add(.92)
  return m
}
const hues=[0x9c948c,0xa89a92,0x8d8781,0xb3a8a0,0x9f8a82,0x7a7572,0xaca59d,0x94857c,0xb59f8e,0x868380]
function heapOf(name:string,geometry:BufferGeometry,finish:Material,list:readonly Stone[],shadow:boolean){
  const mesh=new InstancedMesh(geometry,finish,list.length),pose=new Object3D(),tint=new Color(),rnd=dice(name.length*97+list.length)
  list.forEach(({x,y,z,r},i)=>{
    pose.position.set(x,y,z)
    pose.rotation.set((rnd()-.5)*.6,rnd()*7,(rnd()-.5)*.6)
    pose.scale.set(r*(.92+.16*rnd()),r*(.8+.3*rnd()),r*(.88+.16*rnd()))
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    mesh.setColorAt(i,tint.set(hues[Math.floor(rnd()*hues.length)]!).multiplyScalar(.82+.3*rnd()))
  })
  mesh.name=name
  mesh.castShadow=shadow
  mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  return mesh
}

// ---- Bushes and small trees
export type Plant={x:number,y:number,z:number,/** Radius of the leaves. */r:number,tree:boolean}
export const plants:readonly Plant[]=(()=>{
  const rnd=dice(2078),out:Plant[]=[]
  function put(x:number,z:number,r:number,tree=false){
    const {bank,west}=toRiver(x,z)
    if(!clear(x,z,r)||onAvenue(x,z)||bank>0&&!west&&wallGap(x,z)<r+.05||out.some(o=>Math.hypot(o.x-x,o.z-z)<(o.r+r)*.55))return
    out.push({x,z,r,tree,y:Math.max(land(x,z),waterLevel(z)-.05)-.06})
  }
  const row=(n:number,west:boolean,a:number,b:number,z0:number,z1:number,r0:number,r1:number,tree=false)=>{
    for(let i=0;i<n;i++){const z=z0+(z1-z0)*rnd();put(edge(z,a+(b-a)*rnd(),west),z,r0+(r1-r0)*rnd(),tree)}
  }
  row(3,true,5,11,-600,-566,1.5,1.9,true);row(4,true,5,11,-545,-505,1.4,1.9,true);row(3,false,2,3.4,-546,-505,1.2,1.6,true);row(3,false,2,4,-612,-570,1.1,1.5,true)
  row(34,true,2.4,12.5,-604,-564,.8,1.6);row(38,true,3,12.5,-547,-496,.8,1.5);row(16,false,1.8,5,-616,-564,.5,1);row(16,false,1.8,7,-546,-494,.5,.95)
  for(const [s,t,r] of [[-22.3,11.8,.8],[-21.2,13.4,.95],[-22.6,15.2,.7]] as const){const [x,z]=fromBridge(s,t);put(x,z,r)}
  return out
})()
/** Leaf cards around a point, facing out. The leaf picture is grey; the tint gives the green. */
function foliage(list:BufferGeometry[],n:number,center:Vector3,r:number,size:number,seed:number,tints:number[]){
  const rnd=dice(seed),out=new Vector3(),aim=new Object3D()
  for(let i=0;i<n;i++){
    const a=i*2.4+rnd(),up=.1+.9*(i+.5)/n
    out.set(Math.cos(a)*Math.sqrt(1-up*up*.8),up*.9,Math.sin(a)*Math.sqrt(1-up*up*.8))
    aim.position.set(0,0,0)
    aim.lookAt(out.clone().add(new Vector3(rnd()-.5,rnd()*.5,rnd()-.5)))
    aim.rotateZ(rnd()*6)
    const s=size*(.8+.4*rnd()),card=new PlaneGeometry(s,s,2,1),p=card.getAttribute('position')
    for(let k=0;k<p.count;k++)p.setZ(k,-Math.abs(p.getX(k))*.35)
    card.computeVertexNormals()
    list.push(tintedPart(card.applyQuaternion(aim.quaternion),center.x+out.x*r*.62,center.y+out.y*r*.62,center.z+out.z*r*.62,tints[i%tints.length]!))
  }
}
function bush(){
  const parts:BufferGeometry[]=[]
  foliage(parts,17,new Vector3(0,.12,0),1,.95,5,[0x7f9440,0x5f7a30,0x93a24c,0x6c8436])
  return mergeGeometries(parts)!
}
/** A young tree with several thin stems. The middle of the leaf picture is solid and serves as bark. */
function sapling(){
  const parts:BufferGeometry[]=[],up=new Vector3(0,1,0)
  const stem=(from:Vector3,to:Vector3,r:number)=>{
    const d=to.clone().sub(from),g=new CylinderGeometry(r*.55,r,d.length(),5,1,true).applyQuaternion(new Object3D().quaternion.setFromUnitVectors(up,d.clone().normalize()))
    const map=g.getAttribute('uv')
    for(let i=0;i<map.count;i++)map.setXY(i,.5+.01*map.getX(i),.52)
    parts.push(tintedPart(g,(from.x+to.x)/2,(from.y+to.y)/2,(from.z+to.z)/2,0x7d6a55))
  }
  for(let i=0;i<4;i++){
    const a=i*1.9,knee=new Vector3(.16*Math.cos(a),.75+.1*i,.16*Math.sin(a)),tip=new Vector3((.4+.07*i)*Math.cos(a),1.35+.24*i,(.4+.07*i)*Math.sin(a))
    stem(new Vector3(.04*Math.cos(a),-.1,.04*Math.sin(a)),knee,.045);stem(knee,tip,.028)
    foliage(parts,8,tip.add(new Vector3(0,-.12,0)),.55,.62,20+i,[0x8ba04a,0x74903c,0xa1ae58,0x647f35])
    foliage(parts,3,knee,.4,.45,40+i,[0x8ba04a,0x647f35])
  }
  return mergeGeometries(parts)!
}
function planted(name:string,geometry:BufferGeometry,finish:Material,list:readonly Plant[],scale:number){
  const mesh=new InstancedMesh(geometry,finish,list.length),pose=new Object3D(),tint=new Color(),rnd=dice(list.length+7)
  list.forEach(({x,y,z,r},i)=>{
    pose.position.set(x,y,z)
    pose.rotation.y=rnd()*7
    pose.scale.set(r*scale,r*scale*(.85+.35*rnd()),r*scale)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    mesh.setColorAt(i,tint.setRGB(.85+.3*rnd(),.9+.15*rnd(),.7+.3*rnd()))
  })
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  return mesh
}
function leafMap(){
  // Checks run without a page and draw nothing.
  const map=typeof document==='undefined'?new Texture():new TextureLoader().load(leafFile)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

export function banks(stone:MeshStandardMaterial):Group{
  const root=new Group(),earth=bed(),rock=boulderFinish()
  root.name='Riberas del Chili'
  for(const {name,from,to} of cuts){
    const mesh=new Mesh(ground(from,to,name==='puente'?2:6),earth)
    mesh.name=`Chili · suelo ${name}`
    mesh.receiveShadow=true
    root.add(mesh)
  }
  const wall=new Mesh(wallGeometry(),concrete(stone))
  wall.name='Chili · muro de La Marina'
  wall.castShadow=wall.receiveShadow=true
  root.add(wall)
  const here=stones.filter(s=>s.z>-630&&s.z<-488),small=here.filter(s=>s.r<=.44)
  root.add(
    heapOf('Chili · cantos grandes',pebble(2,3),rock,here.filter(s=>s.r>.44),true),
    heapOf('Chili · cantos redondos',pebble(1,8),rock,small.filter((_,i)=>i%2===0),true),
    heapOf('Chili · cantos planos',pebble(1,15),rock,small.filter((_,i)=>i%2===1),true),
    heapOf('Chili · cantos norte',pebble(0,3),rock,stones.filter(s=>s.z<=-630),false),
    heapOf('Chili · cantos sur',pebble(0,3),rock,stones.filter(s=>s.z>=-488),false))
  const leaves=vegetation(leafMap(),.2)
  root.add(planted('Chili · matas',bush(),leaves,plants.filter(p=>!p.tree),.85),planted('Chili · arbolitos',sapling(),leaves,plants.filter(p=>p.tree),1.5))
  return root
}
