// ENV_79 • The park and the hillside beside the way down to La Marina.
//
// The photographs in references/puente-grau show the kind of place. The slope,
// the walls, every tree and every house here are INVENTED and follow the
// estimated levels of layout.ts.
import {BufferGeometry,Color,DataTexture,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,Mesh,MeshStandardNodeMaterial,SRGBColorSpace,
  Uint8BufferAttribute,type Material,type MeshStandardMaterial} from 'three/webgpu'
import {attribute,float,mix as blend,normalViewGeometry,positionWorld,texture,vec2,vec3} from 'three/tsl'
import {arcadeGrain} from '../arcadeFinish'
import {clamp01} from '../elevations'
import {fixtures} from '../fixtureLight'
import {vegetation} from '../vegetation'
import {loopWidth,villalbaEnd,west as villalbaWest} from '../villalba/plan'
import {openedMarina} from '../bolivar/mode'
import {openedVillalba} from './mode'
import {avenueHeight,banks,land,lines,mouthOfLoop,near,northEdge,outerWall,outline,parkWall,road,southEdge,widths,within,type Pair} from './layout'

// ---- What both sides of the river share
export type Point=readonly [number,number,number]
export type Level=(x:number,z:number)=>number
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const smooth=(t:number)=>{t=clamp01(t);return t*t*(3-2*t)}
/** A repeatable number from 0 to 1. */
export function chance(seed:number){
  let t=Math.imul(Math.round(seed*97)+0x6d2b79f5,0x9e3779b1)
  t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/4294967296
}
const pick=<T,>(from:readonly T[],seed:number)=>from[Math.floor(chance(seed)*from.length)]!
/** Kept in the alpha byte of the colour, so one draw holds grass, walls and windows. */
const kinds={wall:255,brick:215,grass:175,road:135,glass:95,lit:55} as const
export type Kind=keyof typeof kinds

let shared:MeshStandardNodeMaterial|undefined
function painted(){
  if(shared)return shared
  const info=attribute('color','vec4'),tag=info.a.mul(255),is=(kind:Kind)=>tag.sub(kinds[kind]).abs().lessThan(4)
  const p=positionWorld,plan=p.xz,side=vec2(p.x.add(p.z.mul(.83)),p.y),noise=(at:typeof plan)=>texture(arcadeGrain,at).r
  const patch=noise(plan.mul(.0011)),clump=noise(plan.mul(.0081)),blade=noise(plan.mul(.083))
  const stain=noise(side.mul(vec2(.03,.0035))),speck=noise(side.mul(.017))
  // Turf dries in patches. Paint runs down the walls.
  const turf=blend(vec3(1.16,1.06,.84),vec3(.86,1,.76),patch.smoothstep(.22,.78)).mul(clump.mul(.34).add(.83)).mul(blade.mul(.5).add(.75))
  const paint=stain.mul(.24).add(speck.mul(.1)).add(.82)
  const course=side.div(vec2(.42,.23)),line=course.y.floor(),cell=vec2(course.x.add(line.mul(.5)).floor(),line)
  const far=side.y.fwidth().max(side.x.fwidth()).smoothstep(.05,.25)
  const tone=texture(arcadeGrain,cell.add(.5).div(256)).level(float(0)).r
  const joint=course.y.fract().sub(.5).abs().smoothstep(.4,.47)
  const brick=blend(tone.mul(.42).add(.8).sub(joint.mul(.2)),.97,far).mul(paint)
  const worn=patch.mul(.24).add(clump.mul(.16)).add(blade.mul(.16)).add(.72)
  const mat=new MeshStandardNodeMaterial({roughness:.95,metalness:0}),glazed=is('glass').or(is('lit'))
  mat.colorNode=info.rgb.mul(is('grass').select(turf,is('brick').select(vec3(brick),is('road').select(vec3(worn),glazed.select(vec3(1),vec3(paint))))))
  mat.roughnessNode=glazed.select(.24,.95)
  mat.emissiveNode=is('lit').select(vec3(1,.6,.27).mul(fixtures).mul(.95),vec3(0))
  return shared=mat
}

/** One draw. Points of a face run anticlockwise seen from outside. */
export function brush(){
  const xyz:number[]=[],normals:number[]=[],rgba:number[]=[],index:number[]=[],tints=new Map<number,readonly number[]>()
  function vertex(p:Point,n:Point,tint:number,kind:Kind,shade=1){
    let c=tints.get(tint)
    if(!c)tints.set(tint,c=new Color(tint).toArray())
    xyz.push(...p);normals.push(...n)
    rgba.push(...c.map(v=>Math.round(Math.min(1,v*shade)*255)),kinds[kind])
    return xyz.length/3-1
  }
  function face(points:readonly Point[],tint:number,kind:Kind='wall',shade:readonly number[]=[]){
    const [a,b,c]=[points[0]!,points[1]!,points.at(-1)!],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]] as const,v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]] as const
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]] as const,l=Math.hypot(...n)||1
    const first=points.map((p,i)=>vertex(p,[n[0]/l,n[1]/l,n[2]/l],tint,kind,shade[i]))[0]!
    for(let i=2;i<points.length;i++)index.push(first,first+i-1,first+i)
  }
  /** Middle of the base, facing (nx, nz). Without a bottom. */
  function block(x:number,y:number,z:number,nx:number,nz:number,w:number,h:number,d:number,tint:number,kind:Kind='wall',top=w,deep=d){
    const at=(u:number,Y:number,v:number):Point=>[x+nz*u+nx*v,Y,z-nx*u+nz*v]
    const b=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]] as const,t=[[-top/2,deep/2],[top/2,deep/2],[top/2,-deep/2],[-top/2,-deep/2]] as const
    for(let i=0;i<4;i++){
      const [p,q,r,s]=[b[i]!,b[(i+1)%4]!,t[(i+1)%4]!,t[i]!]
      face(top?[at(p[0],y,p[1]),at(q[0],y,q[1]),at(r[0],y+h,r[1]),at(s[0],y+h,s[1])]:[at(p[0],y,p[1]),at(q[0],y,q[1]),at(0,y+h,0)],tint,kind)
    }
    if(top)face(t.map(([u,v])=>at(u,y+h,v)),tint,kind)
  }
  /** Ground where `room` is positive, cut along its zero. */
  function ground(box:readonly [number,number,number,number],step:number,room:Level,level:Level,tint:number|Level,kind:Kind){
    const [x0,x1,z0,z1]=box,nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),known=new Map<number,number>(),free=new Map<number,number>()
    const dye=typeof tint==='number'?()=>tint:tint
    const drop=(x:number,z:number)=>{
      const e=.6,a=level(x-e,z)-level(x+e,z),b=level(x,z-e)-level(x,z+e),l=Math.hypot(a,2*e,b)
      return vertex([x,level(x,z),z],[a/l,2*e/l,b/l],dye(x,z),kind)
    }
    const key=(i:number,j:number)=>i*4096+j,at=(i:number,j:number):Pair=>[x0+i*step,z0+j*step]
    const open=(i:number,j:number)=>{const k=key(i,j);let v=free.get(k);if(v===undefined)free.set(k,v=room(...at(i,j)));return v}
    const corner=(i:number,j:number)=>{const k=key(i,j);let v=known.get(k);if(v===undefined)known.set(k,v=drop(...at(i,j)));return v}
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const ring=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]] as const,f=ring.map(([a,b])=>open(a,b))
      if(f.every(v=>v<=0))continue
      const out:number[]=[]
      for(let k=0;k<4;k++){
        const a=ring[k]!,b=ring[(k+1)%4]!,p=f[k]!,q=f[(k+1)%4]!
        if(p>0)out.push(corner(...a))
        if(p>0!==q>0){
          const A=at(...a),B=at(...b)
          let lo=p>0?0:1,hi=1-lo
          for(let n=0;n<9;n++){const t=(lo+hi)/2;if(room(mix(A[0],B[0],t),mix(A[1],B[1],t))>0)lo=t;else hi=t}
          out.push(drop(mix(A[0],B[0],lo),mix(A[1],B[1],lo)))
        }
      }
      for(let k=2;k<out.length;k++)index.push(out[0]!,out[k-1]!,out[k]!)
    }
  }
  /** A wall along a line. It stands on the left of the line and its right face is on it. */
  function wall(path:readonly Pair[],foot:Level,top:Level,thick:number,tint:number,cap=.05,kind:Kind='wall'){
    const line=refine(path,3),back=beside(line,thick),rim=beside(line,thick+cap)
    for(let i=1;i<line.length;i++){
      const [a,b,c,d,e,f]=[line[i-1]!,line[i]!,back[i]!,back[i-1]!,rim[i]!,rim[i-1]!]
      const lift=(p:Pair,q:Pair,by:Level,more=0):Point=>[p[0],by(...q)+more,p[1]]
      face([lift(a,a,foot),lift(b,b,foot),lift(b,b,top),lift(a,a,top)],tint,kind,[.8,.8,1,1])
      face([lift(c,b,foot),lift(d,a,foot),lift(d,a,top),lift(c,b,top)],tint,kind,[.8,.8,1,1])
      face([lift(a,a,top),lift(b,b,top),lift(e,b,top,.02),lift(f,a,top,.02)],tint,kind,[1.06,1.06,1.06,1.06])
      face([lift(e,b,top,-.09),lift(f,a,top,-.09),lift(f,a,top,.02),lift(e,b,top,.02)],tint,kind)
      if(i===1)face([lift(d,a,foot),lift(a,a,foot),lift(a,a,top),lift(d,a,top)],tint,kind)
      if(i===line.length-1)face([lift(b,b,foot),lift(c,b,foot),lift(c,b,top),lift(b,b,top)],tint,kind)
    }
  }
  function mesh(name:string,shadow=false){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3)).setAttribute('normal',new Float32BufferAttribute(normals,3))
    g.setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setIndex(index)
    const mesh=new Mesh(g,painted() as Material)
    mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=true
    return mesh
  }
  return {face,block,ground,wall,mesh}
}
export type Brush=ReturnType<typeof brush>

// ---- Lines
export const measure=(path:readonly Pair[])=>path.reduce((l,p,i)=>i?l+Math.hypot(p[0]-path[i-1]![0],p[1]-path[i-1]![1]):0,0)
/** Point and direction at a distance along a line. */
export function along(path:readonly Pair[],s:number){
  for(let i=1;;i++){
    const [a,b]=[path[i-1]!,path[i]!],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(s<=l||i===path.length-1){const t=s/l;return {x:mix(a[0],b[0],t),z:mix(a[1],b[1],t),tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l}}
    s-=l
  }
}
const refine=(path:readonly Pair[],step:number):Pair[]=>path.flatMap((p,i)=>{
  const q=path[i+1]
  if(!q)return [p]
  const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/step)
  return Array.from({length:n},(_,k):Pair=>[mix(p[0],q[0],k/n),mix(p[1],q[1],k/n)])
})
/** The same line moved to its left (+) as seen from above. */
export function beside(path:readonly Pair[],by:number):Pair[]{
  return path.map(([x,z],i)=>{
    const dir=(a:Pair,b:Pair)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l] as const}
    const a=dir(path[Math.max(0,i-1)]!,path[Math.max(1,i)]!),b=dir(path[Math.min(path.length-2,i)]!,path[Math.min(path.length-1,i+1)]!)
    const k=by/(1+a[0]*b[0]+a[1]*b[1])
    return [x+(a[1]+b[1])*k,z-(a[0]+b[0])*k]
  })
}
export function toLine(path:readonly Pair[],x:number,z:number){
  let best={d:Infinity,s:0},s=0
  for(let i=1;i<path.length;i++){
    const [ax,az]=path[i-1]!,[bx,bz]=path[i]!,dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),t=clamp01(((x-ax)*dx+(z-az)*dz)/l/l),d=Math.hypot(x-ax-t*dx,z-az-t*dz)
    if(d<best.d)best={d,s:s+t*l}
    s+=l
  }
  return best
}
/** Metres inside a closed line, negative outside. */
export const inside=(ring:readonly Pair[]):Level=>{
  const closed=[...ring,ring[0]!]
  return (x,z)=>toLine(closed,x,z).d*(within(x,z,ring)?1:-1)
}

// ---- Invented houses
const washes=[0xf0ebe0,0xe3dac8,0xf4f1e9,0xe9e1d1,0x5b84ab,0xc9a15c,0xd6bd98,0xa8705c,0xe0d0b2,0xa3b6b2,0xcfc9bc,0xdcc3a4,0xe6dfd0,0xc4b39c] as const,bricks=[0xa88069,0xb29079,0x9c7763,0xb39a85] as const
export type Home={x:number,z:number,nx:number,nz:number,w:number,d:number,y:number,low:number,floors:number,seed:number,/** Frames, roof edges and tanks. */fine?:boolean|undefined}
/** Middle of the front, facing (nx, nz). */
export function house(m:Brush,{x,z,nx,nz,w,d,y,low,floors,seed,fine}:Home){
  const at=(u:number,Y:number,v:number):Point=>[x+nz*u+nx*v,Y,z-nx*u+nz*v],storey=2.75+.3*chance(seed+.3),top=y+floors*storey+.25
  const raw=chance(seed+.1)<.3,wash=raw?pick(bricks,seed+.2):pick(washes,seed+.2),flank=raw||chance(seed+.4)<.55?pick(bricks,seed+.5):wash
  const c=[[-w/2,0],[w/2,0],[w/2,-d],[-w/2,-d]] as const,kind=(t:number):Kind=>(bricks as readonly number[]).includes(t)?'brick':'wall'
  for(let i=0;i<4;i++){
    const [a,b]=[c[i]!,c[(i+1)%4]!],tint=i?flank:wash
    face4([at(a[0],low,a[1]),at(b[0],low,b[1]),at(b[0],top,b[1]),at(a[0],top,a[1])],tint)
  }
  function face4(p:Point[],tint:number){m.face(p,tint,kind(tint),[.72,.72,1,1])}
  const roof=pick([0xb5a894,0xa3988a,0xc0b5a2,0x9d7c68],seed+.6)
  if(fine){
    // The roof lies behind a low edge.
    const e=.2,r=top-.55,q=[[-w/2+e,-e],[w/2-e,-e],[w/2-e,e-d],[e-w/2,e-d]] as const
    m.face(q.map(([u,v])=>at(u,r,v)),roof,'road')
    for(let i=0;i<4;i++){
      const j=(i+1)%4,[a,b,s,t]=[c[i]!,c[j]!,q[j]!,q[i]!]
      m.face([at(a[0],top,a[1]),at(b[0],top,b[1]),at(s[0],top,s[1]),at(t[0],top,t[1])],i?flank:wash,'wall')
      m.face([at(s[0],r,s[1]),at(t[0],r,t[1]),at(t[0],top,t[1]),at(s[0],top,s[1])],flank,'wall',[.7,.7,.9,.9])
    }
    const kindOf=chance(seed+.7),[hx,,hz]=at((chance(seed+.8)-.5)*(w-3.4),0,-d*.68)
    if(kindOf<.4)m.block(hx,r,hz,nx,nz,2.6,2.3,2.8,flank,kind(flank))
    else if(kindOf<.66){m.block(hx,r,hz,nx,nz,1.1,.9,1.1,0x8d8579);m.block(hx,r+.9,hz,nx,nz,1,1.15,1,chance(seed+.9)<.5?0x23282c:0x4a7fae,'wall',.7,.7)}
    // Columns left standing for a floor that never came.
    else if(raw)for(const u of [-1,0,1])for(const v of [-.12,-.88]){const [a,,b]=at(u*(w/2-.3),0,v*d);m.block(a,top-.1,b,nx,nz,.24,.95,.24,0xb8b0a3)}
    if(!raw&&chance(seed+.95)<.5){const [a,,b]=at(0,0,.07);m.block(a,top-.36,b,nx,nz,w+.05,.26,.22,0xf4efe4)}
  }else m.face(c.map(([u,v])=>at(u,top,v)),roof,'road')
  /** Windows of one side: middle, direction and length. */
  function side(px:number,pz:number,ax:number,az:number,length:number,front:boolean){
    const bays=Math.max(1,Math.round(length/2.9)),gap=length/bays,off=fine?.035:.1
    const quad=(u:number,Y:number,a:number,b:number,v:number,tint:number,k:Kind)=>{
      const p=(s:number,t:number):Point=>[px+az*(u+s*a/2)+ax*v,Y+t*b/2,pz-ax*(u+s*a/2)+az*v]
      m.face([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],tint,k)
    }
    const door=Math.floor(chance(seed+1.1)*bays),wide=1+.35*chance(seed+1.2),tall=1.15+.3*chance(seed+1.3),frame=pick([0xf2ede2,0xd8cfc0,0x7c4f36,0xf2ede2],seed+1.4)
    for(let f=0;f<floors;f++)for(let b=0;b<bays;b++){
      const id=seed*3+f*17+b*5+(front?0:41),u=(b+.5-bays/2)*gap,Y=y+f*storey+1.6
      if(front&&!f&&(b===door||chance(id)<.3)){
        const big=b!==door&&gap>2.7
        quad(u,y+1.2,big?2.3:1.05,big?2.4:2.3,off,pick([0x5a3a28,0x37536a,0x6b6f70,0x474039],id+.1),'wall')
        continue
      }
      if(chance(id+.2)<(front?.06:.45))continue
      if(fine)quad(u,Y,wide+.22,tall+.22,off,frame,'wall')
      quad(u,Y,wide,tall,off*2,chance(id+.3)<.5?0x27323a:0x35434b,chance(id+.4)<.24?'lit':'glass')
      if(fine&&front&&f&&chance(seed+f)<.35){const [a,g]=[px+az*u+ax*.36,pz-ax*u+az*.36];m.block(a,Y-tall/2-.2,g,ax,az,wide+.7,.1,.72,0xe4ddcf);m.block(a+ax*.33,Y-tall/2-.1,g+az*.33,ax,az,wide+.7,.8,.05,frame)}
    }
  }
  side(x,z,nx,nz,w,true)
  side(x+nz*w/2-nx*d/2,z-nx*w/2-nz*d/2,nz,-nx,d,false)
  side(x-nz*w/2-nx*d/2,z+nx*w/2-nz*d/2,-nz,nx,d,false)
}
/** Houses side by side along a line, facing its left, or its right. */
export function terrace(m:Brush,path:readonly Pair[],o:{seed:number,ground:Level,floors?:(seed:number)=>number,left?:boolean,deep?:number,fine?:boolean,clear?:Level,gaps?:number}){
  const total=measure(path),homes:Home[]=[]
  for(let s=0,i=0;;i++){
    const seed=o.seed+i*7.13,w=6.2+5*chance(seed),d=(o.deep??9)*(.85+.3*chance(seed+.15))
    if(s+w>total)break
    const {x,z,tx,tz}=along(path,s+w/2),k=o.left?1:-1,nx=tz*k,nz=-tx*k
    s+=w+(chance(seed+.6)<(o.gaps??.12)?2.4:.02)
    const corners=[[-w/2,0],[w/2,0],[w/2,-d],[-w/2,-d]].map(([u,v]):Pair=>[x+nz*u!+nx*v!,z-nx*u!+nz*v!])
    if(o.clear&&corners.some(p=>o.clear!(...p)<=0))continue
    const g=corners.map(p=>o.ground(...p)),y=Math.max(o.ground(x,z),(g[0]!+g[1]!)/2)+.08
    homes.push({x,z,nx,nz,w,d,y,low:Math.min(...g)-.5,floors:o.floors?.(seed)??(chance(seed+.7)<.3?1:chance(seed+.7)<.8?2:3),seed,fine:o.fine})
  }
  homes.forEach(h=>house(m,h))
  return homes
}

// ---- Trees
/** Left half: a cluster of broad leaves. Right half: a hanging spray. One corner stays solid for the bark. */
function sprays(){
  const n=128,data=new Uint8Array(n*2*n*4)
  for(let i=0;i<n*2*n;i++)data.set([142,150,112,0],i*4)
  const dab=(cx:number,cy:number,angle:number,l:number,w:number,tone:number,half:number)=>{
    const c=Math.cos(angle),s=Math.sin(angle)
    for(let y=Math.max(2,Math.floor(cy-l));y<=Math.min(n-3,cy+l);y++)for(let x=Math.max(2,Math.floor(cx-l));x<=Math.min(n-3,cx+l);x++){
      const u=((x-cx)*c+(y-cy)*s)/l,v=((y-cy)*c-(x-cx)*s)/w
      if(u*u+Math.abs(v)*(1+.4*Math.abs(u))>1)continue
      const t=(.42+.68*tone)*(.9+.14*u-(Math.abs(v)<.14?.1:0))
      data.set([238*t,250*t,205*t,255].map(q=>Math.min(255,q)),(y*n*2+x+half*n)*4)
    }
  }
  for(let i=0;i<150;i++){
    const a=i*2.39996,r=55*Math.sqrt((149-i)/150)*(.86+.22*chance(i+.3))
    dab(64+r*Math.cos(a),64+r*Math.sin(a),a+1.6*(chance(i)-.5),8+4*chance(i+.1),3.4+1.5*chance(i+.2),.5+.5*i/150+.12*chance(i+.4),0)
  }
  for(let i=0;i<34;i++)for(const s of [-1,1]){
    const t=i/34,y=8+t*106,reach=(12+38*Math.sin(Math.PI*Math.min(1,.18+t*.86)))*(.7+.45*chance(i*2+s))
    for(let k=0;k<5;k++)if(chance(i*7+k*3+s)<.8)dab(64+s*reach*(k+.5)/5,y+reach*.16*k+4*chance(i+k),s*(.6+.16*k),reach*.15+2.5,1.5,.45+.1*k+.3*chance(i*5+k+s),1)
  }
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)data.set([215,215,215,255],(y*n*2+x)*4)
  const map=new DataTexture(data,n*2,n)
  map.colorSpace=SRGBColorSpace;map.generateMipmaps=true;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true
  return map
}
let leaves:Material|undefined
function foliage(){
  if(leaves)return leaves
  const mat=vegetation(sprays(),.2)
  // Both faces of a leaf take the light of the crown they belong to.
  mat.normalNode=normalViewGeometry
  return leaves=mat
}
export type Kin='conifer'|'round'|'tall'
/** Every tree of one area in one draw. */
export function grove(){
  const xyz:number[]=[],normals:number[]=[],uv:number[]=[],rgba:number[]=[],index:number[]=[],color=new Color()
  let count=0
  function vertex(p:Point,n:Point,u:number,v:number,tint:number,shade:number){
    color.setHex(tint);const l=Math.hypot(...n)||1
    xyz.push(...p);normals.push(n[0]/l,n[1]/l,n[2]/l);uv.push(u,v);rgba.push(...color.toArray().map(q=>Math.round(Math.min(1,q*shade)*255)),255)
  }
  function trunk(a:Point,b:Point,r:number,q:number,tint:number,sides=6){
    const first=xyz.length/3
    for(let i=0;i<=sides;i++){
      const t=i*2*Math.PI/sides,c=Math.cos(t),s=Math.sin(t)
      vertex([a[0]+r*c,a[1],a[2]+r*s],[c,.1,s],.012,.024,tint,.75);vertex([b[0]+q*c,b[1],b[2]+q*s],[c,.1,s],.012,.024,tint,1)
      if(i){const k=first+i*2;index.push(k-2,k-1,k,k,k-1,k+1)}
    }
  }
  /** A bent card from the branch outwards. */
  function card(o:Point,out:Point,across:Point,n:Point,half:0|1,tint:number,shade:number,sag:number){
    const first=xyz.length/3
    for(const [t,drop] of [[0,0],[.55,.25],[1,1]] as const)for(const s of [-.5,.5])
      vertex([o[0]+out[0]*t+across[0]*s,o[1]+out[1]*t+across[1]*s-sag*drop,o[2]+out[2]*t+across[2]*s],n,(half+.5+s*.94)/2,.03+.94*t,tint,shade*(.72+.34*t))
    for(const k of [0,2])index.push(first+k,first+k+1,first+k+2,first+k+2,first+k+1,first+k+3)
  }
  function tree(kin:Kin,x:number,y:number,z:number,h:number,seed:number,light=false){
    count++
    const r=(k:number)=>chance(seed*3.7+k*1.31+x*.11),lean=(r(1)-.5)*.07*h,at=(t:number):Point=>[x+lean*t*t,y+h*t,z+lean*.6*t*t]
    if(kin==='conifer'){
      trunk([x,y-.4,z],at(.95),h*.021+.1,.03,0x7d6552)
      // Old trees: bare below, with gaps, uneven sides and often a second leader.
      const tiers=light?20:44,tint=pick([0x7d8560,0x737e58,0x8f8660,0x857f5a],seed+.2),fork=r(5)<.6?.1+.08*r(6):0,side=r(8)*6.3
      for(let i=0;i<tiers;i++){
        const t=.14+.85*((i+.5*r(i+200))/tiers),o=at(t),twin=fork&&t>.5&&i%2?1:0
        const p:Point=[o[0]+twin*fork*h*(t-.4)*Math.cos(side),o[1]-twin*h*.05,o[2]+twin*fork*h*(t-.4)*Math.sin(side)]
        for(let k=0;k<3;k++){
          const a=i*2.4+k*2.09+r(k+i)*.9,gust=.62+.38*Math.sin(a*2+side+t*9),reach=h*(.25*(1-t)**.62*Math.min(1,.45+t*2.2)+.02)*(.55+.45*gust)*(.75+.5*r(i+3+k*50))
          const c=Math.cos(a),s=Math.sin(a),roll=(r(i*3+k)-.5)*1.9,w=reach*(light?.95:.72),rise=reach*(.34*r(i+k*31)-.12)
          card(p,[c*reach,rise,s*reach],[-s*w*Math.cos(roll),w*Math.sin(roll),c*w*Math.cos(roll)],[c*.7,.75,s*.7],1,tint,.72+.42*t+.3*(r(i+k*9)-.5),reach*.4)
        }
      }
      return
    }
    const round=kin==='round',lobes=light?3:5,crowns=round
      ?Array.from({length:lobes},(_,i)=>{const a=i*2.39996,q=i?.12+.07*r(i+15):0;return [q*Math.cos(a),.7+(i?.24*(r(i+25)-.45):.05),q*Math.sin(a),light?.27:.21,light?.31:.27] as const})
      :[[0,.86,0,.12,.15],[.09,.7,.05,.14,.14],[-.1,.6,.05,.14,.12],[.03,.48,-.11,.14,.11],[-.02,.74,-.07,.13,.15]] as const
    trunk([x,y-.4,z],at(round?.58:.8),h*(round?.028:.019)+.05,h*.012,round?0x7f6a56:0xc0b09a)
    const tint=pick(round?[0x84985a,0x93a162,0x7a9052,0x9ea368]:[0x94a27a,0x8b9b6e,0x9fa87c],seed+.2)
    for(const [i,[dx,cy,dz,rx,ry]] of crowns.entries()){
      const spin=r(9)*6.3,X=dx*Math.cos(spin)-dz*Math.sin(spin),Z=dx*Math.sin(spin)+dz*Math.cos(spin),o=at(cy),n=round?(light?11:17):(light?8:13)
      if(i&&!light)trunk(at(.42),[o[0]+X*h,o[1],o[2]+Z*h],h*.011,.03,round?0x7f6a56:0xc0b09a,4)
      for(let k=0;k<n;k++){
        const v=1-2*(k+.5)/n,a=k*2.39996+i+r(2)*6,q=Math.sqrt(1-v*v),bump=.75+.45*r(k+i*20+30),d=[q*Math.cos(a),v,q*Math.sin(a)] as const
        const size=h*(round?light?.3:.215:.165)*(.8+.4*r(k+60))*(light?1.15:1),roll=r(k+90)*6.3
        const p:Point=[o[0]+(X+d[0]*rx*.72*bump)*h,o[1]+d[1]*ry*.72*bump*h,o[2]+(Z+d[2]*rx*.72*bump)*h]
        // Two directions across the ray from the middle of the crown.
        const e=[-Math.sin(a),0,Math.cos(a)] as const,f=[-v*Math.cos(a),q,-v*Math.sin(a)] as const,c=Math.cos(roll),s=Math.sin(roll),tilt=.55
        const g=[0,1,2].map(j=>(e[j]!*c+f[j]!*s)*size+d[j]!*size*tilt) as unknown as Point,b=[0,1,2].map(j=>(f[j]!*c-e[j]!*s)*size) as unknown as Point
        card([p[0]-g[0]/2,p[1]-g[1]/2,p[2]-g[2]/2],g,b,[d[0]*.8+X*2,d[1]+.35+(cy-.65),d[2]*.8+Z*2],0,tint,.8+.2*v+.6*(cy-.68)+.2*(r(k+7)-.5),round?0:size*.3)
      }
    }
  }
  function mesh(name:string,shadow=false){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3)).setAttribute('normal',new Float32BufferAttribute(normals,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2)).setAttribute('color',new Uint8BufferAttribute(rgba,4,true)).setIndex(index)
    const mesh=new Mesh(g,foliage())
    mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=shadow
    return mesh
  }
  return {tree,mesh,count:()=>count}
}
export type Grove=ReturnType<typeof grove>

// ---- The park
export const white=0xf3efe6,lawn=0x7a7e50,earth=0xa79b88,asphalt=0x55534f,lawnTint=lawn
const edge=(()=>{
  const line=banks.find(b=>b.side==='park')!.line
  if(!openedMarina)return line
  // ENV_87. From the old rail on, src/marina/build.ts has the wall.
  const i=line.findIndex(p=>p[1]<= -482),a=line[i-1]!,b=line[i]!,t=(-482-a[1])/(b[1]-a[1])
  return [[mix(a[0],b[0],t),-482] as Pair,...line.slice(i)]
})()
/** The inner edge of La Marina, from the bridge up to the corner of Villalba, and from the bridge down to the rail. */
const cut=(z:number)=>{const i=edge.findIndex(p=>p[1]<z),a=edge[i-1]!,b=edge[i]!,t=(z-a[1])/(b[1]-a[1]);return {i,p:[mix(a[0],b[0],t),z] as Pair}}
const above=cut(-563.7),over=cut(-547.1)
export const northSide:readonly Pair[]=[above.p,...edge.slice(above.i)],southSide:readonly Pair[]=[...edge.slice(0,over.i),over.p]
const upperX=[over.p[0],-342,-310.4,-305,-256.2]
const parkRing:Pair[]=[...northSide,[-256,northEdge(-256)],...[...upperX].slice(1,-1).reverse().map((x):Pair=>[x,northEdge(x)]),[above.p[0]+.02,-563.45]]
/** La Marina goes on to the south as mapped. */
export const further:readonly Pair[]=beside([[-377.2,-489.3],[-366.1,-402.5],[-364.5,-390]],5.6)
export const hillEnd=-401
const hillRing:Pair[]=[...southSide.slice().reverse(),[mix(further[0]![0],further[1]![0],(-hillEnd-489.3)/-86.8),hillEnd],[-252,hillEnd],[-252,southEdge(-252)],...[...upperX].reverse().map((x):Pair=>[x,southEdge(x)])]
/** A narrow road, closed to the player, climbs between the lawn and the houses. */
export const ramp:readonly Pair[]=[[-372.6,-505],[-362,-501.5],[-350,-501],[-338,-504],[-326,-509.5],[-314,-516],[-302,-522],[-288,-526.5],[-272,-529.5],[-252,-530.5]]
const rampLevels=(()=>{
  const n=40,l=measure(ramp),y=Array.from({length:n+1},(_,i)=>{const {x,z}=along(ramp,i/n*l);return slope(x,z)})
  for(let k=0;k<60;k++)for(let i=1;i<n;i++)y[i]=(y[i-1]!+y[i+1]!)/2*.6+y[i]!*.4
  return (s:number)=>{const t=clamp01(s/l)*n,i=Math.min(n-1,Math.floor(t));return mix(y[i]!,y[i+1]!,t-i)}
})()
/** land(), but beside the bridge the grass climbs slowly along its high walls. */
export function slope(x:number,z:number){
  const away=24*smooth((-312-x)/40)
  if(!away)return land(x,z)
  const E=near('east',x,z),C=near('connector',x,z),north=z<-555
  const low=Math.max(.01,E.d-widths.park),flat=Math.max(.01,north?northEdge(x)-z:z-southEdge(x))+away,side=Math.max(.01,north?C.d-widths.connector:-252-x)
  return ((E.y+.1)/low+(road-.05)/flat+(north?C.y-.05:road-.05)/side)/(1/low+1/flat+1/side)
}
export function hill(x:number,z:number){
  if(openedVillalba&&z>=-552&&x>= -374&&z<=-436)return besideLoop(x,z)
  const y=slope(x,z)
  if(z<-552||x< -374)return y
  const {d,s}=toLine(ramp,x,z)
  return mix(rampLevels(s),y,smooth((d-3.2)/6))
}

// ENV_80. With the park road open: the lawn inside it, and the houses on its other side.
const deckLine=upperX.map((x):Pair=>[x,southEdge(x)]).filter(([x])=>x<parkWall.at(-1)![0]-1)
const north=southSide.findIndex(p=>p[1]<mouthOfLoop[0][1])
export const lawnRing:readonly Pair[]=openedVillalba?[mouthOfLoop[0],...southSide.slice(north),...deckLine,...[...parkWall].reverse()]:hillRing
const outerRing:readonly Pair[]=openedVillalba?[mouthOfLoop[1],...outerWall,...villalbaWest,[-263.5,-463],[-263.5,hillEnd],[mix(further[0]![0],further[1]![0],(-hillEnd-489.3)/-86.8),hillEnd],...southSide.slice(0,north).filter(p=>p[1]>mouthOfLoop[1][1])]:hillRing
/** Between the streets, each pulls the ground to its own level. */
function besideLoop(x:number,z:number){
  const E=near('east',x,z),L=near('loop',x,z),park=L.side>0,low=Math.max(.01,E.d-widths.park),lane=Math.max(.01,L.d-(park?loopWidth.park:loopWidth.outer))
  const flat=Math.max(.01,park?z-southEdge(x):Math.hypot(Math.max(0,-262-x),Math.max(0,-villalbaEnd-60+z)))+(park?24*smooth((-312-x)/40):0)
  return ((E.y+.1)/low+(L.y+.1)/lane+(road-.05)/flat)/(1/low+1/lane+1/flat)
}

function baluster(m:Brush,x:number,y:number,z:number,h:number){m.block(x,y,z,0,1,.09,h*.45,.09,white,'wall',.17,.17);m.block(x,y+h*.45,z,0,1,.17,h*.55,.17,white,'wall',.08,.08)}
function pillar(m:Brush,x:number,y:number,z:number,tx:number,tz:number,w:number,h:number){m.block(x,y,z,tz,-tx,w,h,w,white);m.block(x,y+h,z,tz,-tx,w+.1,.09,w+.1,white);m.block(x,y+h+.09,z,tz,-tx,w,.2,w,white,'wall',0)}
/** A white balustrade. Its open side, on the right of the line, stays behind the line. */
export function balustrade(m:Brush,path:readonly Pair[],level:Level,h:number,gap=3.2,foot=.5){
  const l=measure(path),n=Math.max(1,Math.round(l/gap)),step=l/n
  m.wall(path,(x,z)=>level(x,z)-foot,(x,z)=>level(x,z)+.24,.26,white,.02)
  const rail=(low:number)=>(x:number,z:number)=>level(x,z)+low
  m.wall(beside(path,.02),rail(h-.16),rail(h),.24,white,.02)
  for(let i=0;i<=n;i++){
    const s=clamp01(i/n)*l,a=along(path,Math.min(l-.2,Math.max(.2,s))),px=a.x+a.tz*.24,pz=a.z-a.tx*.24
    pillar(m,px,level(a.x,a.z)-foot,pz,a.tx,a.tz,.34,h+foot+.05)
    if(i===n)break
    const k=Math.round(step/.42)
    for(let j=1;j<k;j++){const b=along(path,s+j*step/k);baluster(m,b.x+b.tz*.14,level(b.x,b.z)+.24,b.z-b.tx*.14,h-.4)}
  }
}
/** The limit of the walkable ground: a low white wall with posts. */
export function limit(m:Brush,path:readonly Pair[],level:Level,h=.62){
  m.wall(path,(x,z)=>level(x,z)-.7,(x,z)=>level(x,z)+h,.24,white)
  const l=measure(path),n=Math.round(l/3.4),[end,side]=openedVillalba?[.45,.31]:[.2,.27]
  for(let i=0;i<=n;i++){const a=along(path,Math.min(l-end,Math.max(end,i/n*l)));pillar(m,a.x+a.tz*side,level(a.x,a.z)-.5,a.z-a.tx*side,a.tx,a.tz,.32,h+.68)}
}
/** Small white obelisks, as on the lawn in the photograph. */
function obelisk(m:Brush,x:number,y:number,z:number){m.block(x,y-.2,z,0,1,.62,.45,.62,white);m.block(x,y+.25,z,0,1,.4,1.05,.4,white,'wall',.2,.2);m.block(x,y+1.3,z,0,1,.2,.16,.2,white,'wall',0)}
function bench(m:Brush,x:number,y:number,z:number,nx:number,nz:number){m.block(x,y-.1,z,nx,nz,1.7,.5,.42,white);m.block(x,y+.4,z,nx,nz,1.8,.07,.5,0xddd6c8)}
const pavement:Level=(x,z)=>avenueHeight(x,z)

const eastLine=lines.east.map(([x,z]):Pair=>[x,z])
type Spot=readonly [Kin,number,number,number]
/** Low branches of a conifer stay on its own side of the walls. */
function plant(g:Grove,spots:readonly Spot[],free:Level,level:Level,seed:number){
  spots.forEach(([kin,x,z,h],i)=>{
    for(let k=0;k<30&&kin==='conifer'&&free(x,z)<h*.3;k++){
      const a=free(x+.5,z)-free(x-.5,z),b=free(x,z+.5)-free(x,z-.5),l=Math.hypot(a,b)||1
      x+=a/l*.4;z+=b/l*.4
    }
    g.tree(kin,x,level(x,z),z,h,seed+i)
  })
}
function northPark(m:Brush,g:Grove){
  const free=inside(parkRing)
  m.ground([-374,-250,-624,-560],2,(x,z)=>free(x,z)-.05,slope,lawn,'grass')
  limit(m,northSide.slice().reverse(),pavement)
  // Under the arch the pavement goes on to the abutment.
  const open=inside(outline)
  m.ground([-366,-359,-565,-546],1,(x,z)=>-open(x,z)-.02,(x,z)=>pavement(x,z)-.01,0x99938a,'road')
  // Three terraces follow the road round the hill.
  const bend=eastLine.slice(3,10)
  for(const [i,d] of [15,26,37].entries()){
    const line=refine(beside(bend.slice().reverse(),-d),2).filter(([x,z])=>free(x,z)>5&&z<-567-i*2)
    if(line.length<4)continue
    balustrade(m,line.slice().reverse(),slope,.72,3,.6)
    const l=measure(line)
    for(let s=3;s<l-2;s+=5.2){
      const a=along(line,s),k=i===1?2.6:-2.4,x=a.x+a.tz*k,z=a.z-a.tx*k
      if(i===1)obelisk(m,x,slope(x,z),z);else if(Math.round(s/5.2)%2)bench(m,x,slope(x,z),z,a.tz,-a.tx)
    }
  }
  const spots:readonly Spot[]=[
    ['conifer',-354,-569,17],['conifer',-344,-567.6,15],['conifer',-333,-569.5,18],['conifer',-324,-567.4,14],['conifer',-311,-568,16.5],['conifer',-298,-566.5,15],['conifer',-287,-568.4,17.5],
    ['round',-277,-567,7],['conifer',-268,-568,14],['round',-262.5,-575,6.5],['round',-263.5,-589,7],['round',-265,-603,6.5],['round',-267,-613.5,6],
    ['round',-281,-615,6.5],['round',-296,-614.5,7],['round',-311,-608,7.5],['round',-327,-600,7],['round',-341,-587,7.5],['round',-351,-575,6],
    ['conifer',-280,-596,13],['conifer',-302,-592,15],['round',-318,-583,8],['round',-289,-582,7.5],['conifer',-272,-584,12],['round',-335,-577,6.5]]
  plant(g,spots,free,slope,1)
  for(let i=0;i<46;i++){const x=mix(-366,-258,chance(i+300)),z=mix(-616,-564,chance(i+400));if(free(x,z)>1.6&&free(x,z)<6)g.tree('round',x,slope(x,z)-.55,z,1.7+.8*chance(i),i+50,true)}
}
function upperWalls(m:Brush){
  const level=()=>road+.13
  balustrade(m,[-310.2,-305,-256,-254.7].map((x):Pair=>[x,northEdge(x)]),level,.95,3,1.1)
  const corner=openedVillalba?parkWall.filter(p=>p[1]<bend):[]
  balustrade(m,[...corner,...(openedVillalba?[]:[-256.1]),-305,-310.2].map((p):Pair=>typeof p==='number'?[p,southEdge(p)]:p),level,.95,3,1.1)
  // Square pillars where the way to the bridge begins.
  if(openedVillalba)for(const [x,z] of [[-283,southEdge(-283)+.6],[-287.5,southEdge(-287.5)+.6],[-283,northEdge(-283)-.6],[-287.5,northEdge(-287.5)-.6]] as const)pillar(m,x,road-.4,z,1,0,.8,3.5)
}
/** North of this Z the park has a balustrade, south of it a plain low wall. */
const bend=-533
function besideThePark(m:Brush,g:Grove){
  const lawn=inside(lawnRing),south=inside(outerRing)
  m.ground([-376,-256,-552,-482],2,(x,z)=>lawn(x,z)-.05,hill,lawnTint,'grass')
  m.ground([-376,-254,-532,hillEnd],2,(x,z)=>south(x,z)-.05,hill,earth,'road')
  const down=southSide.slice().reverse(),cutAt=down.findIndex(p=>p[1]>mouthOfLoop[0][1])
  limit(m,[...down.slice(0,cutAt),mouthOfLoop[0]],pavement);limit(m,[mouthOfLoop[1],...down.slice(cutAt).filter(p=>p[1]>mouthOfLoop[1][1])],pavement)
  // Both walls begin a hand's width inside the mouth, so their caps stay off La Marina.
  const inset=(path:readonly Pair[]):Pair[]=>[[path[0]![0]+.15,path[0]![1]],...path.slice(1)]
  limit(m,inset(parkWall.filter(p=>p[1]>=bend)),pavement)
  m.wall([[over.p[0]+.1,-547.05],[-357.5,-547.05]],(x,z)=>pavement(x,z)-1,(x,z)=>Math.max(pavement(x,z)+.6,hill(x,z)+.3),.3,white)
  // The outer wall rises with the street above it. Villalba looks over it.
  const upper=(x:number,z:number)=>smooth((x+264)/5)*smooth((-487-z)/8)
  m.wall(inset(outerWall).reverse(),(x,z)=>pavement(x,z)-.8,(x,z)=>mix(pavement(x,z)+1.1,road+.13+.8,upper(x,z)),.43,0xc4bcae)
  const over500=villalbaWest.filter(p=>p[1]>-502)
  m.wall([...over500].reverse(),(x,z)=>Math.min(road,hill(x-.6,z))-1,()=>road+.13+.8,.4,0xc4bcae)
  for(const [i,z] of [-540.5,-531].entries()){
    const line=refine([[-272,z],[-300,z+.5],[-330,z+3+i],[-352,z+7+i*3]],3).filter(([x,z])=>lawn(x,z)>3)
    if(line.length<3)continue
    if(i)balustrade(m,line.slice().reverse(),hill,.7,3,.6)
    const l=measure(line)
    for(let s=2;s<l;s+=4.4){const a=along(line,s),x=a.x+a.tz*1.8,z=a.z-a.tx*1.8;if(!i)obelisk(m,x,hill(x,z),z);else if(Math.round(s/4.4)%3===1)bench(m,x,hill(x,z),z,a.tz,-a.tx)}
  }
  const row=(from:number,to:number,by:number):Pair[]=>refine(beside([[-377.2,-489.3],[-366.1,-402.5]],by),4).filter(([,z])=>z>from&&z<to)
  const clear:Level=(x,z)=>south(x,z)-1.2,set=4.5
  // A row of houses above the outer wall, then the rows that face La Marina behind it.
  terrace(m,beside(refine(lines.loop.map(([x,z]):Pair=>[x,z]).filter(([x,z])=>x>-352&&z>-500),3),-loopWidth.outer-set),{seed:301,ground:hill,left:true,fine:true,deep:8.5,clear})
  for(const [i,by] of [10.4,26,41.5,57,72.5,88,103].entries())
    terrace(m,row(i?-466:-493,hillEnd,by),{seed:20+i*31,ground:hill,left:false,fine:true,clear,deep:i?9.2:10,gaps:.1})
  const spots:readonly Spot[]=[['conifer',-339,-541,16],['conifer',-324,-543,18],['conifer',-309,-542,16.5],['conifer',-297,-543.5,17.5],['conifer',-283,-540,14.5],['conifer',-271,-533,17],['conifer',-270,-519,19],['round',-268,-508,6.5],
    ['conifer',-345,-514,13],['round',-352,-517,7],['round',-361,-522,6],['round',-335,-499,7],['round',-318,-497,7.5],['conifer',-303,-500,16],['round',-290,-494,7],['round',-277,-498,7.5],['conifer',-284,-514,17.5],['round',-300,-520,7],['round',-322,-516,6.5],['round',-363,-511,5.5]]
  plant(g,spots.filter(([,x,z])=>lawn(x,z)>1.5),lawn,hill,80)
  const front=row(-492,hillEnd,7.7)
  for(let s=5,i=0;s<measure(front);s+=11,i++){const a=along(front,s);if(south(a.x,a.z)>1)g.tree('round',a.x,hill(a.x,a.z),a.z,4.6+1.4*chance(i+9),i+120,true)}
}
function hillside(m:Brush,g:Grove){
  if(openedVillalba)return besideThePark(m,g)
  const free=inside(hillRing),path=(x:number,z:number)=>toLine(ramp,x,z).d,half=3.1
  const above=(x:number,z:number)=>{const s=toLine(ramp,x,z).s,a=along(ramp,s);return (x-a.x)*a.tz-(z-a.z)*a.tx>0}
  // The pavement at the mouth of the ramp lies over the ground.
  const low:Level=(x,z)=>hill(x,z)-(free(x,z)<3.2&&Math.hypot(x-ramp[0]![0],z-ramp[0]![1])<8.5?.16:0)
  m.ground([-376,-252,-552,-498],2,(x,z)=>Math.min(free(x,z)-.05,above(x,z)?path(x,z)-half:-1),hill,lawn,'grass')
  m.ground([-376,-252,-540,-496],2,(x,z)=>Math.min(free(x,z)-.05,half-path(x,z)),low,asphalt,'road')
  m.ground([-376,-252,-536,hillEnd],3,(x,z)=>Math.min(free(x,z)-.05,above(x,z)?-1:path(x,z)-half),low,earth,'road')
  // The limit runs on past the mouth of the ramp as posts.
  const down=southSide.slice().reverse(),split=toLine(down,ramp[0]![0],ramp[0]![1]).s,total=measure(down)
  const piece=(a:number,b:number)=>refine(down,1).filter(p=>{const s=toLine(down,...p).s;return s>=a&&s<=b})
  limit(m,piece(0,split-4),pavement);limit(m,piece(split+4,total),pavement)
  for(let i=-2;i<=2;i++){const a=along(down,split+i*1.55);pillar(m,a.x+a.tz*.25,pavement(a.x,a.z)-.3,a.z-a.tx*.25,a.tx,a.tz,.3,1.05)}
  m.wall([[over.p[0]+.1,-547.05],[-357.5,-547.05]],(x,z)=>pavement(x,z)-1,(x,z)=>Math.max(pavement(x,z)+.6,hill(x,z)+.3),.3,white)
  const mouth=piece(split-4.6,split+8),rows=[.5,1.2,2,2.8,3.6].map(d=>beside(mouth,d)),lip=beside(mouth,-.9)
  const under=(p:Pair):Point=>[p[0],pavement(...p)-.03,p[1]],top=(p:Pair,by:number):Point=>[p[0],hill(...p)+by,p[1]]
  for(let i=1;i<mouth.length;i++){
    const strips=[[under(lip[i-1]!),under(lip[i]!)],[under(mouth[i-1]!),under(mouth[i]!)],...rows.map(row=>[top(row[i-1]!,.03),top(row[i]!,.03)])]
    strips.slice(1).forEach(([d,c],k)=>m.face([...strips[k]!,c!,d!],0x99938a,'road'))
  }
  // White retaining wall on the side of the lawn, as in the photograph.
  const curb=beside(refine(ramp,3),half).filter(([x])=>x>-368&&x<-262)
  m.wall(curb,(x,z)=>hill(x,z)-.6,(x,z)=>hill(x,z)+.75,.3,white)
  for(const [i,z] of [-540.5,-531].entries()){
    const line=refine([[-262,z],[-300,z+.5],[-330,z+3+i],[-352,z+7+i*3]],3).filter(([x,z])=>free(x,z)>3&&path(x,z)>6&&above(x,z))
    if(line.length<3)continue
    if(i)balustrade(m,line.slice().reverse(),hill,.7,3,.6)
    const l=measure(line)
    for(let s=2;s<l;s+=4.4){const a=along(line,s),x=a.x+a.tz*1.8,z=a.z-a.tx*1.8;if(!i)obelisk(m,x,hill(x,z),z);else if(Math.round(s/4.4)%3===1)bench(m,x,hill(x,z),z,a.tz,-a.tx)}
  }
  const row=(from:number,to:number,by:number):Pair[]=>refine(beside([[-377.2,-489.3],[-366.1,-402.5]],by),4).filter(([,z])=>z>from&&z<to)
  const clear:Level=(x,z)=>Math.min(free(x,z)-1.2,above(x,z)?-1:path(x,z)-half-1.6)
  for(const [i,by] of [10.4,26,41.5,57,72.5,88,103].entries()){
    const line=[...(i?[beside([[-377.2,-489.3],[-366.1,-402.5]],by)[0]!].map(([x,z]):Pair=>[x-5.2,z-40]):[]),...row(-498,hillEnd,by)]
    terrace(m,line,{seed:20+i*31,ground:hill,left:false,fine:true,clear,deep:i?9.2:10,gaps:.1})
  }
  // Houses that look over the ramp onto the lawn.
  terrace(m,beside(refine(ramp,3),-half-2),{seed:301,ground:hill,left:true,fine:true,deep:8.5,clear:(x,z)=>Math.min(free(x,z)-1,path(x,z)-half-1)})
  const spots:readonly Spot[]=[['conifer',-339,-541,16],['conifer',-324,-543,18],['conifer',-309,-542,16.5],['conifer',-297,-543.5,17.5],['conifer',-283,-541.5,14.5],['round',-271,-543,7],
    ['conifer',-345,-514,13],['conifer',-338,-512,15],['round',-354,-512,7],['round',-362,-516,6],['round',-318,-524,6.5],['round',-303,-531,6.5],['round',-284,-534,6],['round',-265,-536,6.5]]
  plant(g,spots,free,hill,80)
  const front=row(-498,hillEnd,7.7)
  for(let s=5,i=0;s<measure(front);s+=11,i++){const a=along(front,s);g.tree('round',a.x,hill(a.x,a.z),a.z,4.6+1.4*chance(i+9),i+120,true)}
}

export function park(_stone:MeshStandardMaterial):Group{
  const root=new Group(),a=brush(),b=brush(),g=grove(),h=grove()
  root.name='Parque del Puente Grau'
  northPark(a,g);upperWalls(a);hillside(b,h)
  root.add(a.mesh('Parque · césped y muros',true),g.mesh('Parque · árboles',true),b.mesh('Ladera sur · casas inventadas',true),h.mesh('Ladera sur · árboles',true))
  return root
}
