// GEO_12 • House types for the generator, each after street photographs in
// references/. They use the parts of the San Francisco frontages (ENV_34).
//
//   pilaster  santa-catalina/ugarte.jpg      ochre, paired white pilasters, caged windows, dark base
//   sillar    santa-catalina/facades.jpg     bare stone between white pilasters, balustrade on the roof
//   weathered santa-catalina/street.jpg      old grey stone, tall barred openings, a plain parapet
//   iron      santa-catalina/moral.jpg       orange below, white above, an iron gallery under dark eaves
//   hostel    santa-catalina/reyna-zela.jpg  stone below, white and terracotta above, small balconies
//   timber    mercaderes/timber.jpg          white stone with arches under a long timber balcony
//   stucco    mercaderes/stucco.jpg          salmon, white shutters and balustrades, a raised middle
//
// Sizes are read off the pictures by eye. Shop names are the game's own.
import type {shopSigns} from '../santaCatalina/shops'
import type {Form,StreetBatch} from '../streetFacade'
import kit from './balcony.json'
import doorKit from './doorway.json'
import {cube} from '../houseParts'
import {kitFront} from '../houseKit/fronts'
import {plinth,writer,type Ends,type Opening} from '../sanFrancisco/frontages'

/** What is left of a thin part across the street: the faces that look out, without the smallest mouldings (DCC_26). */
const faces=(part:Form,least:number):Form=>{
  const p=part.position,index:number[]=[]
  for(let t=0;t<part.index.length;t+=3){
    const [a,b,c]=[part.index[t]!,part.index[t+1]!,part.index[t+2]!]
    const area=((p[3*b]!-p[3*a]!)*(p[3*c+1]!-p[3*a+1]!)-(p[3*c]!-p[3*a]!)*(p[3*b+1]!-p[3*a+1]!))/2
    if(part.normal[3*a+2]!>.95&&area>least)index.push(a,b,c)
  }
  return {position:part.position,normal:part.normal,index}
}
/** DCC_14. The timber balcony of the photograph, modelled in Blender. */
const balcony=kit as unknown as Readonly<Record<'foot'|'cap'|'shaft'|'baluster'|'rib'|'rail'|'skirt'|'eaves'|'ceiling'|'scallop'|'tile',Form>>
/** A square bar as wide as the turned one of the photograph. */
const bar:Form={...cube,position:cube.position.map((v,i)=>i%3===0?v*.034:i%3===1?v+.5:v*.03+.006)}
const parts={...balcony,baluster:{...balcony.baluster,simple:bar},scallop:{...balcony.scallop,simple:faces(balcony.scallop,3e-4)}}
const honey=0x87553a,pale=0xcfa68c
/** DCC_15. The doorways of references/doorways, modelled in Blender. The file also holds a fluted shaft and two capitals, now without a user. */
const modelledParts=doorKit as unknown as Readonly<Record<'leafA'|'leafB'|'guardL'|'guardR',Form>>
const doorParts={...modelledParts,leafA:{...modelledParts.leafA,simple:faces(modelledParts.leafA,12e-4)},
  leafB:{...modelledParts.leafB,simple:faces(modelledParts.leafB,12e-4)}}

export type Style='pilaster'|'sillar'|'weathered'|'iron'|'hostel'|'timber'|'stucco'
type Rule={
  floors:1|2,
  /** Height of the wall for the two ends of the draw. */ height:readonly [number,number],
  /** Preferred width of one bay. */ bay:number,
  /** Narrowest front it suits. */ least:number,
  washes:readonly number[],
}
const iron=0x292929,oak=0x67402c,walnut=0x563e30,shadow=0x30231f
const white=0xfbf6ec,basalt=0x4b4846
export const rules:Readonly<Record<Style,Rule>>={
  pilaster:{floors:1,height:[5.5,6.2],bay:3.7,least:6,washes:[0xdfa352,0xe4b56c]},
  sillar:{floors:1,height:[5.3,5.9],bay:3.6,least:6,washes:[0xcdb89c,0xc4b49d]},
  weathered:{floors:1,height:[4.8,5.5],bay:3.2,least:4.6,washes:[0xb3a591,0xbdb09b]},
  iron:{floors:2,height:[8.6,9.4],bay:3.5,least:6,washes:[0xdf9f70,0xdfa352]},
  hostel:{floors:2,height:[8.2,9],bay:3.6,least:6,washes:[0xc6bcab,0xcfc5b4]},
  timber:{floors:2,height:[7.9,8.7],bay:3.5,least:6,washes:[0xeae5da,0xe6dfd0]},
  stucco:{floors:2,height:[9,9.8],bay:3.9,least:8,washes:[0xe2a883,0xe6d08f]},
}
export const styles=Object.keys(rules) as Style[]
/** Clear wall at each party wall, so that openings stay off a corner. */
const end=.6
export const layoutOf=(style:Style,width:number)=>{
  const bays=Math.max(1,Math.round((width-2*end)/rules[style].bay)),pitch=(width-2*end)/bays
  return {bays,pitch,at:(i:number)=>end+(i+.5)*pitch}
}

type House={style:Style,height:number,wash:number,seed:number,entry:number}
type Wall={x:number,z:number,nx:number,nz:number,width:number}
const flush:Ends={start:'flush',end:'flush',inset:0}

export function drawHouse(m:StreetBatch,g:StreetBatch,signs:ReturnType<typeof shopSigns>,w:Wall,h:House){
  const L=w.width,H=h.height,tint=h.wash
  const a={x:w.x-w.nz*L/2,z:w.z+w.nx*L/2},b={x:w.x+w.nz*L/2,z:w.z-w.nx*L/2}
  const W=writer(m,g,{a,b,n:{x:w.nx,z:w.nz},length:L},0)
  const {bays,pitch,at}=layoutOf(h.style,L)
  let state=(h.seed*2654435761)>>>0
  const r=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const list=Array.from({length:bays},(_,i)=>i)
  const wide=(want:number)=>Math.min(want,pitch-1.3)
  const lit=(i:number)=>(h.seed+i*7)%4===0
  /** The street doors of one house share a colour. */
  const timber=[oak,walnut,0x36504b,0x40494c][h.seed%4]!
  /** Middles of the walls between two bays. */
  const joints=list.slice(1).map(i=>end+i*pitch)
  const base=(height:number,color:number,openings:Opening[])=>
    plinth(W,height,color,flush,openings.map(o=>o.bottom<.2?{...o,bottom:0}:o))
  const put=(part:Form,u:number,y:number,v:number,wide:number,tall:number,color:number,kind:'upright'|'level'|'iron'|'plain'|'relief'='upright')=>{
    const p=W.world(u,y,v)
    m.form(part,p.x,p.y,p.z,p.nx,p.nz,wide,tall,color,kind)
  }
  const balusters=(from:number,to:number,y:number,v:number,height:number,color:number,width=.09,pitch=.24)=>{
    const n=Math.max(1,Math.round((to-from)/pitch))
    for(let i=0;i<n;i++)W.piece(from+(to-from)*(i+.5)/n,y+height/2,v,width,height,width*.8,color)
  }
  const lantern=(u:number,y:number)=>{
    W.piece(u,y,.28,.05,.05,.52,iron)
    W.piece(u,y-.2,.5,.26,.05,.26,iron)
    W.piece(u,y-.4,.5,.19,.34,.19,0xffdda2)
    W.piece(u,y-.6,.5,.24,.05,.24,iron)
  }
  /** Which of the six signs hangs here. As in facadeWriter: books, textiles, preserves. */
  const trade=(u:number)=>(h.seed+Math.round(u))%6
  const board=(u:number,y:number,width:number)=>{
    const p=W.world(u,y,.186)
    const color=signs.add(p.x,p.y,p.z,p.nx,p.nz,width,trade(u))
    W.piece(u,y,.1,width,.38,.16,color)
  }
  /** Goods on shelves in an open shop front, before a dark back. */
  const stock=(openings:Opening[],arch?:number)=>{
    const colors=[0x944d35,0xc49a5e,0x46706b,0xcfbc94,0x7d4a58,0xb87542]
    for(const [k,o] of openings.entries())if(o.kind==='shop'){
      const rise=arch??(o.head==='arch'?Math.min(o.w/2,(o.top-o.bottom)*.3):0),top=o.top-rise
      const from=o.bottom+.72,w=o.w-.14,rows=Math.max(2,Math.floor((top-from)/.56)),kind=trade(o.u)%3
      // Behind an iron front the shelves are shallow: its bars need the room before them.
      const v=arch?-.287:-.2,deep=arch?.5:1
      if(arch){
        W.piece(o.u,(o.bottom+from)/2,-.3,o.w,from-o.bottom,0,h.seed%2?0x36504b:oak)
        W.piece(o.u,(from+top)/2,-.329,o.w,top-from,0,shadow)
        W.pane(o.u,top+rise/2,-.3,o.w,rise,!!o.lit)
      }else W.piece(o.u,(from+top)/2,-.32,w,top-from,0,shadow)
      W.piece(o.u,top-.05,v,w,.05,.1*deep,0xffdda2)
      for(let row=0;row<rows;row++){
        const y=from+.02+row*(top-from-.1)/rows,n=Math.max(4,Math.round(w/[.085,.34,.2][kind]!))
        W.piece(o.u,y,v,w,.04,arch?.082:.22,oak)
        for(let i=0;i<n;i++){
          const id=i*5+row*3+k+h.seed,u=o.u-w/2+w*(i+.5)/n
          if(kind===0)W.piece(u,y+.14+.02*(id%3),v,w/n-.012,.24+.04*(id%3),.16*(arch?.4:1),colors[id%6]!)
          else if(kind===1)for(let t=0;t<=id%3;t++)W.piece(u,y+.075+t*.105,v,w/n-.06,.095,.17*(arch?.4:1),colors[(id+t)%6]!)
          else{
            W.piece(u,y+.12,v,.12,.2,.12*deep,colors[id%6]!)
            W.piece(u,y+.25,v,.08,.06,.08*deep,walnut)
          }
        }
      }
      if(!arch)for(const s of [-1,0,1])W.piece(o.u+s*(o.w/2-.04),(from+top)/2,-.07,.055,top-from,.06,walnut)
    }
  }
  /** The balcony of the photograph, from its modelled parts. The deck is at y. */
  const timberBalcony=(y:number)=>{
    const from=.03,to=L-.03,span=to-from,v=1.02,ledge=y+.34,hand=y+.98
    // Floor with its boards, skirt and the ribbed board over it.
    W.piece(L/2,y-.18,.5,span-.02,.28,1,walnut)
    put(parts.skirt,from,y-.36,v,span,1,honey,'level')
    W.piece(L/2,y+.21,v-.03,span,.24,.05,honey)
    for(const u of [from+.02,to-.02])W.piece(u,y-.01,.53,.04,.68,1.06,honey)
    const ribs=Math.round(span/.065)
    for(let i=0;i<ribs;i++)put(parts.rib,from+span*(i+.5)/ribs,y+.1,v-.005,1.15,.22,honey)
    W.piece(L/2,ledge-.012,v,span,.024,.1,honey)
    put(parts.rail,from,hand,v,span,1,honey,'level')
    // Posts at even distances, with the iron bars between them.
    const n=Math.max(2,Math.round(L/2.9)),posts=Array.from({length:n+1},(_,i)=>.12+(L-.24)*i/n)
    for(const u of posts){
      W.piece(u,y+.22,v,.19,.28,.18,honey)
      put(parts.foot,u,y+.36,v,1,1,honey)
      put(parts.shaft,u,y+.63,v,1,H-.24-y-.63,honey)
      put(parts.cap,u,H-.24,v,1,1,honey)
    }
    for(let i=0;i<n;i++){
      const a=posts[i]!+.09,b=posts[i+1]!-.09,k=Math.round((b-a)/.16)
      for(let j=0;j<k;j++)put(parts.baluster,a+(b-a)*(j+.5)/k,ledge,v,1,hand-ledge,iron,'iron')
    }
    // Both ends turn back to the wall.
    for(const u of [.12,L-.12]){
      W.piece(u,hand+.05,v/2,.08,.08,v,honey)
      for(let j=0;j<5;j++)put(parts.baluster,u,ledge,.12+j*.17,1,hand-ledge,iron,'iron')
    }
    // Boarded ceiling, mouldings, the pale cut board and the tiles.
    put(parts.ceiling,from,H-.005,0,span,1,walnut,'level')
    put(parts.eaves,from,H-.02,v+.1,span,1,walnut,'level')
    W.piece(L/2,H+.085,.52,span,.13,1.3,shadow)
    const teeth=Math.round(span/.32)
    for(let i=0;i<teeth;i++)put(parts.scallop,from+span*i/teeth,H+.02,v+.08,span/teeth/.32,1,pale,'plain')
    const tiles=Math.round((span+.02)/.2)
    for(let i=0;i<tiles;i++)put(parts.tile,.02+(span+.02)*(i+.5)/tiles,H+.15,v-.25,1,1,0x4a3a34,'plain')
    W.piece(L/2,H+.2,.35,span,.1,1.1,0x4a3a34)
  }
  /** The doorway of the photograph: two leaves to the lintel, set back in the stone, and guard stones. */
  const doorway=(o:Opening,leaf:Form,color:number)=>{
    const tall=o.top-o.bottom
    W.piece(o.u,o.bottom+tall/2,-.33,o.w,tall,0,shadow)
    for(const s of [-1,1])put(leaf,o.u+s*o.w/4,o.bottom,-.3,o.w/2-.014,tall/3.1,color,'relief')
    W.piece(o.u+.11,o.bottom+1.12,-.275,.05,.09,.03,iron)
    put(doorParts.guardL,o.u-o.w/2,o.bottom-.06,.02,1,1,basalt,'plain')
    put(doorParts.guardR,o.u+o.w/2,o.bottom-.06,.02,1,1,basalt,'plain')
  }
  const terrace=()=>{
    if(h.seed%2){
      // A roof terrace behind a plain iron rail, over a part of the front.
      const to=L*.55
      for(const y of [.55,1])W.piece((.4+to)/2,H+y,-.1,to-.4,.04,.04,iron)
      for(let u=.4;u<=to+.01;u+=(to-.4)/Math.round((to-.4)/.45))W.piece(u,H+.6,-.1,.03,.85,.03,iron)
    }
  }
  const crown=()=>{
    // The parapet rises in a low curve over the entrance.
    const half=Math.min(pitch*.6,at(h.entry)-.1,L-at(h.entry)-.1),n=9,rise=.62
    W.piece(L/2,H+.345,-.02,L-.036,.69,.34,tint)
    W.piece(L/2,H+.73,.02,L-.012,.09,.46,white)
    const reach=(k:number)=>k<n?half*Math.sqrt(1-(k/n)**2):0
    for(let k=0;k<n;k++){
      const y=H+.775+(k+.5)*rise/n
      W.piece(at(h.entry),y,-.02,2*reach(k),rise/n,.34,tint)
      // A white edge on the part the next course leaves open.
      for(const s of k===n-1?[0]:[-1,1]){
        const wide=k===n-1?2*reach(k)+.024:reach(k)-reach(k+1)+.05
        W.piece(at(h.entry)+s*(reach(k)-wide/2+(s?.012:0)),y+rise/n*.6,.02,wide,rise/n+.03,.46,white)
      }
    }
  }
  const leaf:Readonly<Record<'pilaster'|'sillar',readonly [Form,number]>>={pilaster:[doorParts.leafA,[0x63382f,walnut][h.seed%2]!],sillar:[doorParts.leafB,[honey,oak][h.seed%2]!]}
  kitFront(h.style,{m,W,L,H,tint,seed:h.seed,entry:h.entry,bays,pitch,at,wide,lit,timber,joints,r,base,stock,board,lantern,balusters,timberBalcony,terrace,crown,
    doorway:o=>doorway(o,...leaf[h.style==='sillar'?'sillar':'pilaster'])})
}
