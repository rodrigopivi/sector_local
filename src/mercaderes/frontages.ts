import {blockOne,type OpeningPlan} from '../generative/architecture/block'
import type {shopSigns} from '../santaCatalina/shops'
import type {StreetBatch} from '../streetFacade'
import {market,runs} from './route'
import {FRONTS,RIM,dressWindow,tradeOf,windowSeed,type Trade} from './displays'

// The references identify the bank and its clock as one address (217).
// World X is a visual estimate, independent of the address number.
export const studies={bankX:218,bankWidth:22,cornerCut:1.72}
type Style='house'|'peach'|'bank'|'iron'|'gallery'|'display'|'shutters'
type Parcel=[end:number,height:number,seed:number,wash:number,style?:Style]
const cream=0xf5e9d1,ochre=0xe3ab53,rose=0xe6a184,blue=0xacc5c4,stone=0xe3d9c8
const white=0xfff7e6,wood=0x563e30,iron=0x292929,brass=0xbd995c
const {bankX,bankWidth}=studies
// East limits follow the bends in each wall. Each row ends at the next
// crossing. A zero end takes the remaining length of that block.
const properties:{north:Parcel[],south:Parcel[]}[]=[
  {
    north:[[bankX-bankWidth/2,9.8,4,0xc5c3be,'display'],[bankX+bankWidth/2,12.4,0,stone,'bank'],
      [238.6,7.6,12,cream],[260.1,8,18,0xc19970,'shutters'],[277,9.7,23,blue],
      [290,5.7,3,cream,'display'],[0,9.4,6,0xe5c29b]],
    south:[[202,7.9,6,0xe1b570],[225,8.8,21,cream,'gallery'],[238.6,7.4,22,stone],
      [260.1,10.4,7,0xe8cbab],[271,5.8,8,cream,'display'],[285,9.2,10,ochre],[0,8.45,12,cream,'iron']]
  },{
    north:[[331,11.8,22,cream],[345,8.6,11,0xd3987a],[365,6,7,stone,'display'],[376,8.8,13,blue],
      [386,6.3,18,0xd9bd99,'shutters'],[404,9.7,16,cream],[0,8.1,5,0xe4b472,'gallery']],
    south:[[326,8.5,15,cream],[343,6.6,12,blue,'shutters'],[354,9.8,7,0xe1c295],
      [375,12.4,20,stone],[392,5.8,4,0xd9a05f,'display'],[406,7.9,23,cream],[0,9.6,10,rose]]
  },{
    // Sparse photography east of Peral. These are movable infill studies.
    north:[[449,8,18,stone],[466,6.8,12,0xe1ccac,'shutters'],[481.1,8.4,10,cream],
      [501,10.3,5,0xb3c3c3,'gallery'],[512,5.7,8,cream,'display'],[532,7.8,14,rose],[0,9,16,stone]],
    south:[[453,6.4,6,0xe6b578,'display'],[466,8.9,11,cream],[481.1,5.78,20,stone],
      [500,9.2,10,0xd4bb9e],[516,6.3,2,blue,'shutters'],[528,8.2,17,cream],[0,10,7,ochre]]
  }
]

const remaining=runs.filter(r=>r.block!==1).flatMap(({block,side,a,b,nx,nz})=>{
  let start=Math.max(a.x,side==='north'?86.6:89.7)
  const endX=market.crossings[block-1]!.x0
  return properties[block-2]![side].flatMap(([limit,h,seed,color,style='house'])=>{
    const end=limit||endX
    if(end<=start||end>b.x+.001)return []
    const x=(start+end)/2,z=a.z-(x-a.x)*nx/nz,width=(end-start)/Math.abs(nz)
    const lot={block,side,start,end,x,z,nx,nz,width,h,seed,color,style}
    start=end
    return [lot]
  })
})
export const parcels=[...blockOne.parcels,...remaining]
/**
 * ENV_62. A display front whose first shop can be entered. The room fills the
 * lot behind the first window and the door, up to `right`, under `ceiling`.
 * Behind it, interiors/shop.ts draws the leaves, the walls and the glass.
 */
export type WalkIn={readonly parcel:typeof parcels[number],readonly right:number,readonly ceiling:number}
type Face=Pick<typeof parcels[number],'x'|'z'|'nx'|'nz'|'width'>
// u follows the elevation, v is positive towards the street.
function frame(m:StreetBatch,g:StreetBatch,{x,z,nx,nz}:Face){
  function box(u:number,y:number,v:number,w:number,h:number,d:number,c:number,cut?:Parameters<StreetBatch['box']>[9]){
    m.box(x+u*nz+v*nx,y,z-u*nx+v*nz,nx,nz,w,h,d,c,cut)
  }
  function pane(u:number,y:number,v:number,w:number,h:number,lit:boolean){
    g.windowPane(x+u*nz+v*nx,y,z-u*nx+v*nz,nx,nz,w,h,lit)
  }
  // Sloping strips in the wall plane. Switch axes for steep strokes.
  function line(u:number,y:number,U:number,Y:number,v:number,r:number,c:number){
    const du=U-u,dy=Y-y,L=Math.hypot(du,dy)
    const a=(u+U)/2,b=(y+Y)/2
    if(Math.abs(du)<.001)return box(a,b,v,r,L,r,c)
    m.box(x+a*nz+v*nx,b,z-a*nx+v*nz,nz,-nx,r,Math.min(L,r*L/Math.abs(du)),Math.abs(du),c,undefined,0,0,dy/du)
  }
  function arc(u:number,y:number,v:number,rx:number,ry:number,r:number,c:number,n=20,span=Math.PI){
    for(let i=0;i<n;i++){
      const a=span*i/n,b=span*(i+1)/n
      line(u+rx*Math.cos(a),y+ry*Math.sin(a),u+rx*Math.cos(b),y+ry*Math.sin(b),v,r,c)
    }
  }
  return {box,pane,line,arc}
}

function bank(m:StreetBatch,g:StreetBatch,f:Face){
  const {box,pane,arc,line}=frame(m,g,f)
  const w=f.width,h=12.4,ivory=0xe8e2d2,dark=0x35312f
  // Three local steps fit entirely behind the flush street threshold.
  box(0,6,-2.35,w,12.8,.5,stone,'ashlar')
  for(let i=0;i<3;i++)box(0,.075+i*.15,-.24-i*.36,13.8,.15,.36,0x504b49,'plinth')
  box(0,.225,-1.63,13.8,.45,.98,0x484544)
  for(const s of [-1,1]){
    box(s*(w+13.8)/4,h/2,-1.08,(w-13.8)/2,h,2.16,ivory,'ashlar')
    box(s*(w+13.8)/4,.36,.054,(w-13.8)/2,.72,.1,dark,'plinth')
    box(s*6.74,5.25,-.53,.32,9.6,1.22,cream,'surround')
    box(s*6.43,5.24,-.87,.28,9.58,.53,0xb7a894)
  }
  box(0,11.22,-.91,13.8,2.36,1.82,ivory,'head')
  box(0,10.05,-.4,13.25,.23,1.04,white)
  for(const y of [11.85,12.36])box(0,y,.09,w,.19,.34,cream)
  for(let i=-5;i<=5;i++){
    for(let j=0;j<7;j++){
      if(Math.abs(i)<=1 && j<4)continue
      const u=i*1.12,y=1.14+j*1.24
      pane(u,y,-1.68,1.05,1.17,false)
      for(const k of [-1,0,1])box(u+k*.235,y,-1.58,.027,1.16,.045,iron)
    }
  }
  for(let i=-5.5;i<=5.5;i++){
    const base=Math.abs(i)<1?5.28:.45
    box(i*1.12,(9.3+base)/2,-1.43,.15,9.3-base,.24,ivory)
  }
  for(let i=0;i<=7;i++){
    if(i>=4)box(0,.52+i*1.24,-1.27,12.49,.14,.16,cream)
    else for(const s of [-1,1])box(s*4.18,.52+i*1.24,-1.27,4.13,.14,.16,cream)
  }
  // Paired recessed doors and fanlight, framed by carved jambs.
  box(0,2.25,-1.78,3.4,3.6,.12,dark)
  for(const s of [-1,1]){
    box(s*.69,1.98,-1.66,1.33,3.06,.09,wood)
    pane(s*.69,2.18,-1.59,1.12,2.18,true)
    box(s*.16,1.55,-1.5,.06,.64,.07,brass)
    box(s*1.84,2.78,-1.12,.88,4.66,.73,ivory,'surround')
    for(let i=-2;i<=2;i++)box(s*1.84+i*.141,2.43,-.73,.075,3.43,.09,cream)
    for(const y of [.66,3.88,4.19,5.1])box(s*1.84,y,-.68,1.12,.17,.54,white)
  }
  box(0,4.6,-.91,4.74,1.01,.54,ivory,'head')
  box(0,5.18,-.81,5.42,.19,.94,white)
  for(let i=-8;i<=8;i++){
    const u=i*.285,H=Math.sqrt(2.47**2-u*u)*.91
    box(u,5.27+H/2,-.99,.285,H,.59,ivory)
    box(u,4.81,-.58,.125,.18,.12,0xc8b89e)
  }
  for(const r of [2.12,2.47,2.64])arc(0,5.29,-.59,r,r*.91,.123,cream,26)
  for(const s of [-1,1]){
    arc(s*1.19,5.87,-.52,.41,.39,.09,white,18,Math.PI*2)
    for(let i=0;i<4;i++)box(s*(.87+i*.24),6.52-i*.15,-.61,.14,.16,.23,0xcdbb99)
  }
  for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
    box(i*.47,5.66+j*.45,-.62,.38,.36,.21,white)
    box(i*.47,5.66+j*.45,-.492,.19,.17,.05,0xac9b83)
  }
  box(0,7.62,-.58,.47,.68,.45,cream)
  // Relief clock on the west wing. Fixed study of the dawn photograph.
  const cx=-(w+13.8)/4,cy=6.22
  box(cx,cy,.031,3.06,3.17,.06,0xd4cab6)
  box(cx,cy+1.89,.14,3.49,.18,.39,ivory)
  for(const r of [1.08,1.23])arc(cx,cy,.125,r,r,.077,white,40,Math.PI*2)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const tick=(off:number,r:number)=>[cx+r*Math.sin(a)+off*Math.cos(a),cy+r*Math.cos(a)-off*Math.sin(a)] as const
    const numeral=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i]!
    for(let k=0;k<numeral.length;k++){
      const glyph=numeral[k],u=(k-(numeral.length-1)/2)*.095
      if(glyph==='I')line(...tick(u,.74),...tick(u,.97),.112,.028,dark)
      else for(const s of [-1,1]){
        const base=glyph==='V'?u:u-.042*s
        line(...tick(base,.74),...tick(u+.042*s,.97),.108+.006*s,.024,dark)
      }
    }
    box(cx+1.35*Math.sin(a),cy+1.35*Math.cos(a),.115,.17,.17,.12,cream)
  }
  line(cx,cy,cx-.72,cy+.26,.185,.061,iron)
  line(cx,cy,cx+.14,cy-.49,.198,.082,iron)
}

// A continuous recessed shop row or a low row of painted folding shutters.
// Keep the first entrance clear regardless of the width of the last bay.
function shops(m:StreetBatch,g:StreetBatch,f:typeof parcels[number],signs:ReturnType<typeof shopSigns>,stockSeed=f.seed,plan?:OpeningPlan,walkIn?:WalkIn){
  const {box,pane}=frame(m,g,f)
  const {width:w,h,seed,color}=f,closed=f.style==='shutters'
  const n=plan?.bays??Math.max(2,Math.round(w/4.1)),pitch=w/n
  if(walkIn){
    const {right:r,ceiling:c}=walkIn
    box((r+w/2)/2,h/2,-.97,w/2-r,h,.25,color,'ashlar')
    box((r-w/2)/2,(c+h)/2,-.97,w/2+r,h-c,.25,color,'ashlar')
  }else box(0,h/2,-.97,w,h,.25,color,'ashlar')
  box(0,(h+3.52)/2,-.22,w,h-3.52,.48,color,'head')
  box(0,h-.23,.145,w,.19,.34,cream)
  box(0,h-.49,.07,w,.095,.22,0xbeaf96)
  box(0,3.54,.13,w,.12,.34,white)
  const entry=plan?.entry??Math.floor(n/2)
  const tint=closed?(seed===2?0x36504b:wood):0x40494c
  for(let i=0;i<n;i++){
    const u=(i+.5)*pitch-w/2,d=i===entry?(plan?.shop.door??2.2):pitch-(plan?.shop.pier??.72)
    for(const s of [-1,1]){
      const b=(pitch-d)/2,t=u+s*(d+b)/2
      box(t,1.76,-.39,b,3.52,.81,color,'pier')
      box(t,.29,.055,b,.58,.09,0x827667,'plinth')
      box(u+s*(d/2+.05),1.88,.05,.1,3.2,.12,cream)
    }
    // People walk in over a flush floor. The sill, the backing and the drawn leaves go.
    const through=walkIn && i<=entry
    if(!through || i!==entry)box(u,.06,-.32,d,.12,.72,0x938579,'sill')
    pane(u,3.09,-.43,d,.73,!closed)
    box(u,2.72,-.27,d,.12,.36,tint)
    if(through && i===entry){}
    else if(i===entry||closed){
      const pieces=i===0?2:6
      for(let j=0;j<pieces;j++){
        const a=u+d*((j+.5)/pieces-.5)
        box(a,1.39,-.41,d/pieces-.015,2.54,.12,tint)
        for(const y of [.72,2])m.raised(f.x+f.nz*a-f.nx*.316,y,f.z-f.nx*a-f.nz*.316,f.nx,f.nz,d/pieces-.12,.97,tint,0)
      }
      for(const sign of [-1,1])box(u+sign*.12,1.13,-.23,.046,.4,.055,brass)
    }else{
      // ENV_58: each window is dressed for the trade on the sign of its
      // half of the front, behind that trade's own stall riser and bars.
      const lit=(seed+i)%3!==0
      if(!through)pane(u,1.55,-.46,d,2.31,lit)
      dress(m,f,u,d,tradeOf(seed,i,n,entry),windowSeed(stockSeed,f.x,i),(i+seed)%2?-1:1,lit,through)
      box(u,2.61,-.22,d-.25,.043,.07,0xffdda2)
    }
    if(closed)for(let j=-3;j<=3;j++)box(u+j*d/8,3.1,-.29,.032,.67,.046,iron)
    else{
      if(i===0||i===n-1){
        const w=Math.min(3,d+.22)
        const color=signs.add(f.x+f.nz*u+f.nx*.24,3.88,f.z-f.nx*u+f.nz*.24,f.nx,f.nz,w,(seed+i)%6)
        box(u,3.88,.13,w+.09,.43,.19,color)
      }
      for(let j=-3;j<=3;j++)box(u+j*.23,4.65,.052,.11,.31,.08,white)
    }
  }
}

// One shop window: stall riser, glazing bars and the goods from displays.ts,
// all in the block's masonry batch. Lit windows glow on joinery and panels.
function dress(m:StreetBatch,f:typeof parcels[number],u:number,d:number,trade:Trade,seed:number,mirror:number,lit:boolean,through=false){
  const {riser,tint,stone,panels,bars,rails}=FRONTS[trade]
  // A lit window warms its joinery and panels at every height: the spill
  // reaches full strength for anything above lightY (streetFacade.ts).
  const light=lit?.2:0
  const at=(a:number,v:number)=>[f.x+a*f.nz+v*f.nx,f.z-a*f.nx+v*f.nz] as const
  const box=(a:number,y:number,v:number,w:number,h:number,depth:number,c:number,cut?:'plinth'|'surround',slope=0,yaw=0)=>{
    const [x,z]=at(a,v),cos=Math.cos(yaw),sin=Math.sin(yaw)
    m.box(x,y,z,f.nx*cos-f.nz*sin,f.nx*sin+f.nz*cos,w,h,depth,c,cut,0,light,slope)
  }
  box(u,riser/2,-.22,d,riser,.51,stone??tint,stone?'plinth':undefined)
  if(panels){
    const count=Math.max(1,Math.round(d/1.25))
    for(let k=0;k<count;k++){
      const [x,z]=at(u+(k+.5-count/2)*d/count,.035+RIM)
      m.raised(x,riser/2,z,f.nx,f.nz,d/count-.12,riser-.16,panels,light)
    }
  }
  // Close the gap under the lit backing above a low riser.
  if(riser<.395 && !through)box(u,(riser+.4)/2,-.44,d,.4-riser,0,stone??tint)
  // Joinery seen only from the street: no backs, and no caps on the bars.
  box(u,riser+.015,-.06,d,.03,.05,tint,'surround')
  for(const b of bars)box(u+b*d,(riser+2.66)/2,-.055,.04,2.66-riser,.035,tint,'surround')
  for(const y of rails)box(u,y,-.055,d,.035,.035,tint,'surround')
  for(const p of dressWindow(trade,{width:d,floor:riser,seed,mirror,lit})){
    if(p.kind==='box')box(u+p.u,p.y,p.v,p.w,p.h,p.d,p.c,undefined,p.slope,p.yaw)
    else if(p.kind==='panel'){
      const [x,z]=at(u+p.u,p.v)
      m.raised(x,p.y,z,f.nx,f.nz,p.w,p.h,p.c,light)
    }else{
      const [x,z]=at(u+p.u,p.v)
      m.petal(x,p.y,z,f.nx,f.nz,p.angle,p.length,p.width,p.depth,p.c)
    }
  }
}

// The Piérola study has three planes. Its chamfer takes space out of
// the property. The deck and rails run past each cut to the mitre.
export function cornerFaces(f:Face){
  const cut=studies.cornerCut,j=market.crossings[1]!
  const x=j.x0,z=market.section(x).south
  const a={x:x+cut*f.nz,z:z-cut*f.nx},b={x,z:z+cut}
  const width=Math.hypot(b.x-a.x,b.z-a.z)
  return [
    {...f,x:f.x+cut*f.nz/2,z:f.z-cut*f.nx/2,width:f.width-cut},
    {x:(a.x+b.x)/2,z:(a.z+b.z)/2,nx:(b.z-a.z)/width,nz:(a.x-b.x)/width,width},
    {x,z:(b.z+j.z1)/2,nx:1,nz:0,width:j.z1-b.z}
  ]
}

function balconyCorner(m:StreetBatch,g:StreetBatch,f:Face){
  for(const [i,face] of cornerFaces(f).entries()){
    const {box,pane,arc}=frame(m,g,face)
    const w=face.width,n=Math.max(1,Math.round(w/3.85)),pitch=w/n
    box(0,4.17,-.86,w,8.4,.62,cream,'ashlar')
    // Extend the courses by tan(22.5°) times their projection.
    const course=(y:number,v:number,h:number,d:number,color:number)=>{
      const extra=.4142*v
      box(i===0?-extra/2:i===2?extra/2:0,y+(i===1?.009:0),v,w+(i===1?2:1)*extra,h,d,color)
    }
    course(4.18,.56,.22,1.23,wood)
    course(4.05,.48,.07,1.02,0x30231f)
    course(8.46,.61,.16,1.53,0x30231f)
    course(8.435,1.15,.095,.44,wood)
    course(8.34,1.31,.14,.09,wood)
    course(5.26,1.08,.075,.08,iron)
    course(4.39,1.08,.055,.052,iron)
    for(let k=0;k<n;k++){
      const u=(k+.5)*pitch-w/2
      for(const level of [0,1]){
        const y=level?4.29:0,h=level?4.09:4.04,d=level?1.46:Math.min(pitch-.46,2.6)
        const lintel=level?2.92:3.13
        for(const s of [-1,1]){
          const size=(pitch-d)/2
          box(u+s*(d+size)/2,y+lintel/2,-.21,size,lintel,.45,cream,'pier')
          box(u+s*(d/2+.069),y+lintel/2,.062,.135,lintel,.12,white,'surround')
        }
        box(u,y+(h+lintel)/2,-.21,pitch,h-lintel,.45,cream,'head')
        box(u,y+.055,-.18,d,.11,.43,stone,'sill')
        pane(u,y+lintel/2,-.41,d,lintel-.11,!level && (i===1||k%2===0))
        for(const t of [-.47,0,.47])box(u+t*d,y+lintel/2,-.35,.085,lintel,.09,wood)
        box(u,y+2.44,-.33,d,.097,.12,wood)
        if(level){
          arc(u,y+lintel,.097,d*.53,.55,.115,white,14)
          // The recessed semicircular fanlight sits below a stone archivolt.
          for(let l=-6;l<=6;l++){
            const rise=.51*Math.sqrt(1-(l/6.5)**2)
            box(u+l*d/13,y+lintel+rise/2,.028,d/13,rise,.02,0x432c22)
          }
        }
      }
      box(u,7.97,.65,.095,.13,1.32,wood)
    }
    const extension=i===1?.89:.445
    const offset=i===0?-.2225:i===2?.2225:0
    const count=Math.round((w+extension)/.74),step=(w+extension)/count
    for(let k=0;k<count;k++){
      const u=offset+(k+.5-count/2)*step
      box(u,4.82,1.08,.04,.84,.04,iron)
      for(const s of [-1,1])arc(u+s*step*.236,4.81,1.082,step*.226,.32,.029,iron,10,Math.PI*2)
    }
    for(let k=0;k<=n;k++){
      if(i!==2 && k===n)continue
      box(offset+(k/n-.5)*(w+extension-.09),6.29,1.09,.114,4.02,.115,wood)
    }
  }
}

function stucco(m:StreetBatch,g:StreetBatch,f:Face){
  const {box,arc}=frame(m,g,f)
  for(let i=-1;i<=1;i++){
    const u=i*f.width/3
    for(const r of [1.24,1.5])arc(u,12.98,.18,r,.6*r,.15,white)
    const y=9.55
    box(u,y-.1,.44,1.76,.19,.91,cream)
    for(const sign of [-1,1])box(u+sign*.58,y-.34,.27,.15,.33,.48,white)
    for(let k=-6;k<=6;k++){
      const a=k*Math.PI/15,q=u+Math.sin(a)*1.12,v=Math.cos(a)*.98
      box(q,y+.41,v,.072,.76,.082,white)
      box(q,y+.54,v,.112,.22,.115,cream)
      for(const h of [y,y+.85])box(q,h+.008*Math.cos(a),v,.25,.14,.23,white)
    }
  }
  for(const r of [.68,.92])arc(0,13.84,.2,r,.83,.15,white)
  box(0,13.61,-.12,1.84,1.14,.47,rose)
  box(0,14.68,.12,.26,.51,.32,white)
  for(const s of [-1,1]){
    box(s*f.width/6,8.68,.21,.35,8.82,.39,white,'surround')
    for(const y of [4.49,8.82,12.94])box(s*f.width/6,y,.26,.57,.22,.51,cream)
  }
}

export function customFront(m:StreetBatch,g:StreetBatch,f:typeof parcels[number],signs:ReturnType<typeof shopSigns>,stockSeed=f.seed,plan?:OpeningPlan,walkIn?:WalkIn){
  switch(f.style){
    case 'bank':bank(m,g,f);return true
    case 'iron':balconyCorner(m,g,f);return true
    case 'display':case 'shutters':shops(m,g,f,signs,stockSeed,plan,walkIn);return true
    case 'peach':stucco(m,g,f);return false
    default:return false
  }
}
