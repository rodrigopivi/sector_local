// Mercaderes shop windows (ENV_58). Each shop dresses its windows for the
// trade on its sign (santaCatalina/shops.ts), so neighbours read as separate
// businesses: a stationer, an alpaca knitwear shop, a pastry café, an
// antiquarian bookseller, an Andean weaving shop and a coffee roaster.
// Interpretations of the photographs are provisional (references/mercaderes).
//
// Everything is generated as parts in one window's local frame and written
// into the block's existing masonry batch, so a window adds no draw calls:
//   u runs along the front from the bay centre, positive with the facade's u;
//   y is height above the street; v is depth, negative into the shop.
// Bodies use the batch's joinery tints (clean timber finish), fronts use
// raised panels (always the clean finish, any colour). Other colours take the
// stone albedo, so they are kept to small or secondary pieces.

export type Part=
  |{kind:'box',u:number,y:number,v:number,w:number,h:number,d:number,c:number,slope?:number,yaw?:number}
  // A raised panel faces the street; its centre plane is at v and its rim
  // recedes RIM behind it.
  |{kind:'panel',u:number,y:number,v:number,w:number,h:number,c:number}
  // A folded lozenge from (u, y) along angle, apex `depth` towards the street.
  |{kind:'petal',u:number,y:number,v:number,angle:number,length:number,width:number,depth:number,c:number}

export const TRADES=['stationery','knitwear','pastry','antiquarian','weaving','coffee'] as const
export type Trade=typeof TRADES[number]

/** The usable recess of a window, behind the glazing bars and in front of the lit backing. */
export const RECESS={back:-.42,front:-.09,top:2.56}
export const RIM=.034
/** Smallest raised panel the batch's 4.6 cm bevel can form. */
export const PANEL_MIN=.1

// Shared batch tints: these four and the gallery brown take the timber finish.
const teal=0x36504b,brown=0x563e30,rust=0x67402c,slate=0x40494c,dark=0x30231f
const iron=0x292929,lamp=0xffdda2,brass=0xbd995c

/** Each trade's shopfront: stall riser, glazing bars and joinery colour. */
export const FRONTS:Record<Trade,{riser:number,tint:number,stone?:number,panels?:number,
  bars:number[],rails:number[]}>={
  // Fractions of the window width for vertical bars, heights for horizontal ones.
  stationery:{riser:.42,tint:teal,bars:[-1/6,1/6],rails:[]},
  knitwear:{riser:.22,tint:slate,stone:0xd8d0c2,bars:[],rails:[]},
  pastry:{riser:.6,tint:brown,panels:0xe9dcc3,bars:[-1/4,0,1/4],rails:[2.06]},
  antiquarian:{riser:.52,tint:dark,panels:slate,bars:[-1/6,1/6],rails:[1.32,1.98]},
  weaving:{riser:.32,tint:rust,stone:0xb9a58a,bars:[],rails:[2.2]},
  coffee:{riser:.5,tint:rust,panels:0xc9b07f,bars:[0],rails:[2.14]},
}

const alpaca=[0xe9dcc3,0xc8b394,0x8a6e55,0x4a4643,0xa0522d,0x2f6b6b,0x7c2f3f,0x5b6f8f]
const andean=[0xb22d2b,0xd2502a,0xe2a531,0x2f7d4f,0x1f4f7a,0xb0306a,0x5a2a6e,0xf1e6d0,0x1d1b1a]
const leather=[0x5a2a1f,0x2e3f35,0x6b4a2b,0x3a2b45,0x7a6a4a,0x24303f,0x8b2e23,0x4d3b24]
const covers=[0xd94f3d,0x2b6cb0,0xf2c14e,0x3c9d6b,0x1d2b3a,0xf4efe6,0x8e3b8a,0xe07b39]
const cakes=[[0xf3e3c8,0xf7f1e6],[0x6b3a24,0x3e2116],[0xe8a3b5,0xf7f1e6],[0xc9452f,0xf3d9d2],[0xf2d27a,0xf7f1e6]]

/** Deterministic generator (mulberry32). */
export function random(seed:number){
  let a=(seed*2654435761)>>>0
  const next=()=>{
    a=(a+0x6d2b79f5)>>>0
    let t=a
    t=Math.imul(t^(t>>>15),t|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
  return {
    next,
    range:(lo:number,hi:number)=>lo+(hi-lo)*next(),
    pick:<T>(list:readonly T[])=>list[Math.floor(next()*list.length)]!,
  }
}
type Random=ReturnType<typeof random>

/** Seed for one window. Parcels share seeds, so mix in where the front stands. */
export function windowSeed(seed:number,x:number,bay:number){
  return seed*7+bay+Math.round(x)*13
}

/** Signs on a front of n bays sit on the first and the last; their trades split the windows at the door. */
export function tradeOf(seed:number,bay:number,bays:number,entry:number):Trade{
  return TRADES[(seed+(bay<entry?0:bays-1))%6]!
}

/** The extent of a part in the window frame, for bounds checks. */
export function bounds(p:Part){
  if(p.kind==='petal'){
    const ex=Math.cos(p.angle)*p.length,ey=Math.sin(p.angle)*p.length
    const sx=Math.abs(Math.sin(p.angle))*p.width,sy=Math.abs(Math.cos(p.angle))*p.width
    return {u0:Math.min(p.u,p.u+ex)-sx,u1:Math.max(p.u,p.u+ex)+sx,y0:Math.min(p.y,p.y+ey)-sy,y1:Math.max(p.y,p.y+ey)+sy,v0:p.v,v1:p.v+p.depth}
  }
  if(p.kind==='panel')return {u0:p.u-p.w/2,u1:p.u+p.w/2,y0:p.y-p.h/2,y1:p.y+p.h/2,v0:p.v-RIM,v1:p.v}
  const turn=p.yaw?Math.abs(Math.cos(p.yaw))+Math.abs(Math.sin(p.yaw)):1
  const half=Math.max(p.w,p.d)*turn/2,hu=p.yaw?half:p.w/2,hv=p.yaw?half:p.d/2
  const lift=Math.abs(p.slope??0)*hv
  return {u0:p.u-hu,u1:p.u+hu,y0:p.y-p.h/2-lift,y1:p.y+p.h/2+lift,v0:p.v-hv,v1:p.v+hv}
}

// Writers in window coordinates. Heights are given from the bottom of each piece.
function writer(out:Part[],mirror:number){
  const box=(u:number,y0:number,v:number,w:number,h:number,d:number,c:number,o:{slope?:number,yaw?:number}={})=>{
    out.push({kind:'box',u:u*mirror,y:y0+h/2,v,w,h,d,c,...o})
  }
  const panel=(u:number,y0:number,v:number,w:number,h:number,c:number)=>{
    out.push({kind:'panel',u:u*mirror,y:y0+h/2,v,w:Math.max(w,PANEL_MIN),h:Math.max(h,PANEL_MIN),c})
  }
  const petal=(u:number,y:number,v:number,angle:number,length:number,width:number,depth:number,c:number)=>{
    out.push({kind:'petal',u:u*mirror,y,v,angle:mirror>0?angle:Math.PI-angle,length,width,depth,c})
  }
  // A single street-facing quad (two triangles) for anything only seen from
  // the front: packed spines, stripes, labels, cards and fringes.
  const face=(u:number,y0:number,v:number,w:number,h:number,c:number)=>box(u,y0,v,w,h,0,c)
  // An octagonal-looking solid of revolution from two crossed squares;
  // under 6 cm a single square turned 45° reads the same from the street.
  const round=(u:number,y0:number,v:number,r:number,h:number,c:number)=>{
    if(r<.06)return box(u,y0,v,r*1.6,h,r*1.6,c,{yaw:Math.PI/4})
    box(u,y0,v,r*1.6,h,r*1.6,c)
    box(u,y0,v,r*1.6,h,r*1.6,c,{yaw:Math.PI/4})
  }
  // Turned ware: one square per course, alternately turned by 45°, so the
  // profile stays faceted at half the cost of crossed squares.
  const vessel=(u:number,y0:number,v:number,profile:readonly (readonly [number,number])[],c:number)=>{
    let y=y0
    for(const [k,[r,h]] of profile.entries()){
      box(u,y,v,r*1.7,h,r*1.7,c,k%2?{yaw:Math.PI/4}:{})
      y+=h
    }
    return y
  }
  return {box,face,panel,petal,round,vessel}
}
type Writer=ReturnType<typeof writer>

export interface Window{
  /** Clear width between the window's piers. */
  width:number
  /** Height of the display floor, the stall riser's top. */
  floor:number
  seed:number
  /** -1 mirrors the arrangement; neighbouring windows of one shop alternate. */
  mirror:number
  /** Whether the backing is lit at night. */
  lit:boolean
}

/** All parts dressing one window. Deterministic in its arguments. */
export function dressWindow(trade:Trade,win:Window):Part[]{
  const out:Part[]=[]
  const w=writer(out,win.mirror),rng=random(win.seed*977+TRADES.indexOf(trade)*131+7)
  const span=win.width/2-.1
  DRESS[trade](w,rng,{span,floor:win.floor,lit:win.lit})
  return out
}

type Room={span:number,floor:number,lit:boolean}
const {top}=RECESS

// Face-out books on white stepped risers, spines on a wall shelf, piles of
// notebooks and a globe. Bright, dense and low.
function stationery({box,face,panel,round,vessel}:Writer,r:Random,{span,floor}:Room){
  const white=0xf1ece2
  const centre=r.range(-.15,.1)*span
  const widths=[1,.66,.34].map(k=>Math.min(1.1,span*.9)*k)
  let y=floor
  for(const [i,wide] of widths.entries()){
    box(centre,y,-.27-i*.025,wide,.22,.24-i*.05,white)
    y+=.22
    // Face-out titles stand along the back of each step.
    const count=Math.max(1,Math.round(wide/.27))
    for(let k=0;k<count;k++){
      const bw=r.range(.15,.21),bh=r.range(.21,.29)
      const u=centre+(k+.5-count/2)*wide/count
      const v=-.33-i*.025
      panel(u,y,v,bw,bh,r.pick(covers))
      face(u,y+bh*r.range(.62,.78),v+.002,bw*.72,.024,r.pick([0xf4efe6,0x1d2b3a,brass]))
    }
  }
  // A shelf of spines high on the back with iron brackets.
  for(const sy of [floor+1.38,floor+1.84]){
    const wide=span*1.5
    box(0,sy,-.355,wide,.025,.13,white)
    for(const s of [-1,1])face(s*wide*.42,sy-.09,-.29,.025,.09,iron)
    let u=-wide/2+.03
    while(u<wide/2-.05){
      const t=r.range(.022,.05),h=r.range(.17,.27)
      if(r.next()<.12){
        const fw=r.range(.16,.2)
        if(u+fw>wide/2-.03)break
        panel(u+fw/2,sy+.025,-.33,fw,Math.min(h+.04,.3,top-sy-.03),r.pick(covers))
        u+=fw+.015
      }else{
        face(u+t/2,sy+.025,-.3,t,h,r.pick(covers))
        u+=t+.003
      }
    }
  }
  // Notebook piles at one end.
  for(const [k,u] of [-span+.22,-span+.5].entries()){
    let y=floor
    const n=4+Math.floor(r.next()*3)
    for(let j=0;j<n;j++){
      const t=r.range(.022,.034)
      box(u+r.range(-.012,.012),y,-.2+k*.02,r.range(.19,.23),t,.15,r.pick(covers))
      y+=t
    }
  }
  // A globe on a brass stand at the other end, and a cup of pencils.
  const g=span-.25
  round(g,floor,-.25,.09,.025,iron)
  box(g,floor+.025,-.25,.024,.2,.024,brass)
  vessel(g,floor+.17,-.25,[[.07,.05],[.12,.07],[.13,.06],[.1,.06],[.05,.04]],0x3f78a8)
  box(g+.14,floor+.29,-.25,.014,.3,.014,brass)
  // A postcard spinner between the pyramid and the globe.
  const spin=(centre+widths[0]!/2+g-.15)/2
  if(spin-.14>centre+widths[0]!/2-.05){
    round(spin,floor,-.26,.1,.02,iron)
    box(spin,floor+.02,-.26,.018,1.5,.018,iron)
    for(let t=0;t<5;t++)for(const s of [-1,0,1]){
      const c=r.pick([...covers,0x8fb7cf,0xe9c46a,0xf4efe6])
      face(spin+s*.1,floor+.42+t*.21,-.2,.085,.125,c)
      face(spin+s*.1,floor+.545+t*.21,-.199,.09,.008,iron)
    }
  }
  const cup=g-.3
  round(cup,floor,-.17,.04,.1,slate)
  for(let k=0;k<5;k++)face(cup+(k-2)*.012,floor+.06,-.14,.01,r.range(.12,.17),r.pick(covers))
}

// Dress forms in alpaca knitwear and a striped poncho, garments hung side-on
// from a rail, folded jumpers on a bench and scarves. Tall, soft silhouettes.
function knitwear({box,face,panel,petal,round,vessel}:Writer,r:Random,{span,floor}:Room){
  const form=(u:number,lift:number,c:number,poncho:boolean)=>{
    box(u,floor,-.26,.2,.025,.2,iron,{yaw:Math.PI/4})
    box(u,floor+.025,-.26,.025,.55+lift,.025,iron)
    const base=floor+.57+lift
    if(poncho){
      // Widening folds from the neck to the hem, with woven bands.
      const rows=[[.62,.1],[.56,.1],[.48,.1],[.4,.1],[.3,.08]] as const
      let y=base
      for(const [wide,h] of rows){box(u,y,-.26,wide,h,.15,c);y+=h}
      for(const [k,by] of [base+.06,base+.2,base+.33].entries()){
        const wide=rows[Math.min(4,Math.round((by-base)/.1))]![0]
        face(u,by,-.183,wide*.98,.035,andean[(k*3+Math.floor(r.next()*3))%andean.length]!)
      }
      for(let k=-4;k<=4;k++)face(u+k*.065,base-.07,-.185,.014,.075,c)
      round(u,y,-.26,.045,.07,dark)
      return
    }
    // A jumper: hips, waist, chest and shoulders, ribbed hem and sleeves.
    let y=base
    for(const [wide,h,d] of [[.29,.2,.155],[.32,.23,.17],[.36,.06,.16]] as const){
      box(u,y,-.26,wide,h,d,c);y+=h
    }
    panel(u,base+.005,-.17,.31,.48,c)
    box(u,base,-.25,.31,.04,.17,c===alpaca[3]?alpaca[1]!:alpaca[3]!)
    for(const s of [-1,1])box(u+s*.215,base+.04,-.26,.07,.45,.09,c)
    round(u,y,-.26,.045,.07,dark)
    round(u,y+.07,-.26,.03,.035,dark)
  }
  const first=-span*r.range(.45,.6),second=span*r.range(-.05,.12)
  form(first,0,r.pick(alpaca),false)
  form(second,.16,r.pick(andean.slice(0,7)),true)
  // A rail of garments hung side-on, filling the opposite end.
  const rail=span*.62,wide=Math.min(.95,span*.7)
  box(rail,2.2,-.3,wide,.022,.022,iron)
  for(const s of [-1,1])face(rail+s*wide*.45,2.21,-.3,.012,top-2.21,iron)
  const hung=Math.floor(wide/.09)
  for(let k=0;k<hung;k++){
    const u=rail+(k+.5-hung/2)*wide/hung,h=r.range(.55,.82)
    face(u,2.17,-.17,.012,.03,iron)
    box(u,2.17-h,-.28,.05,h,.24,r.pick(alpaca))
  }
  // Folded jumpers on a low bench in front of the rail.
  const bench=rail-.05
  box(bench,floor,-.2,.56,.3,.2,brown)
  let y=floor+.3
  for(let k=0;k<3;k++){
    const c=r.pick(alpaca)
    box(bench+r.range(-.012,.012),y,-.2,.36,.055,.17,c)
    y+=.055
  }
  // Chullos on wall pegs above the forms: knitted cones with ear flaps
  // and a tassel, after the hats sold along the street.
  const hats=Math.max(2,Math.min(3,Math.floor(span*1.1/.3)))
  for(let k=0;k<hats;k++){
    const u=first-.1+k*.3,c=r.pick([...andean.slice(0,7),...alpaca.slice(3)])
    const y=1.72
    vessel(u,y,-.31,[[.085,.1],[.05,.1]],c)
    face(u,y+.02,-.2135,.15,.03,andean[(k*3+2)%andean.length]!)
    for(const s of [-1,1])face(u+s*.06,y-.09,-.24,.045,.09,c)
    for(const s of [-1,1])face(u+s*.06,y-.16,-.24,.008,.07,c)
    box(u,y+.22,-.31,.045,.045,.045,andean[(k+4)%andean.length]!)
  }
  // Scarves from a hook at the shop-side end.
  for(let k=0;k<3;k++){
    const u=-span+.08+k*.07
    face(u,1.35+k*.05,-.375,.06,.85-k*.05,andean[(k*2+Math.floor(r.next()*4))%andean.length]!)
    petal(u-.03,1.36+k*.05,-.385,-Math.PI/2,.1,.03,.01,andean[(k+5)%andean.length]!)
  }
}

// A cake counter with tiered stands, trays of alfajores and pastries, sweet
// jars and two pendant lamps. Bright and symmetrical, lit from above.
function pastry({box,face,panel,round,vessel}:Writer,r:Random,{span,floor,lit}:Room){
  const counter=Math.min(span*1.7,2.6),ct=floor+.48
  box(0,floor,-.33,counter,.48,.17,0xf2eee6)
  for(let k=-1;k<=1;k++)panel(k*counter/3,floor+.08,-.24,counter/3-.1,.32,0xe6d5c3)
  box(0,ct,-.33,counter+.04,.025,.18,0xf7f3ec)
  const stand=(u:number,y:number,scale:number)=>{
    round(u,y,-.27,.025*scale,.12*scale,0xf4f1ea)
    box(u,y+.12*scale,-.27,.21*scale,.016,.21*scale,0xf4f1ea,{yaw:Math.PI/4})
    const [sponge,icing]=r.pick(cakes)
    const top=y+.12*scale+.016
    box(u,top,-.27,.17*scale,.11*scale,.17*scale,sponge!)
    box(u,top+.11*scale,-.27,.18*scale,.025,.18*scale,icing!,{yaw:Math.PI/4})
    for(let k=0;k<4;k++)face(u+(k-1.5)*.045*scale,top+.11*scale+.025,-.2,.022,.022,0xb3202a)
    return top+.11*scale+.05
  }
  const stands=Math.max(2,Math.min(3,Math.round(counter/.8)))
  for(let k=0;k<stands;k++){
    const u=(k+.5-stands/2)*counter/stands
    const two=k===Math.floor(stands/2)
    const y=stand(u,ct+.025,1)
    if(two)stand(u,y,.7)
  }
  // A shelf of panetón boxes and bread behind the counter.
  const sh=floor+1.32,shelf=Math.min(counter,2.2)
  box(0,sh,-.385,shelf,.03,.07,brown)
  for(const s of [-1,1])face(s*shelf*.42,sh-.1,-.35,.025,.1,iron)
  const boxes=Math.floor(shelf/.24)
  for(let k=0;k<boxes;k++){
    const u=(k+.5-boxes/2)*shelf/boxes
    if(k%3===1){
      for(let j=0;j<3;j++)box(u+(j-1)*.06,sh+.03,-.385,.05,.05,.05,0xc98a43,{yaw:Math.PI/4})
      continue
    }
    const c=r.pick([0xd8a531,0xc3352b,0x2b5f9e,0xd8a531])
    panel(u,sh+.03,-.36,.17,.22,c)
    face(u,sh+.18,-.358,.12,.03,0xf7f1e6)
  }
  // Trays of pastries along the front.
  const trays=Math.max(2,Math.min(4,Math.floor(span*2/.5)))
  for(let k=0;k<trays;k++){
    const u=(k+.5-trays/2)*span*2/trays
    box(u,floor,-.15,.38,.02,.12,0xc9ccd0)
    const kind=(k+Math.floor(r.next()*3))%3
    for(let j=-1;j<=1;j++){
      if(kind===0){
        box(u+j*.11,floor+.02,-.15,.06,.026,.06,0xe8d3a8,{yaw:Math.PI/4})
        box(u+j*.11,floor+.046,-.15,.06,.022,.06,0xefe2c6,{yaw:Math.PI/4})
      }else if(kind===1)box(u+j*.11,floor+.02,-.15,.09,.035,.06,0xd9a45b)
      else{box(u+j*.11,floor+.02,-.15,.06,.06,.06,0xf4f1ea,{yaw:Math.PI/4});box(u+j*.11,floor+.08,-.15,.05,.015,.05,0xe8a3b5,{yaw:Math.PI/4})}
    }
  }
  // Sweet jars at the counter ends.
  for(const s of [-1,1]){
    const u=s*(counter/2-.1)
    box(u,ct+.025,-.33,.1,.16,.1,0xd7e3df,{yaw:Math.PI/8})
    face(u,ct+.04,-.258,.1,.09,r.pick([0xc9452f,0xe2a531,0x8e3b8a,0x3c9d6b]))
    box(u,ct+.185,-.33,.105,.02,.105,brass,{yaw:Math.PI/8})
  }
  // Pendant lamps over the counter.
  for(const s of [-1,1]){
    const u=s*counter*.25
    face(u,2.27,-.3,.01,top-2.27,iron)
    vessel(u,2.12,-.3,[[.09,.06],[.045,.06]],iron)
    round(u,2.09,-.3,.045,.03,lit?lamp:0xf4f1ea)
  }
}

// A dark bookcase of leather spines filling the back, a lectern with an open
// folio, piles of old volumes and a reading lamp. Deep, dense and dim.
function antiquarian({box,face,round}:Writer,r:Random,{span,floor,lit}:Room){
  const wide=Math.min(span*1.45,2.4),centre=-span+wide/2+.04
  const high=Math.min(2.3,top-.08)-floor
  box(centre,floor,-.414,wide,high,.01,brown)
  for(const s of [-1,1])box(centre+s*(wide/2-.0175),floor,-.355,.035,high,.13,dark)
  const shelves=Math.max(3,Math.floor(high/.42))
  for(let k=0;k<=shelves;k++){
    const y=floor+k*(high-.03)/shelves
    box(centre,y,-.355,wide-.07,.03,.13,dark)
    if(k===shelves)break
    face(centre,y+.03,-.405,wide-.07,(high-.03)/shelves-.03,0x2a1d17)
    const room=(high-.03)/shelves-.06
    let u=centre-wide/2+.04
    while(u<centre+wide/2-.06){
      if(r.next()<.08){
        // A short pile lying flat.
        const pw=r.range(.16,.21)
        if(u+pw>centre+wide/2-.04)break
        for(let j=0;j<3;j++)face(u+pw/2,y+.03+j*.045,-.3,pw-j*.015,.045,r.pick(leather))
        u+=pw+.01
        continue
      }
      const t=r.range(.025,.065),h=Math.min(room,r.range(.17,.3))
      const c=r.pick(leather)
      face(u+t/2,y+.03,-.3,t,h,c)
      if(r.next()<.4)face(u+t/2,y+.03+h*.78,-.299,t*.8,.014,brass)
      u+=t+.002
    }
  }
  // Lectern with an open folio in the free end.
  const free=centre+wide/2+(span-(centre+wide/2))/2
  const lectern=Math.min(free,span-.22)
  box(lectern,floor,-.24,.05,.72,.05,dark)
  round(lectern,floor,-.24,.11,.03,dark)
  box(lectern,floor+.72,-.24,.38,.025,.26,brown,{slope:-.45})
  for(const s of [-1,1])box(lectern+s*.085,floor+.75,-.24,.16,.014,.22,0xefe6d2,{slope:-.45})
  box(lectern,floor+.752,-.24,.012,.016,.22,leather[0]!,{slope:-.45})
  // Piles of volumes in front of the case, one carrying a brass lamp.
  for(const [k,u] of [centre-wide*.25,centre+wide*.18].entries()){
    let y=floor
    const n=3+Math.floor(r.next()*3)
    for(let j=0;j<n;j++){
      const h=r.range(.045,.07)
      box(u+r.range(-.015,.015),y,-.18,r.range(.22,.3),h,r.range(.15,.18),r.pick(leather))
      y+=h
    }
    if(k===0){
      round(u,y,-.18,.06,.015,brass)
      box(u,y+.015,-.18,.014,.28,.014,brass)
      round(u,y+.27,-.18,.07,.07,0x2f5a3a)
      round(u,y+.25,-.18,.03,.02,lit?lamp:0xefe6d2)
    }
  }
}

// Hanging mantas striped in Andean colours with lozenge bands, ceramics and a
// Pucará bull on stone pedestals, and folded blankets. Flat, vivid and open.
function weaving({box,face,panel,petal,vessel}:Writer,r:Random,{span,floor}:Room){
  const mantas=span>1.15?2:1
  for(let m=0;m<mantas;m++){
    const mw=Math.min(.82,span*(mantas>1?.62:.9)),mh=r.range(1.05,1.3)
    const u=mantas>1?(m?1:-1)*(span-mw/2-.06)*(m?1:.95):0
    const topY=2.38,bottom=topY-mh
    box(u,topY,-.39,mw+.12,.035,.035,rust)
    for(const s of [-1,1])face(u+s*(mw/2+.03),topY+.035,-.39,.008,top-topY-.035,iron)
    const base=r.pick(andean)
    panel(u,bottom,-.37,mw,mh,base)
    // Bands from the top down, with one wide band of lozenges.
    let y=topY-.04
    const motif=Math.floor(r.next()*3)+2
    let k=0
    while(y>bottom+.06){
      const h=k===motif?.16:r.range(.025,.09)
      if(y-h<bottom+.05)break
      const c=andean[(k*5+m*3+Math.floor(r.next()*2))%andean.length]!
      face(u,y-h,-.368,mw-.06,h,c===base?andean[(andean.indexOf(c)+4)%andean.length]!:c)
      if(k===motif){
        const n=Math.max(3,Math.floor((mw-.1)/.13))
        for(let j=0;j<n;j++){
          const at=u+(j+.5-n/2)*(mw-.1)/n-.055
          petal(at,y-h/2,-.366,0,.11,.055,.012,andean[(j+m+2)%andean.length]!)
        }
      }
      y-=h+r.range(.004,.03);k++
    }
    for(let j=0;j<Math.floor(mw/.07);j++)face(u-mw/2+.035+j*.07,bottom-.075,-.37,.016,.08,base)
  }
  // Pedestals of three heights carrying a jar, a bowl and a bull.
  const heights=[.55,.34,.72]
  const places=[-span*.42,span*.05,span*.5]
  for(const [k,u] of places.entries()){
    const h=heights[(k+Math.floor(r.next()*3))%3]!
    box(u,floor,-.24,.3,h,.22,0xe6dccb)
    panel(u,floor+.04,-.125,.26,h-.08,0xe6dccb)
    const y=floor+h
    if(k===0){
      vessel(u,y,-.24,[[.05,.05],[.1,.08],[.115,.07],[.08,.06],[.04,.07],[.06,.02]],0xb5653a)
      face(u,y+.15,-.24+.115*.8+.002,.16,.03,0x2b2523)
      face(u,y+.215,-.24+.08*.8+.002,.11,.012,0xe7dcc4)
    }else if(k===1){
      vessel(u,y,-.24,[[.05,.03],[.1,.04],[.125,.035]],0xe7dcc4)
      face(u,y+.045,-.24+.1*.8+.002,.15,.018,0x8b2e23)
    }else{
      // Torito de Pucará: body, chest, head, horns and legs.
      const c=0xc68a4a
      for(const s of [-1,1])face(u+s*.07,y,-.2+(s>0?.001:0),.025,.065,c)
      box(u,y+.065,-.24,.2,.1,.09,c)
      box(u+.08,y+.1,-.24,.07,.1,.1,c)
      box(u+.13,y+.13,-.24,.07,.075,.07,c)
      for(const t of [-1,1])face(u+.13+t*.025,y+.205,-.2,.015,.055,0xf1e6d0)
      face(u-.11,y+.1,-.2,.015,.08,c)
      for(const [j,c2] of [0x2f7d4f,0xb22d2b,0x1d1b1a].entries())face(u-.04+j*.04,y+.12,-.194,.025,.025,c2)
    }
  }
  // Folded blankets stacked at the door side.
  let y=floor
  const u=-span*.05
  if(span>1.2)for(let k=0;k<4;k++){
    box(u,y,-.3,.4,.07,.2,andean[(k*2+Math.floor(r.next()*5))%andean.length]!)
    face(u,y+.03,-.199,.4,.012,0xf1e6d0)
    y+=.07
  }
}

// Coffee sacks with open tops, shelves of coffee bags, a potted plant and a
// chalkboard easel. Earthy and textured, lower at the front.
function coffee({box,face,panel,petal,vessel}:Writer,r:Random,{span,floor}:Room){
  const burlap=0xb59a6c
  const shelf=Math.min(span*1.2,1.9),su=span-shelf/2-.06
  for(const y of [floor+.85,floor+1.4]){
    box(su,y,-.35,shelf,.03,.14,rust)
    for(const s of [-1,1])face(su+s*shelf*.4,y-.1,-.282,.025,.1,iron)
    const bags=Math.floor(shelf/.17)
    for(let k=0;k<bags;k++){
      const u=su+(k+.5-bags/2)*shelf/bags
      const c=r.pick([0xb08a5a,0x2a2624,0x3f5f3a,0xb08a5a])
      const h=r.range(.15,.19)
      box(u,y+.03,-.35,.125,h,.07,c)
      face(u,y+.03+h,-.316,.08,.025,c)
      face(u,y+.03+h*.45,-.314,.075,.055,0xefe6d2)
    }
  }
  // Two open sacks of beans on the floor.
  for(const [k,u] of [-span*.62,-span*.2].entries()){
    const h=.42-k*.08
    box(u,floor,-.25,.34,h,.24,burlap)
    panel(u,floor+.05,-.124,.26,h-.1,0xc9b07f)
    face(u,floor+h*.45,-.122,.16,.03,0x2a2624)
    face(u,floor+h*.45+.05,-.122,.1,.02,0x2a2624)
    box(u,floor+h,-.25,.36,.05,.26,0xc9b07f)
    box(u,floor+h+.02,-.25,.28,.035,.18,0x3b2416)
  }
  // A crate of green beans under the shelves.
  const crate=su+shelf*.3
  if(crate-.2>-span*.2+.2){
    box(crate,floor,-.27,.38,.26,.24,brown)
    for(const y of [.06,.18])face(crate,floor+y,-.149,.38,.035,rust)
    box(crate,floor+.26,-.27,.32,.025,.18,0x8a8f5a)
  }
  // A potted plant between the sacks and the shelves.
  const p=span*.25
  const rim=vessel(p,floor,-.22,[[.07,.03],[.085,.13],[.1,.025]],0xb5653a)
  const leaves=7+Math.floor(r.next()*3)
  for(let k=0;k<leaves;k++){
    const angle=Math.PI*(.15+.7*k/(leaves-1))+r.range(-.08,.08)
    petal(p,rim-.01,-.22+(k%2)*.03,angle,r.range(.26,.42),r.range(.045,.065),.03,[0x3f6b35,0x557d3a,0x2f5a2c][k%3]!)
  }
  // A chalkboard easel at the front corner.
  const e=-span+.25
  for(const s of [-1,1])box(e+s*.17,floor,-.16,.025,.82,.025,brown)
  panel(e,floor+.2,-.135,.4,.56,0x2a2d2a)
  for(const y of [.03,.59])box(e,floor+.2+y-.0125,-.14,.44,.025,.03,brown)
  for(let k=0;k<5;k++){
    const wide=r.range(.12,.3)
    face(e+r.range(-.05,.05),floor+.66-k*.085,-.134,wide,.012,0xe8e6df)
  }
  face(e+.1,floor+.29,-.134,.06,.06,0xe8e6df)
}

const DRESS:Record<Trade,(w:Writer,r:Random,room:Room)=>void>={stationery,knitwear,pastry,antiquarian,weaving,coffee}
