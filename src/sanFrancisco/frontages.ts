// ENV_34 • Street frontages along Calle San Francisco.
//
// Each of the six block faces is divided into parcels from an authored plan
// that follows references 04–18 in tasks/SAN_FRANCISCO.md. Seven building
// families share the ENV_39 primitives (streetFacade.ts): coursed sillar,
// joinery, forged iron and recessed glass. Corner parcels turn along the
// cross street with full returns. Everything is deterministic and batched
// into one masonry and one glass mesh per block.
//
// Frame: plaza metres, Y up. Facing the church the route runs toward −Z,
// left is −X. A facade's local u runs along the wall, v points out into the
// street and y is height above the wall base.
import { Group } from 'three/webgpu'
import { coursedStone, streetBatch, windowGlass, type StreetBatch } from '../streetFacade'
import type { BuilderInput, BuilderOutput, Solid } from './contracts'
import type { Leg, Side, XZ } from './layout'

export type Family='shop'|'sillar'|'pointed'|'balcony'|'tall'|'modern'|'terrace'
type Spec={family:Family,share:number,height:number,wash?:number,variant?:number}

// Shared tints. Wood and iron must match the ENV_39 finish keys exactly.
const iron=0x292929, oak=0x67402c, walnut=0x563e30, teal=0x36504b, slate=0x40494c
const lime=0xf3eee3, cream=0xeadcbf, ochre=0xe8bd5a, rose=0xefc1ab, blush=0xf0cdb8
const grey=0xd2cbbf, basalt=0x4b4846, soot=0x6a625b, shutter=0x8c8f8e
const leaf=0x55703c, trim=0xfbf6ec
// Pale sillar varies from house to house with quarry and weathering.
const sillars=[0xe6e0d3,0xece6da,0xdfd8ca,0xe9e2d2]

// Parcels listed from the plaza end toward the church on each side. Shares
// are relative widths, normalised to each face's measured length.
// References: 13/14/16 block 1, 12 the Moral corner, 10 and 08 block 2,
// 09/07/06/05/04 block 3. See the ENV_34 evidence for the mapping.
export const plan:Record<`${Leg}-${Side}`,Spec[]>={
  'passage-moral-left':[
    {family:'shop',share:7,height:4.4,wash:lime,variant:0},
    {family:'shop',share:9,height:4.8,wash:0xf6f1e6,variant:1},
    {family:'balcony',share:8,height:7.4,wash:lime,variant:2},
    {family:'shop',share:7,height:4.6,wash:0xefe7d8,variant:2},
    {family:'shop',share:8,height:5.1,wash:lime,variant:3},
    {family:'tall',share:15,height:11.2,wash:cream,variant:0},
  ],
  'passage-moral-right':[
    {family:'sillar',share:21,height:7.2,variant:0},
    {family:'sillar',share:12,height:7.8,variant:3},
    {family:'pointed',share:21,height:9.4,wash:rose,variant:0},
  ],
  'moral-ugarte-left':[
    {family:'shop',share:14,height:4.9,wash:lime,variant:4},
    {family:'sillar',share:16,height:6.2,variant:1},
    {family:'sillar',share:13,height:6.8,variant:2},
    {family:'balcony',share:12,height:8.1,wash:cream,variant:0},
    {family:'sillar',share:18,height:6.0,variant:4},
    {family:'shop',share:10,height:5.2,wash:0xf1ebe0,variant:1},
    {family:'sillar',share:15,height:6.6,variant:5},
    {family:'balcony',share:15.5,height:8.4,wash:ochre,variant:1},
  ],
  'moral-ugarte-right':[
    {family:'shop',share:10,height:5.0,wash:lime,variant:2},
    {family:'sillar',share:20,height:7.6,variant:6},
    {family:'sillar',share:18,height:8.2,variant:7},
    {family:'sillar',share:24,height:6.4,variant:2},
    {family:'balcony',share:12,height:7.8,wash:lime,variant:3},
    {family:'sillar',share:16,height:6.9,variant:0},
    {family:'balcony',share:13.5,height:8.0,wash:lime,variant:4},
  ],
  'ugarte-zela-left':[
    {family:'modern',share:22,height:12.4,variant:0},
    {family:'modern',share:10,height:10.2,variant:1},
    {family:'balcony',share:12,height:8.6,wash:blush,variant:5},
    {family:'balcony',share:16,height:8.8,wash:lime,variant:6},
    {family:'sillar',share:10,height:6.4,variant:3},
    {family:'terrace',share:45,height:5.2,variant:0},
  ],
  'ugarte-zela-right':[
    {family:'balcony',share:13,height:8.2,wash:lime,variant:7},
    {family:'balcony',share:12,height:7.6,wash:0xf2ead9,variant:2},
    {family:'sillar',share:14,height:6.8,variant:5},
    {family:'sillar',share:30,height:7.2,variant:8},
    {family:'sillar',share:18,height:7.6,variant:6},
    {family:'sillar',share:28,height:6.6,variant:1},
  ],
}

export type Wall={a:XZ,b:XZ,n:XZ,length:number}
// A return records which of its ends, a or b, meets the front at the corner.
export type Return=Wall & {corner:'a'|'b'}
export type Parcel={id:string,leg:Leg,side:Side,index:number,family:Family,height:number,
  wash:number,variant:number,seed:number,front:Wall,returns:Return[]}

function rng(seed:number){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6d2b79f5)>>>0
    let t=Math.imul(a^(a>>>15),a|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const lerp=(a:XZ,b:XZ,t:number)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})

// A wall from a to b facing outward. Swap the ends so that the writer's
// tangent (nz, −nx) runs from a to b with n pointing into the street.
function wall(p:XZ,q:XZ,outward:XZ):Wall{
  const length=Math.hypot(q.x-p.x,q.z-p.z)
  let dx=(q.x-p.x)/length,dz=(q.z-p.z)/length
  let a=p,b=q
  if(-dz*outward.x+dx*outward.z<0){a=q;b=p;dx=-dx;dz=-dz}
  return {a,b,n:{x:-dz,z:dx},length}
}

/** Parcel plan for a layout: front walls along each face and returns at corners. */
export function parcels(layout:BuilderInput['layout']):Parcel[]{
  const out:Parcel[]=[]
  for(const f of layout.frontages){
    const specs=plan[`${f.leg}-${f.side}`]
    const outward={x:f.side==='left'?1:-1,z:0}
    // Arc length along the sampled wall line, plaza end first.
    const pts=f.line,acc=[0]
    for(let i=1;i<pts.length;i++)acc.push(acc[i-1]!+Math.hypot(pts[i]!.x-pts[i-1]!.x,pts[i]!.z-pts[i-1]!.z))
    const total=acc.at(-1)!
    // Parcel ends lie on the layout's wall curve, not on the sampled chords.
    const at=(s:number)=>{
      let i=1
      while(i<acc.length-1 && acc[i]!<s)i++
      const p=lerp(pts[i-1]!,pts[i]!,clamp((s-acc[i-1]!)/(acc[i]!-acc[i-1]!),0,1))
      return {x:layout.section(p.z).edges[f.side==='left'?0:3],z:p.z}
    }
    const sum=specs.reduce((t,p)=>t+p.share,0)
    let s=0
    for(const [index,spec] of specs.entries()){
      const e=index===specs.length-1?total:s+spec.share/sum*total
      const front=wall(at(s),at(e),outward)
      const seed=(f.leg.length*131+index*977+(f.side==='left'?17:61)+(spec.variant??0)*7919)>>>0
      out.push({id:`${f.leg}-${f.side}-${index}`,leg:f.leg,side:f.side,index,family:spec.family,height:spec.height,
        wash:spec.wash??sillars[(index+(f.side==='left'?0:2))%sillars.length]!,variant:spec.variant??0,seed,front,returns:[]})
      s=e
    }
  }
  // Corner parcels turn along the cross street up to its end closure.
  for(const c of layout.crossings){
    for(const k of c.corners){
      if(c.cross==='Zela' && !k.near)continue
      const closure=c.closures[k.side==='left'?0:1]!
      const leg=layout.legAt(k.near?c.zone.z1+.01:c.zone.z0-.01)
      const face=out.filter(p=>p.leg===leg && p.side===k.side)
      const corner=k.near?face.at(-1)!:face[0]!
      const end={x:closure.at,z:k.building.z}
      const r=wall(k.building,end,{x:0,z:k.near?-1:1})
      corner.returns.push({...r,corner:r.a===k.building?'a':'b'})
    }
  }
  return out
}

// Local writer for one wall. u along the wall from a, v out into the street.
// Alternate facets of one wall sit 3 mm out and 2 mm up, so members that
// meet at a slight angle never share a plane in the wedge where they cross.
export function writer(m:StreetBatch,g:StreetBatch,w:Wall,base:number,shift=0){
  const {a,n}=w
  const along={x:n.z,z:-n.x}
  const at=(u:number,v:number)=>({x:a.x+along.x*u+n.x*(v+.003*shift),z:a.z+along.z*u+n.z*(v+.003*shift)})
  const lift=base+.002*shift
  return {
    piece(u:number,y:number,v:number,width:number,height:number,depth:number,tint:number,infill?:'ashlar'|'pier'|'head'|'sill'|'plinth'|'surround',jambs=0,light=0){
      if(width<=.002 || height<=.002)return
      const p=at(u,v)
      m.box(p.x,y+lift,p.z,n.x,n.z,width,height,depth,tint,infill,jambs,light)
    },
    raised(u:number,y:number,v:number,width:number,height:number,tint:number,light=0){
      const p=at(u,v)
      m.raised(p.x,y+lift,p.z,n.x,n.z,width,height,tint,light)
    },
    pane(u:number,y:number,v:number,width:number,height:number,lit:boolean){
      const p=at(u,v)
      g.windowPane(p.x,y+lift,p.z,n.x,n.z,width,height,lit)
    },
    // A side-on member at u, facing along the wall, for balcony returns.
    side(u:number,y:number,v:number,width:number,height:number,dir:number,tint:number){
      const p=at(u,v)
      m.box(p.x,y+lift,p.z,along.x*dir,along.z*dir,width,height,0,tint)
    },
    /** World position of a point on this wall, for tooling. */
    world(u:number,y:number,v:number){const p=at(u,v);return {x:p.x,y:y+lift,z:p.z,nx:n.x,nz:n.z}},
    length:w.length,
  }
}
export type Writer=ReturnType<typeof writer>
// Doorways at street level, collected while a district builds (for tests).
let doorways:ReturnType<Writer['world']>[]|undefined
/** An open, glazed shop front at street level: residents may stop to look in. */
export type Display=ReturnType<Writer['world']> & {w:number}
let displays:Display[]|undefined

type Kind='door'|'window'|'shop'|'french'|'blind'
export type Opening={u:number,w:number,bottom:number,top:number,kind:Kind,head?:'flat'|'arch'|'point',grille?:'flush'|'cage'|'ornate'|'lattice'|'gate'|undefined,
  surround?:'carved'|'moulded'|'plain'|'pediment'|'none',shutter?:boolean,lit?:boolean,/** Blocks in a curved head. */ blocks?:number,/** Colour of the window ledge. */ ledge?:number,/** Colour of the joinery. */ wood?:number,balcony?:'iron'|'ornate'|'stone'|'timber'|'carved'|undefined}
type Band={y0:number,y1:number,openings:Opening[]}

// Ends of a facade: 'corner' runs projecting courses past the edge onto the
// return. 'return' starts them after that projection so nothing overlaps.
// 'joint' joins two facets of one house along a bending wall line: courses
// run a centimetre into the next facet's, burying both end faces.
type End='flush'|'corner'|'return'|'joint'
export type Ends={start:End,end:End,inset:number}

/**
 * Build one elevation: a backing slab, piers between openings and fills
 * above and below them, so no two front faces share a plane. Sillar walls
 * use coursed infill. Painted walls use plain stone under their wash.
 */
export function elevation(W:Writer,bands:Band[],tint:number,stone:boolean,ends:Ends,r:()=>number){
  const L=W.length,s0=ends.start==='return'?ends.inset:0,s1=L-(ends.end==='return'?ends.inset:0)
  for(const band of bands){
    const {y0,y1}=band,mid=(y0+y1)/2,h=y1-y0
    W.piece((s0+s1)/2,mid,-.79,s1-s0,h,.82,tint===lime?0xd8d2c6:soot)
    // The dark slab reads as a hole where its end shows at a corner or
    // above a lower neighbour. Close both ends in the wall colour, just
    // outside the slab so the two faces never share a plane.
    for(const u of [s0-.005,s1+.005])W.piece(u,mid,-.79,.008,h,.81,tint)
    let prev=s0
    const list=band.openings.filter(o=>o.u-o.w/2>=s0-1e-6 && o.u+o.w/2<=s1+1e-6).sort((p,q)=>p.u-q.u)
    for(const [i,o] of list.entries()){
      const left=o.u-o.w/2,right=o.u+o.w/2
      const edges=(i>0 || prev>s0?1:0)|2
      W.piece((prev+left)/2,mid,-.18,left-prev,h,.4,tint,stone?'pier':undefined,edges)
      if(o.top<y1)W.piece(o.u,(o.top+y1)/2,-.18,o.w,y1-o.top,.4,tint,stone?'head':undefined)
      if(o.bottom>y0)W.piece(o.u,(y0+o.bottom)/2,-.18,o.w,o.bottom-y0,.4,tint,stone?'sill':undefined)
      opening(W,o,tint,stone,r)
      prev=right
    }
    W.piece((prev+s1)/2,mid,-.18,s1-prev,h,.4,tint,stone?'pier':undefined,list.length?1:0)
  }
}

// Fill an opening: recessed joinery, glass, grilles, surrounds and balconies.
function opening(W:Writer,o:Opening,tint:number,stone:boolean,r:()=>number){
  const {u,w,bottom,top}=o,h=top-bottom,mid=(bottom+top)/2
  // ENV_46: only a lit, unshuttered shop window is worth a pause.
  if(o.kind==='shop' && !o.shutter && bottom<1.2)displays?.push({...W.world(u,0,0),w})
  const drawn=[oak,walnut,teal,slate][Math.floor(r()*4)]!,wood=o.wood??drawn
  // Arched and pointed heads: stepped blocks narrow the opening toward the crown.
  let spring=top
  if(o.head==='arch' || o.head==='point'){
    const rise=o.head==='arch'?Math.min(w/2,h*.3):Math.min(w*.75,h*.35)
    spring=top-rise
    const steps=o.blocks??(o.head==='arch'?5:6)
    for(let k=0;k<steps;k++){
      const y=spring+rise*(k+.5)/steps,t=(k+.5)/steps
      const half=o.head==='arch'?w/2*Math.sqrt(1-t*t):w/2*(1-Math.pow(t,1.35))
      const fill=w/2-half
      for(const sgn of [-1,1])W.piece(u+sgn*(w/2-fill/2),y,-.18,fill,rise/steps,.4,tint,stone?'sill':undefined)
    }
  }
  const lit=!!o.lit
  if(o.kind==='door'){
    const transom=spring-.62
    W.piece(u,(bottom+spring)/2,-.36,w,spring-bottom,0,0x30231f,undefined,0,lit?transom:0)
    for(const sgn of [-1,1])W.raised(u+sgn*w/4,(bottom+transom)/2,-.29,w/2-.05,transom-bottom-.08,wood,lit?transom:0)
    W.piece(u,transom,-.27,w,.1,0,wood)
    W.pane(u,(transom+spring)/2+.03,-.31,w-.16,spring-transom-.16,lit)
    if(o.grille==='gate')grille(W,u,(bottom+transom)/2,.02,w-.1,transom-bottom-.1,'gate')
  }else if(o.kind==='shop'){
    if(o.shutter){
      W.piece(u,(bottom+spring)/2,-.3,w,spring-bottom,0,shutter)
      for(let y=bottom+.15;y<spring;y+=.16)W.piece(u,y,-.295,w,.025,0,0x7a7d7c)
      W.piece(u,spring-.18,-.25,w+.06,.36,.1,0x6f7271)
    }else{
      W.piece(u,bottom+.35,-.31,w,.7,0,wood)
      W.pane(u,(bottom+.7+spring)/2,-.33,w-.12,spring-bottom-.78,lit)
      W.piece(u,(bottom+spring)/2+.35,-.3,.07,spring-bottom-.7,0,wood)
    }
    if(o.grille==='gate')grille(W,u,(bottom+spring)/2,.02,w-.08,spring-bottom-.06,'gate')
  }else if(o.kind==='blind'){
    W.piece(u,mid,-.34,w,h,0,tint)
  }else{
    // Windows and French doors: a glass light behind a timber frame.
    W.pane(u,mid,-.3,w-.1,h-.08,lit)
    W.piece(u,mid,-.274,.08,h,0,wood)
    if(o.kind==='french')W.piece(u,bottom+.5,-.27,w,.08,0,wood)
    else W.piece(u,bottom+h*.62,-.27,w,.07,0,wood)
    if(o.shutter)for(const sgn of [-1,1])W.raised(u+sgn*(w*.75+.04),mid,.06,w/2,h-.1,wood)
  }
  // Surrounds. Carved stone frames step out with an entablature over doors.
  const sur=o.surround??(stone?'moulded':'plain')
  const frame=stone?tint:trim
  if(sur==='moulded' || sur==='carved' || sur==='pediment'){
    // Frames sit on the wall face (v = .02) and clear the soffit, so no
    // face of the frame shares a plane with the reveal or lintel.
    const t=sur==='moulded'?.14:.24
    W.piece(u,top+t/2+.012,.09,w+2*t,t,.14,frame,stone?'surround':undefined)
    for(const sgn of [-1,1])W.piece(u+sgn*(w/2+t/2+.012),mid,.09,t,h,.14,frame,stone?'surround':undefined)
  }else if(sur==='plain'){
    W.piece(u,top+.072,.06,w+.2,.12,.08,frame)
  }
  if(sur==='carved' || sur==='pediment'){
    // Pilasters, entablature and a broken pediment or carved hood.
    for(const sgn of [-1,1])W.piece(u+sgn*(w/2+.42),(bottom+top)/2+.12,.14,.3,h+.24,.16,frame,stone?'surround':undefined)
    W.piece(u,top+.38,.17,w+1.24,.26,.3,frame)
    W.piece(u,top+.6,.2,w+1.42,.12,.36,frame)
    if(sur==='pediment'){
      for(let k=0;k<4;k++){
        const width=(w+1.1)*(1-k/4.6)
        for(const sgn of [-1,1])W.piece(u+sgn*(width/2-.12),top+.78+k*.17,.16,.24,.17,.28,frame)
      }
      W.piece(u,top+1.47,.16,.5,.24,.28,frame)
    }else{
      W.piece(u,top+.92,.135,.62,.5,.17,frame)
      W.piece(u,top+.92,.235,.36,.3,.06,0xcfc6b5)
    }
  }
  // Projecting sill on stone corbels under windows.
  if(o.kind==='window' && o.bottom>.4){
    // The ledge stands 3 cm proud of the fill below the opening.
    const ledge=o.ledge??(stone?tint:trim)
    W.piece(u,bottom-.04,.2,w+.36,.14,.36,ledge)
    if(o.grille==='cage')for(const sgn of [-1,1])W.piece(u+sgn*(w/2+.05),bottom-.26,.16,.16,.3,.24,ledge)
  }
  if(o.grille && o.kind!=='door' && o.kind!=='shop')grille(W,u,mid,o.grille==='cage'?.3:.04,w+(o.grille==='cage'?.22:0),h+(o.grille==='cage'?.08:-.06),o.grille)
  if(o.balcony)balcony(W,u,bottom,w,o.balcony,stone?tint:trim)
}

// Forged grilles. Cages project on corbels, lattices are tight squares,
// ornate grilles add a band of short bars and a central lozenge.
function grille(W:Writer,u:number,y:number,v:number,w:number,h:number,kind:NonNullable<Opening['grille']>){
  if(kind==='gate'){
    // Daytime shop gates stand folded open against both jambs (13, 16).
    const leaf=Math.min(.42,w*.2)
    for(const sgn of [-1,1]){
      const c=u+sgn*(w/2-leaf/2-.02)
      for(let k=0;k<=4;k++)W.piece(c-leaf/2+leaf*k/4,y,v+.06,.024,h,0,iron)
      for(const t of [.06,.5,.94])W.piece(c,y-h/2+h*t,v+.066,leaf,.03,0,iron)
      for(let k=0;k<3;k++)W.piece(c,y+h*.28+k*.09,v+.072,leaf*(.4+.25*k),.018,0,iron)
    }
    return
  }
  const bars=Math.max(3,Math.round(w/(kind==='lattice'?.16:.13)))
  for(let k=0;k<=bars;k++)W.piece(u-w/2+w*k/bars,y,v,.022,h,0,iron)
  const rails=kind==='lattice'?Math.max(3,Math.round(h/.16)):4
  for(let k=0;k<=rails;k++)W.piece(u,y-h/2+h*k/rails,v+.006,w,.026,0,iron)
  if(kind==='ornate'){
    for(const t of [.22,.78]){
      const yy=y-h/2+h*t
      for(let k=0;k<bars;k++)W.piece(u-w/2+w*(k+.5)/bars,yy,v+.01,.02,.11,0,iron)
    }
    for(let k=0;k<5;k++){
      const s=.06+k*.045
      W.piece(u,y+.36-k*.08,v+.012,s,.018,0,iron)
      W.piece(u,y-.36+k*.08,v+.012,s,.018,0,iron)
    }
  }
  if(kind==='cage'){
    for(const sgn of [-1,1]){
      W.side(u+sgn*w/2,y,v/2,v,h,sgn,iron)
    }
    W.piece(u,y+h/2,v/2-.01,w-.04,.03,v-.02,iron)
  }
}

function balcony(W:Writer,u:number,y:number,w:number,kind:NonNullable<Opening['balcony']>,stoneTint:number){
  const width=w+.7,depth=kind==='timber'?1.05:kind==='carved'?.55:.8
  const slab=kind==='timber'?oak:kind==='stone' || kind==='carved'?stoneTint:0xb0a698
  W.piece(u,y-.09,depth/2,width,.18,depth,slab)
  if(kind==='carved')for(let k=-1;k<=1;k++)W.piece(u+k*w*.35,y-.38,.2,.24,.4,.36,stoneTint)
  const rail=kind==='stone' || kind==='carved'?stoneTint:kind==='ornate'?trim:iron
  const h=kind==='stone' || kind==='carved'?.92:1
  W.piece(u,y+h,depth-.04,width,.08,kind==='stone' || kind==='carved'?.14:.05,rail)
  const count=Math.round(width/(kind==='stone' || kind==='carved'?.2:.12))
  for(let k=0;k<=count;k++){
    const x=u-width/2+width*k/count
    W.piece(x,y+h/2,depth-.05,kind==='stone' || kind==='carved'?.09:.024,h-.04,kind==='stone' || kind==='carved'?.09:0,rail)
  }
  if(kind==='ornate'){
    for(let k=0;k<count;k+=2)W.piece(u-width/2+width*(k+1)/count,y+h*.55,depth-.04,.1,.1,0,rail)
  }
  // Side rails sit just inside the front rail's ends, never in their plane.
  for(const sgn of [-1,1]){
    const end=u+sgn*(width/2-.035)
    W.side(end,y+h,depth/2,depth,.06,sgn,rail)
    for(let k=1;k<=3;k++)W.side(end,y+(h-.035)/2,depth*k/4,.03,h-.035,sgn,rail)
  }
  if(kind==='timber'){
    // Timber gallery: a boarded floor edge and a shallow roof on brackets.
    W.piece(u,y+2.55,.6,width+.2,.1,1.2,oak)
    W.piece(u,y+2.5,1.18,width+.2,.2,.06,walnut)
    for(const sgn of [-1,1])W.piece(u+sgn*(width/2),y+2.2,.95,.08,.6,.08,oak)
  }
}

// Extent of a horizontal course. Corner ends run past the edge by the
// projection and returns start after it. Flush ends stop 12 mm short so the
// course's end face never shares a plane with the parcel's end pier.
// A corner end wraps by the projection. A return starts where the front's
// matching run ends behind its wall face, so trim turns the corner unbroken.
function extent(L:number,ends:Ends,proj:number,back=0){
  const r=Math.max(0,back)+.002
  const a=ends.start==='corner'?-proj:ends.start==='return'?r:ends.start==='joint'?-.01:.012
  const b=ends.end==='corner'?L+proj:ends.end==='return'?L-r:ends.end==='joint'?L+.01:L-.012
  return [a,b] as const
}
export function band(W:Writer,ends:Ends,y:number,v:number,height:number,depth:number,tint:number){
  const [a,b]=extent(W.length,ends,v+depth/2,depth/2-v)
  W.piece((a+b)/2,y,v,b-a,height,depth,tint)
}
export function cornice(W:Writer,h:number,tint:number,kind:'flat'|'moulded'|'balustrade'|'eaves'|'crenel',ends:Ends){
  const ext=(proj:number,back=0)=>extent(W.length,ends,proj,back)
  const run=(y:number,v:number,height:number,depth:number,color:number)=>{
    const [a,b]=ext(v+depth/2,depth/2-v)
    W.piece((a+b)/2,y,v,b-a,height,depth,color)
  }
  if(kind==='flat'){run(h+.09,.02,.18,.5,tint);return}
  if(kind==='moulded'){
    run(h-.34,.08,.2,.36,tint)
    run(h-.11,.12,.2,.52,trim)
    run(h+.12,.06,.24,.4,tint)
    return
  }
  if(kind==='eaves'){
    run(h+.06,.3,.12,1.1,oak)
    run(h-.075,.84,.13,.06,walnut)
    return
  }
  if(kind==='crenel'){
    run(h-.2,.08,.22,.36,tint)
    const [a,b]=ext(.2)
    const merlons=Math.max(2,Math.round((b-a)/1.4))
    for(let k=0;k<merlons;k++)W.piece(a+(b-a)*(k+.5)/merlons,h+.3,.02,.62,.6,.4,tint)
    return
  }
  // Balustrade parapet with pedestals and urns.
  run(h-.2,.1,.24,.48,trim)
  const [a,b]=ext(.1)
  run(h+.06,.04,.12,.4,trim)
  run(h+.98,.06,.12,.42,trim)
  const count=Math.round((b-a)/.22)
  for(let k=1;k<count;k++)W.piece(a+(b-a)*k/count,h+.52,.04,.09,.8,.09,trim)
  for(let k=0;k<=Math.round((b-a)/3.6);k++){
    const x=a+.25+(b-a-.5)*k/Math.max(1,Math.round((b-a)/3.6))
    W.piece(x,h+.55,.06,.4,.86,.44,trim)
    W.piece(x,h+1.24,.06,.26,.36,.26,0xe2d9c8)
  }
}

// The base course stops at each doorway and shop front that reaches it,
// so no door opens onto a wall.
export function plinth(W:Writer,height:number,color:number,ends:Ends,openings:readonly Opening[]=[]){
  const [a,b]=extent(W.length,ends,.18)
  const cuts=openings.filter(o=>o.bottom<=.01).map(o=>[o.u-o.w/2-.03,o.u+o.w/2+.03] as const).sort((p,q)=>p[0]-q[0])
  for(const [l,r] of cuts)doorways?.push(W.world((l+r)/2,0,0))
  let from=a
  for(const [l,r] of [...cuts,[b,b] as const]){
    const to=Math.min(l,b)
    if(to-from>.02)W.piece((from+to)/2,height/2,.09,to-from,height,.18,color,'plinth')
    from=Math.max(from,r)
  }
}

// Fit openings evenly along a band, leaving end piers and a doorway.
function rhythm(L:number,bay:number,ends:Ends,margin=1.1){
  const s0=(ends.start==='return'?ends.inset:0)+margin,s1=L-(ends.end==='return'?ends.inset:0)-margin
  const count=Math.max(1,Math.round((s1-s0)/bay))
  const step=(s1-s0)/count
  return Array.from({length:count},(_,i)=>s0+step*(i+.5))
}

// Seven families. Each returns nothing and writes into the shared batches.
function build(W:Writer,p:Parcel,ends:Ends,onReturn:boolean){
  const r=rng(p.seed*31+(onReturn?7:0)+W.length*1000|0)
  const L=W.length,H=p.height,v=p.variant
  const stone=p.family==='sillar' || p.family==='terrace'
  const tint=p.family==='modern'?grey:p.wash
  const lamp=(u:number,y:number)=>{
    W.piece(u,y,.19,.05,.05,.38,iron)
    W.piece(u,y-.02,.4,.06,.22,.06,iron)
    W.piece(u,y-.27,.4,.2,.3,.2,iron)
    W.pane(u,y-.27,.51,.14,.22,false)
  }
  switch(p.family){
    case 'shop':{
      // 13/14/16/12: low lime-washed row, wide openings behind iron gates
      // or roller shutters, parapet with a single moulding.
      const bays=rhythm(L,3.1+(v%3)*.5,ends,.9)
      const openings:Opening[]=bays.map((u,i)=>{
        const k=(i+v)%4
        const w=Math.min(2.6+(v%2)*.4,(L-1.4)/bays.length-.7)
        if(onReturn && i%2)return {u,w:1.1,bottom:1.3,top:2.7,kind:'window',grille:'flush',surround:'plain'}
        if(k===1)return {u,w,bottom:0,top:3.05,kind:'shop',shutter:true,surround:'plain'}
        if(k===3 && v===4)return {u,w:Math.min(w,1.9),bottom:0,top:3.2,kind:'door',head:'arch',surround:'plain'}
        return {u,w,bottom:0,top:3.0,kind:'shop',grille:k===2?undefined:'gate',lit:k===0,surround:'plain'}
      })
      elevation(W,[{y0:0,y1:H,openings}],tint,false,ends,r)
      plinth(W,.42+(v%3)*.08,0x8f877c,ends,openings)
      cornice(W,H,tint,v%2?'moulded':'flat',ends)
      if(!onReturn)for(const u of [ends.start==='return'?ends.inset+.3:.3,L-.3])W.piece(u,H/2,.12,.08,H,.08,0x8f8a84)
      break
    }
    case 'sillar':{
      // 10/13/04/05: coursed sillar, carved door frames, tall grilled
      // windows on corbelled sills, dark base, deep cornice.
      const tall=H>7.4,storeys=tall && v%3!==2?2:1
      const groundTop=storeys===2?H*.52:H-1.1
      const bays=rhythm(L,3.4+(v%4)*.45,ends,1.3)
      const door=onReturn?-1:Math.floor(bays.length/2+(v%2?-.5:0))
      const ground:Opening[]=bays.map((u,i)=>i===door
        ?{u,w:1.9+(v%3)*.2,bottom:0,top:Math.min(groundTop-.5,3.3+(v%2)*.3),kind:'door',surround:v%3===1?'pediment':'carved',lit:v%4===0}
        :{u,w:1.3+(v%2)*.2,bottom:.95,top:Math.min(groundTop-.45,3.1),kind:'window',grille:v%3===0?'cage':'ornate',surround:'moulded',lit:(i+v)%5===0})
      const bands:Band[]=[{y0:0,y1:groundTop,openings:ground}]
      // A single storey carries plain coursed wall from its openings up to
      // the cornice instead of stopping short of it.
      if(storeys===1)bands.push({y0:groundTop,y1:H,openings:[]})
      if(storeys===2)bands.push({y0:groundTop,y1:H,openings:bays.filter((_,i)=>(i+v)%2===0||v>4).map(u=>({u,w:1.1,bottom:groundTop+.7,top:H-.95,kind:'window',grille:'flush',surround:'moulded'}))})
      elevation(W,bands,tint,true,ends,r)
      plinth(W,.6+(v%3)*.12,v%2?basalt:0x8b8378,ends,ground)
      if(storeys===2)band(W,ends,groundTop,.1,.16,.2,tint)
      cornice(W,H,tint,'moulded',ends)
      // A flagpole on the larger civic front (10) and lanterns by doors.
      if(!onReturn && v===7){
        W.piece(L*.62,H+2.9,.1,.07,5.8,.07,iron)
        for(const [k,c] of [[0,0xc6262e],[1,0xf6f2ee],[2,0xc6262e]] as const)W.piece(L*.62+.2+k*.33,H+4.9,.12,.33,1.1,0,c)
      }
      if(!onReturn && door>=0 && v%2===1){
        const u=bays[door]!
        for(const sgn of [-1,1])lamp(u+sgn*1.9,3.6)
      }
      break
    }
    case 'pointed':{
      // 15/12: rose wash over a tall basalt base, pointed windows with
      // drip moulds and tracery bars, crenellated parapet.
      const bays=rhythm(L,3.3,ends,1.4)
      const base=1.3
      const ground:Opening[]=bays.map((u,i)=>i===Math.floor(bays.length/2) && !onReturn
        ?{u,w:2.2,bottom:0,top:4.4,kind:'door',head:'point',surround:'moulded',lit:true}
        :{u,w:1.4,bottom:base+.5,top:5.6,kind:'window',head:'point',grille:'ornate',surround:'moulded'})
      const upper:Opening[]=bays.map(u=>({u,w:1.1,bottom:6.6,top:H-.9,kind:'window',head:'point',surround:'moulded'}))
      elevation(W,[{y0:0,y1:6.3,openings:ground},{y0:6.3,y1:H,openings:upper}],tint,false,ends,r)
      plinth(W,base,basalt,ends,ground)
      band(W,ends,6.3,.1,.2,.2,0xc78f78)
      cornice(W,H,tint,'crenel',ends)
      break
    }
    case 'balcony':{
      // 08/06/09/16: painted two-storey houses, pilasters between bays,
      // French doors above on iron, ornate, stone or timber balconies.
      const kinds:NonNullable<Opening['balcony']>[]=['iron','ornate','iron','stone','timber','carved','stone','iron']
      const kind=kinds[v%kinds.length]!
      const split=H*.5
      const bays=rhythm(L,3.2+(v%3)*.4,ends,1.2)
      const door=onReturn?-1:(v+1)%bays.length
      const ground:Opening[]=bays.map((u,i)=>i===door
        ?{u,w:1.98,bottom:0,top:split-.55,kind:'door',surround:'moulded',head:v%4===2?'arch':'flat',lit:v%3===0}
        :{u,w:1.5,bottom:v%2?.0:.8,top:split-.6,kind:v%2?'shop':'window',grille:v%2?'gate':'ornate',surround:'plain',lit:(i+v)%4===1})
      const upper:Opening[]=bays.map((u,i)=>({u,w:1.25,bottom:split+.35,top:H-.85,kind:'french',head:v===6 || v===2?'arch':'flat',
        surround:'moulded',shutter:v%4===1,balcony:onReturn && i%2 || kind==='timber' || kind==='ornate'?undefined:kind}))
      // A single long gallery for timber and ornate balconies (08).
      elevation(W,[{y0:0,y1:split,openings:ground},{y0:split,y1:H,openings:upper}],tint,false,ends,r)
      if((kind==='timber' || kind==='ornate') && !onReturn && bays.length>1){
        const a=bays[0]!-1,b=bays.at(-1)!+1
        balcony(W,(a+b)/2,split+.35,b-a-.7,kind,trim)
      }
      plinth(W,.55+(v%2)*.25,v===1?0x4b4b4b:0x9a9286,ends,ground)
      band(W,ends,split,.1,.18,.2,trim)
      // White pilasters on the ochre house.
      if(v===1)for(const u of [...bays.slice(0,-1).map((b,i)=>(b+bays[i+1]!)/2),(ends.start==='return'?ends.inset:0)+.3,L-.3])
        W.piece(u,split/2,.12,.36,split-.1,.24,trim)
      cornice(W,H,tint,kind==='timber'?'eaves':'moulded',ends)
      if(v===7 && !onReturn)for(const b of bays.slice(0,2))lamp(b+1.1,3)
      break
    }
    case 'tall':{
      // 16/13 distance: cream corner of three floors, arched upper
      // windows, stone balconies and a balustrade with urns.
      const f1=4.2,f2=7.6
      const bays=rhythm(L,3.0,ends,1.1)
      const ground:Opening[]=bays.map((u,i)=>({u,w:1.8,bottom:i%2?0:.6,top:3.4,kind:i%2?'shop':'window',grille:i%2?'gate':'ornate',surround:'plain',lit:i===2}))
      const first:Opening[]=bays.map(u=>({u,w:1.2,bottom:f1+.5,top:f2-.5,kind:'french',head:'arch',surround:'moulded',balcony:'stone'}))
      const second:Opening[]=bays.map(u=>({u,w:1.1,bottom:f2+.7,top:H-.9,kind:'window',head:'arch',surround:'moulded'}))
      elevation(W,[{y0:0,y1:f1,openings:ground},{y0:f1,y1:f2,openings:first},{y0:f2,y1:H,openings:second}],tint,false,ends,r)
      plinth(W,.7,0x9b9284,ends,ground)
      for(const y of [f1,f2])band(W,ends,y,.12,.22,.24,trim)
      cornice(W,H,tint,'balustrade',ends)
      break
    }
    case 'modern':{
      // 09/07: stone-clad office, tall bays filled with square iron
      // lattices, a recessed glass top floor and a stepped entrance.
      const top=H-2.8
      const bays=rhythm(L,3.0,ends,1.6)
      const entry=onReturn?-1:v===0?1:0
      const main:Opening[]=bays.map((u,i)=>i===entry
        ?{u,w:2.2,bottom:0,top:4.2,kind:'shop',lit:true,surround:'none'}
        :{u,w:2.0,bottom:.9,top:top-.7,kind:'window',grille:'lattice',surround:'none',lit:(i+v)%3===0})
      elevation(W,[{y0:0,y1:top,openings:main}],tint,false,ends,r)
      // Large square panels: thin dark joints on the cladding.
      const s0=ends.start==='return'?ends.inset:0,s1=L-(ends.end==='return'?ends.inset:0)
      for(let y=1.2;y<top-.3;y+=1.2)W.piece((s0+s1)/2,y,.025,s1-s0,.02,.01,0xb8b0a4)
      // Glass top floor set back behind a slim slab edge, dark mullions.
      W.piece((s0+s1)/2,top+.12,.05,s1-s0,.24,.5,0xbdb6aa)
      W.piece((s0+s1)/2,top+1.4,-.9,s1-s0,2.3,.4,0x2c3236)
      for(let x=s0+.6;x<s1-.4;x+=1.6)W.pane(x+.8,top+1.4,-.68,1.5,2.1,(Math.round(x)+v)%4===0)
      for(let x=s0+.6;x<=s1-.4;x+=1.6)W.piece(x,top+1.4,-.66,.08,2.3,.06,0x1f2326)
      // The roof slab wraps the corner like the other families' cornices.
      const [r0,r1]=extent(L,ends,.6,1)
      W.piece((r0+r1)/2,H-.05,-.2,r1-r0,.12,1.6,0xbdb6aa)
      if(entry>=0){
        const u=bays[entry]!
        for(let k=0;k<2;k++)W.piece(u,.08+k*.16,-.05-k*.25,2.2,.16,.5,0x8e877d)
      }
      plinth(W,.25,0x8c857a,ends,main)
      break
    }
    case 'terrace':{
      // 05: a long, low sillar wall with few openings and a rooftop
      // terrace behind a rail under a timber pergola.
      const bays=rhythm(L,5.6,ends,2)
      const ground:Opening[]=bays.map((u,i)=>i%3===1 && !onReturn
        ?{u,w:1.94,bottom:0,top:3.1,kind:'door',surround:'carved'}
        :{u,w:1.2,bottom:1.1,top:3.0,kind:'window',grille:i%2?'ornate':'cage',surround:'moulded'})
      elevation(W,[{y0:0,y1:H,openings:ground}],tint,true,ends,r)
      plinth(W,.7,0x9d9488,ends,ground)
      cornice(W,H,tint,'flat',ends)
      const s0=(ends.start==='return'?ends.inset:0)+.4,s1=L-(ends.end==='return'?ends.inset:0)-.4
      for(let x=s0;x<=s1+.01;x+=(s1-s0)/Math.max(1,Math.round((s1-s0)/3))){
        W.piece(x,H+.55,-.4,.06,1.1,.06,iron)
        W.piece(x,H+1.5,-2.2,.12,3,.12,oak)
      }
      for(const y of [.5,1.08])W.piece((s0+s1)/2,H+y,-.4,s1-s0,.04,.05,iron)
      // The return's pergola sits 3 cm higher where the two roofs cross.
      const lift=onReturn?.03:0
      W.piece((s0+s1)/2,H+3.05+lift,-2.2,s1-s0+.6,.14,4,oak)
      W.piece((s0+s1)/2,H+3.18+lift,-2.2,s1-s0+.8,.08,4.3,0x5d5a55)
      for(let x=s0+1.5;x<s1;x+=4.5)W.piece(x,H+.4,-.9,1.1,.8,.7,leaf)
      break
    }
  }
}

/** Builder for ENV_38: grouped geometry per block and solid footprints. */
export function frontages({layout,stone}:BuilderInput):BuilderOutput & {parcels:Parcel[],doorways:ReturnType<Writer['world']>[],displays:Display[]}{
  const doors:ReturnType<Writer['world']>[]=doorways=[]
  const shops:Display[]=displays=[]
  const group=new Group()
  group.name='San Francisco frontages'
  const list=parcels(layout)
  const solids:Solid[]=[]
  const source=stone.clone()
  source.vertexColors=true
  const wallMaterial=coursedStone(source),glass=windowGlass()
  for(const leg of ['passage-moral','moral-ugarte','ugarte-zela'] as Leg[]){
    const masonry=streetBatch(true),panes=streetBatch(false,true)
    for(const p of list.filter(q=>q.leg===leg)){
      // Front walls run a→b with the street outward. A return joins the
      // front where its corner point equals one of the front's ends.
      const ends:Ends={start:'flush',end:'flush',inset:1.2}
      for(const r of p.returns){
        const c=r.corner==='a'?r.a:r.b
        ends[Math.hypot(c.x-p.front.a.x,c.z-p.front.a.z)<.01?'start':'end']='corner'
      }
      // Follow the bending wall line in facets. The facet holding the
      // parcel's midpoint carries its doors; the others continue the house.
      // Seat the whole parcel on its downhill cobbles. The 95 mm curb
      // covers the foundation joint, including at the uphill door jambs.
      const base=Math.min(layout.section(p.front.a.z).street,layout.section(p.front.b.z).street)+.01
      const parts=facets(p.front,p.side,layout)
      const main=parts.findIndex(f=>f.mid)
      for(const [i,w] of parts.entries()){
        const e:Ends={start:i?'joint':ends.start,end:i<parts.length-1?'joint':ends.end,inset:1.2}
        // The facet meeting a corner keeps its place against the return.
        const shift=(ends.end==='corner'?parts.length-1-i:i)%2
        build(writer(masonry,panes,w,base,shift),p,e,i!==main)
        // At a corner the mass stops behind the return's slab, out of sight.
        body(masonry,w,base+p.height-.03,8,e.start==='corner'?1.3:0,e.end==='corner'?1.3:0)
        solids.push(solid(w,base+p.height))
      }
      for(const r of p.returns){
        // Start the return behind the front slab so the two elevations
        // never share a face, and its mass behind the front's mass.
        const atA=r.corner==='a'
        const rEnds:Ends={start:atA?'return':'flush',end:atA?'flush':'return',inset:1.2}
        build(writer(masonry,panes,r,base-.003),p,rEnds,true)
        body(masonry,r,base+p.height-.06,6,atA?9.2:0,atA?0:9.2)
        solids.push(solid(r,base+p.height))
      }
    }
    const block=masonry.mesh(wallMaterial)
    block.name=leg
    block.castShadow=block.receiveShadow=true
    const lights=panes.mesh(glass)
    lights.name=leg+' glass'
    group.add(block,lights)
  }
  doorways=displays=undefined
  return {group,solids,cameraBlockers:solids,parcels:list,doorways:doors,displays:shops}
}

// Split a straight parcel wall into facets along the layout's wall curve
// until every facet stays within 1.5 cm of it, keeping facets 4 m or longer.
function facets(front:Wall,side:Side,layout:BuilderInput['layout']):(Wall & {mid:boolean})[]{
  const edge=(z:number)=>({x:layout.section(z).edges[side==='left'?0:3],z})
  const outward={x:side==='left'?1:-1,z:0}
  const most=Math.max(1,Math.floor(front.length/4))
  for(let k=1;k<=most;k++){
    const pts=Array.from({length:k+1},(_,i)=>i===0?front.a:i===k?front.b:edge(front.a.z+(front.b.z-front.a.z)*i/k))
    let worst=0
    for(let i=0;i<k;i++){
      const a=pts[i]!,b=pts[i+1]!
      for(let t=.1;t<1;t+=.1){
        const z=a.z+(b.z-a.z)*t,x=a.x+(b.x-a.x)*t
        worst=Math.max(worst,Math.abs(x-edge(z).x))
      }
    }
    if(worst<=.015 || k===most)return pts.slice(1).map((b,i)=>({...wall(pts[i]!,b,outward),mid:i===Math.floor(k/2)}))
  }
  return [{...front,mid:true}]
}

// Plain mass behind a facade so party walls and roofs read as solid.
function body(m:StreetBatch,w:Wall,top:number,depth:number,skipStart=0,skipEnd=0){
  const along={x:w.n.z,z:-w.n.x}
  const a=skipStart,b=w.length-skipEnd
  if(b-a<.05)return
  const u=(a+b)/2,v=-1.2-depth/2
  m.box(w.a.x+along.x*u+w.n.x*v,top/2,w.a.z+along.z*u+w.n.z*v,w.n.x,w.n.z,b-a,top,depth,0xcfc7b9)
}

// Collision footprint one metre deep behind the wall face.
function solid(w:Wall,top:number):Solid{
  const along={x:w.n.z,z:-w.n.x}
  const c={x:(w.a.x+w.b.x)/2-w.n.x*.5,z:(w.a.z+w.b.z)/2-w.n.z*.5}
  return {...c,width:1,depth:w.length,yaw:Math.atan2(along.x,along.z),top}
}
