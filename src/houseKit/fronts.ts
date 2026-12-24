// DCC_26 • The seven house types with the parts of DCC_06.
//
// Bays, floors, heights, doors, colours, lamps and lit windows are those of
// src/northPilot/houses.ts, which calls this. What the kit has no part for stays
// as it is there: shop goods, flat shop fronts, lanterns, the raised curve of the
// stucco front and the balconies of the hostel. ?kit=off draws the older houses.
import {ShapeUtils,Vector2} from 'three/webgpu'
import {parts,partGeometry,repeat,type Level,type PartName} from './index'
import type {Form,StreetBatch} from '../streetFacade'
import {cornice,elevation,plinth,type Ends,type Opening,type Writer} from '../sanFrancisco/frontages'

export const kitHouses=(search=typeof location==='undefined'?'':location.search)=>new URLSearchParams(search).get('kit')!=='off'

const forms=new Map<PartName,Form>()
/** Parts laid end to end. Faces between two lengths are never seen, so they are left out and endCaps closes the run. */
const runs:readonly PartName[]=['cornice','corniceFlat','string','stringSteps','galleryEdge']
function read(name:PartName,level:Level):Form{
  const g=partGeometry(name,level),list=(a:string)=>[...g.getAttribute(a).array]
  const position=list('position'),/** Kept as a colour of 0 to 255. */ shade=list('color').filter((_,i)=>i%4===0).map(v=>v/255)
  // Dark lights and grooves drawn on a board lie 2 to 5 mm before it, too little to
  // tell the two apart from across the street. Bring them forward to 8 mm or more.
  shade.forEach((v,i)=>{
    const z=position[3*i+2]!,to=(by:number)=>{position[3*i+2]=by}
    if(name==='doorPosada'&&v<.2&&z>.0025&&z<.007)to(.0125)
    if(name==='fanlight'){if(v<.2&&z>.0025&&z<.007)to(.0085);else if(Math.abs(z-.016)<1e-4)to(.0175)}
    if(name==='triglyph'&&level==='far'&&v<.75&&Math.abs(z-.082)<1e-3)to(.09)
  })
  const corners=[...g.index!.array],[long]=parts[name].size,index:number[]=[]
  for(let t=0;t<corners.length;t+=3){
    const three=corners.slice(t,t+3),end=(x:number)=>three.every(v=>Math.abs(position[3*v]!-x)<1e-3)
    if(!runs.includes(name)||!end(0)&&!end(long))index.push(...three)
  }
  return {position,normal:list('normal'),index,shade}
}
/** A part as the wall writer takes it, with its simple version for a street further away. */
export function partForm(name:PartName){
  let form=forms.get(name)
  if(!form)forms.set(name,form={...read(name,'near'),simple:read(name,'far')})
  return form
}
/** The own outline of a run closes it where a house stops: [left, right]. */
const caps=new Map<PartName,readonly [Form,Form]>()
export function endCaps(name:PartName){
  let pair=caps.get(name)
  if(!pair){
    const {position:p,index}=read(name,'near'),edge=new Map<string,{z:number,y:number}>(),next=new Map<string,string>()
    const key=(v:number)=>p[3*v+2]!.toFixed(4)+' '+p[3*v+1]!.toFixed(4)
    for(let t=0;t<index.length;t+=3)for(let k=0;k<3;k++){
      const a=index[t+k]!,b=index[t+(k+1)%3]!
      if(p[3*a]!>1e-3||p[3*b]!>1e-3)continue
      edge.set(key(a),{z:p[3*a+2]!,y:p[3*a+1]!});edge.set(key(b),{z:p[3*b+2]!,y:p[3*b+1]!})
      next.set(key(a),key(b))
    }
    // Start where no edge arrives, so that the open side at the wall closes last.
    const into=new Set(next.values()),line:{z:number,y:number}[]=[]
    let at=[...next.keys()].find(k=>!into.has(k))??[...next.keys()][0]
    while(at&&line.length<edge.size){line.push(edge.get(at)!);at=next.get(at)}
    const cap=(side:1|-1):Form=>{
      const flat=ShapeUtils.triangulateShape(line.map(c=>new Vector2(c.z,c.y)),[])
      return {position:line.flatMap(c=>[0,c.y,c.z]),normal:line.flatMap(()=>[side,0,0]),shade:line.map(()=>.8),
        index:flat.flatMap(([a,b,c])=>{
          const [p,q,r]=[line[a!]!,line[b!]!,line[c!]!],turn=(q.z-p.z)*(r.y-p.y)-(r.z-p.z)*(q.y-p.y)
          // Seen from the side the face looks to, corners run against the clock.
          return (turn>0)===(side<0)?[a!,b!,c!]:[a!,c!,b!]
        })}
    }
    caps.set(name,pair=[cap(-1),cap(1)])
  }
  return pair
}

const iron=0x292929,basalt=0x4b4846,white=0xfbf6ec,black=0x30231f,terracotta=0xb5694a,post=0x3a2b28
const oak=0x67402c,walnut=0x563e30,pale=0xe0d8c9
/** After zela and catalina. */
const shutters=[0x5b4032,0x5c2626,0x5a2f22]
const flush:Ends={start:'flush',end:'flush',inset:0}
/** The wall writer draws the face of a wall 2 cm before its line. */
const face=.02
/** The sill of a door is 12 cm above the base of the wall. */
const step=.12

export type Tools={
  m:StreetBatch,W:Writer,L:number,H:number,tint:number,seed:number,entry:number,bays:number,pitch:number,at:(i:number)=>number
  wide:(want:number)=>number,lit:(i:number)=>boolean,/** Colour of the street door of the older houses. */ timber:number,joints:readonly number[],r:()=>number
  base:(height:number,color:number,openings:Opening[])=>void
  stock:(openings:Opening[],/** Height of the low arch, for goods behind an iron front. */ arch?:number)=>void
  board:(u:number,y:number,width:number)=>void,lantern:(u:number,y:number)=>void
  balusters:(from:number,to:number,y:number,v:number,height:number,color:number,width?:number,pitch?:number)=>void
  doorway:(o:Opening)=>void,timberBalcony:(y:number)=>void,crown:()=>void,terrace:()=>void
}

export function kitFront(style:'pilaster'|'sillar'|'weathered'|'iron'|'hostel'|'timber'|'stucco',t:Tools){
  const {m,W,L,H,tint,seed,entry,bays,at,wide,lit,joints,base}=t
  const list=Array.from({length:bays},(_,i)=>i),ends=[.34,...joints,L-.34]
  const put=(name:PartName,u:number,y:number,v:number,wide:number,tall:number,color:number,form=partForm(name))=>{
    const p=W.world(u,y,v)
    m.form(form,p.x,p.y,p.z,p.nx,p.nz,wide,tall,color,({stone:'plain',iron:'iron',timber:'upright'} as const)[parts[name].slot])
  }
  /** A part across the wall at one end of a gallery, looking left or right. */
  const across=(name:PartName,u:number,y:number,v:number,wide:number,color:number,side:1|-1)=>{
    const p=W.world(u,y,v)
    m.form(partForm(name),p.x,p.y,p.z,p.nz*side,-p.nx*side,wide,1,color,parts[name].slot==='iron'?'iron':'plain')
  }
  /** Fit a part to an opening, or to the arch on top of it. */
  const fit=(name:PartName,o:Opening,v:number,color:number,rise?:number)=>{
    // A frame that reaches into the opening stands a finger inside it, never in the plane of the jamb.
    const [w,h]=parts[name].size,inside=name==='shopArch'||name==='surroundArch'?.016:0
    put(name,o.u,rise?o.top-rise:o.bottom,v,(o.w-2*inside)/w,((rise??o.top-o.bottom)-inside)/h,color)
  }
  const hole=(u:number,w:number,bottom:number,top:number,more:Partial<Opening>={}):Opening=>({u,w,bottom,top,kind:'blind',surround:'none',...more})
  const leaves=(name:PartName,o:Opening,v:number,color:number,top=o.top)=>{
    const [w,h]=parts[name].size
    for(const s of [-1,1]){
      put(name,o.u+s*o.w/4,o.bottom,v,o.w/2/w,(top-o.bottom)/h,color)
      if(name!=='doorPosada')continue
      const sx=o.w/2/w,sy=(top-o.bottom)/h
      // Lamplight shows through the iron over the door, as it did over the older ones.
      if(o.lit)W.pane(o.u+s*o.w/4,o.bottom+2.9*sy,v+.025,.68*sx,.31*sy,true)
      put('transomGrille',o.u+s*o.w/4,o.bottom,o.lit?v+.028:v+.01,sx,sy,iron)
    }
  }
  /** Glass behind a cross of timber. */
  const glazed=(o:Opening,low=false)=>{
    const h=o.top-o.bottom,mid=(o.top+o.bottom)/2
    W.pane(o.u,mid,-.3,o.w,h,!!o.lit)
    W.piece(o.u,mid,-.258,.08,h,0,t.timber)
    W.piece(o.u,low?o.bottom+.5:o.bottom+h*.62,-.272,o.w,.075,0,t.timber)
    for(const s of [-1,1])W.piece(o.u+s*(o.w/2-.035),mid,-.286,.07,h,0,t.timber)
  }
  const leaf=shutters[seed%3]!
  /** Lit windows stay windows. Of the dark ones every other pair of shutters is closed. */
  const closed=(o:Opening,i:number)=>!o.lit&&(i+seed)%2===0
  const barred=(o:Opening,i:number,ledge:number)=>{
    if(closed(o,i))leaves('shutter',o,-.24,leaf);else glazed(o)
    fit((seed+(seed>>2))%2?'cage':'cageLoops',o,face,iron)
    put('sill',o.u,o.bottom,face,o.w/1.4,1,ledge)
  }
  const roundness=(o:Opening)=>Math.min(o.w/2,(o.top-o.bottom)*.3)
  /** Cut the top of a square hole to an arch. */
  const cut=(o:Opening,rise:number,color:number,stone:boolean)=>{
    const p=W.world(o.u,o.top-rise,face)
    m.arch(p.x,p.y,p.z,p.nx,p.nz,o.w,rise,.4,color,stone)
  }
  const arched=(o:Opening,color:number,wall:number,stone:boolean,frame?:number,key=false)=>{
    const rise=roundness(o),spring=o.top-rise
    cut(o,rise,wall,stone)
    leaves('doorArch',o,-.2,color,spring)
    if(o.lit){
      // A light behind the arch, as in the older houses. The stone hides the corners of the glass.
      W.pane(o.u,spring+rise/2,-.3,o.w,rise,true)
      W.piece(o.u,spring+.05,-.22,o.w,.1,.08,color)
      for(const s of [-.5,0,.5])W.piece(o.u+s*o.w/2,spring+.1+(rise*Math.sqrt(1-s*s)-.1)/2,-.24,.05,rise*Math.sqrt(1-s*s)-.1,.04,color)
    }else fit('fanlight',o,-.2,color,rise)
    if(frame!==undefined)fit('surroundArch',o,face,frame,rise)
    if(key&&frame!==undefined)fit('keystone',o,face,frame,rise)
  }
  /** A run along the whole front in lengths of about 3 m, closed at both ends. */
  const run=(name:PartName,y:number,color:number,tall=1,v=face)=>{
    const from=.012,to=L-.012,{count,stretch}=repeat(name,to-from)
    for(let i=0;i<count;i++)put(name,from+(to-from)*i/count,y,v,stretch,tall,color)
    endCaps(name).forEach((cap,i)=>put(name,i?to:from,y,v,1,tall,color,cap))
  }
  const shaft=(u:number,from:number,to:number,wide:number,color:number)=>{
    const {count,stretch}=repeat('pilasterShaft',to-from)
    for(let i=0;i<count;i++)put('pilasterShaft',u,from+(to-from)*i/count,face,wide,stretch,color)
  }
  const pilaster=(u:number,from:number,to:number,color:number,foot?:number,wide=1)=>{
    if(foot!==undefined)put('pilasterFoot',u,0,face,wide,from,foot)
    shaft(u,from,to-.42,wide,color)
    put('pilasterCap',u,to-.42,face,wide,1,color)
  }
  /** Turned balusters between piers. */
  const rail=(piers:readonly number[],y:number,v:number,color:number,pier=color,tall=1)=>{
    for(const u of piers)put('pier',u,y,v,1,tall,pier)
    for(let i=1;i<piers.length;i++){
      const a=piers[i-1]!+.19,b=piers[i]!-.19,n=repeat('balustrade',b-a).count
      for(let j=0;j<n;j++)put('balustrade',a+(b-a)*j/n,y-.012,v,(b-a)/n,tall,color)
    }
  }
  const roof=[.27,...joints,L-.27]
  const wall=(y0:number,y1:number,openings:Opening[],color:number,stone:boolean)=>{
    elevation(W,[{y0,y1,openings}],color,stone,flush,t.r)
    // Its plates at the party walls leave a slit of 5 mm behind the front, a dotted line above a lower neighbour.
    for(const u of [-.0065,L+.0065])W.piece(u,(y0+y1)/2,-.4,.011,y1-y0,.08,color)
  }

  switch(style){
    case 'pilaster':{
      const low=list.map(i=>i===entry?hole(at(i),wide(2),step,3.5):hole(at(i),wide(1.45),1.1,3.45,{lit:lit(i)}))
      wall(0,H,low,tint,false)
      base(.95,basalt,low)
      low.forEach((o,i)=>i===entry?t.doorway(o):barred(o,i,basalt))
      const top=H-1.14
      for(const u of ends)for(const s of u===ends[0]||u===ends.at(-1)?[0]:[-1,1]){
        const x=u+s*.37
        pilaster(x,.95,top,white,basalt,.92)
        put('triglyph',x,top+.22,face+.03,.95,1,white)
        // Two breaks of a pair run into one another. One stands a finger before the other.
        if(s)put('corniceBreak',x,top+.67,s<0?face:face+.012,.9,1,white)
      }
      for(const i of list)for(const d of [-.65,0,.65])put('triglyph',at(i)+d,top+.22,face,.95,1,white)
      run('string',top,white);run('cornice',top+.67,white)
      break
    }
    case 'sillar':{
      const low=list.map(i=>i===entry?hole(at(i),wide(2.1),step,3.5):hole(at(i),wide(1.45),1,3.4,{lit:lit(i)}))
      wall(0,H,low,tint,true)
      base(.8,basalt,low)
      low.forEach((o,i)=>i===entry?t.doorway(o):barred(o,i,pale))
      for(const u of ends){
        put('pilasterFoot',u,0,face,1,.8,basalt);shaft(u,.8,H-.47,1,white)
        for(const y of [4.02,H-1])put('stringBreak',u,y,face,1,1,white)
        if(joints.includes(u))put('corniceBreak',u,H-.47,face,1,1,white)
      }
      run('stringSteps',4.02,white);run('stringSteps',H-1,white);run('cornice',H-.47,white)
      rail(roof,H,face,white)
      for(const s of [-1,1])t.lantern(at(entry)+s*(wide(2.1)/2+.42),3.5)
      break
    }
    case 'weathered':{
      const door=(i:number)=>i===entry||(i+seed)%3===0,round=(i:number)=>door(i)&&(i+seed)%2===1
      const low=list.map(i=>hole(at(i),wide(i===entry?1.8:1.35),door(i)?step:.75,3.3,{lit:lit(i),surround:door(i)&&i!==entry&&!round(i)?'moulded':'none'}))
      const stone=0xcabda8,posts=(i:number)=>i===entry&&!round(i),wood=t.timber
      wall(0,H,low,tint,true)
      // The posts of the door stand on the ground, so the dark foot stops beside them.
      base(.62,0x7d7468,low.map((o,i)=>posts(i)?{...o,w:o.w*(2.95/1.95)}:o))
      low.forEach((o,i)=>{
        if(round(i))return arched(o,wood,tint,true,i===entry?stone:undefined)
        if(door(i)){leaves('doorPosada',o,-.26,wood);if(posts(i))fit('surroundDoor',o,face,stone);return}
        if(closed(o,i))leaves('shutterBars',o,-.24,leaf);else glazed(o)
        fit('grille',o,-.06,iron)
        put('sillBlocks',o.u,o.bottom,face,o.w/1.2,.9,stone)
        fit((i+(seed>>1))%2?'surroundPlain':'surroundCut',o,face,stone)
      })
      for(const u of [.3,L-.3])W.piece(u,H/2,.09,.5,H-.05,.16,tint,'ashlar')
      run('corniceFlat',H-.72,stone)
      cornice(W,H,tint,'flat',flush)
      t.terrace()
      break
    }
    case 'iron':{
      const split=H*.52,top=split-.2
      const low=list.map((i):Opening=>i===entry?hole(at(i),wide(1.95),step,3.45,{lit:true})
        :(i+seed)%2?{u:at(i),w:wide(2.1),bottom:step,top:2.95,kind:'shop',surround:'plain',lit:lit(i),wood:t.timber}
        :hole(at(i),wide(1.45),1,3.2,{lit:lit(i)}))
      const high=list.map(i=>hole(at(i),wide(1.3),split+.22,H-.75,{surround:'moulded',lit:lit(i+3)}))
      wall(0,split,low,tint,false);wall(split,H,high,0xf6f0e3,false)
      base(.62,0x6f6962,low)
      t.stock(low)
      low.forEach((o,i)=>{
        if(i===entry)arched(o,t.timber,tint,false,white,true)
        else if(o.kind==='shop')t.board(o.u,3.3,o.w)
        else barred(o,i,white)
      })
      for(const o of high)glazed(o,true)
      for(const u of ends)pilaster(u,.62,top,white,0x6f6962,.95)
      run('string',top,white)
      // The gallery: boards, wheels of iron, posts and dark eaves.
      const deck=split+.2,reach=1.05,span=L-.024,n=repeat('railWheel',span).count,v=reach-.09
      W.piece(L/2,deck-.065,reach/2,span-.02,.1,reach-.02,black)
      run('galleryEdge',deck,black,1,reach)
      for(let i=0;i<n;i++)put('railWheel',.012+span*i/n,deck,v,span/n/1.24,1,iron)
      for(const s of [-1,1] as const)for(const [side,off] of [[s,0],[-s,-.014]] as const)
        across('railWheel',s<0?.07-off:L-.07+off,deck,side>0?v:.03,(v-.03)/1.24,iron,side as 1|-1)
      const poles=Math.max(2,Math.round(L/2.9)),rafters=repeat('galleryEaves',span).count
      for(let i=0;i<=poles;i++)put('galleryPost',.16+(L-.32)*i/poles,deck,reach-.12,1,(H-deck)/4,post)
      for(let i=0;i<rafters;i++)put('galleryEaves',.012+span*i/rafters,H,reach-.12,span/rafters,1,black)
      W.piece(L/2,H+.365,.3,span,.05,2.06,black)
      break
    }
    case 'hostel':{
      const split=H*.53,balcony=(i:number)=>(i+seed)%2===0
      const low=list.map(i=>i===entry?hole(at(i),wide(1.95),step,3.5,{lit:lit(i)}):hole(at(i),wide(1.4),(i+seed)%2?.7:1,3.3,{lit:lit(i)}))
      const high=list.map(i=>hole(at(i),wide(1.25),balcony(i)?split+.25:split+1.05,H-1.1,{lit:lit(i+2)}))
      wall(0,split,low,tint,true);wall(split,H,high,white,false)
      base(.85,basalt,low)
      low.forEach((o,i)=>i===entry?leaves('doorPosada',o,-.26,t.timber):barred(o,i,tint))
      for(const u of ends){
        pilaster(u,.85,split-.5,tint,basalt)
        shaft(u,split+.153,H-.28,.9,terracotta)
      }
      run('string',split-.5,tint);run('cornice',split-.27,tint,.9)
      high.forEach((o,i)=>{
        glazed(o,balcony(i))
        if(!balcony(i))return void W.piece(o.u,o.bottom-.17,.07,o.w+.3,.12,.12,terracotta)
        const width=o.w+.75,y=split+.25
        W.piece(o.u,y-.09,.4,width,.2,.8,terracotta)
        W.piece(o.u,y+.93,.72,width,.11,.17,terracotta)
        for(const s of [-1,1])W.piece(o.u+s*(width/2-.102),y+.44,.72,.18,.86,.145,terracotta)
        t.balusters(o.u-width/2+.2,o.u+width/2-.2,y+.01,.72,.86,white,.1,.21)
        for(const s of [-1,1])W.piece(o.u+s*(width/2-.07),y+.93,.33,.1,.085,.62,terracotta)
      })
      run('corniceFlat',H-.28,tint)
      rail(roof,H,face,white,terracotta)
      break
    }
    case 'timber':{
      const split=H*.5,rise=.42*(3.35-step)/3.2
      const low=list.map(i=>hole(at(i),wide(2),step,3.35,{lit:lit(i)}))
      const high=list.map(i=>hole(at(i),wide(1.3),split+.2,H-.65,{lit:lit(i+1)}))
      wall(0,split,low,tint,true);wall(split,H,high,0xf3eee3,false)
      base(.5,0x5d5a58,low)
      low.forEach((o,i)=>{
        if(i===entry)return arched(o,t.timber,tint,true,tint)
        // The iron front of the photograph, with the goods on their shelves behind it.
        cut(o,rise,tint,true)
        t.stock([{...o,kind:'shop'}],rise)
        fit('shopArch',o,face,0x9aa39d)
      })
      for(const o of high){
        glazed(o,true)
        // Broad timber frames around the balcony doors, clear of the edge of the wall.
        W.piece(o.u,o.top+.082,.06,o.w+.304,.14,.08,oak)
        for(const s of [-1,1])W.piece(o.u+s*(o.w/2+.082),(o.bottom+o.top)/2+.006,.06,.14,o.top-o.bottom+.01,.08,oak)
      }
      t.timberBalcony(split+.18)
      break
    }
    case 'stucco':{
      const split=H*.46,shutter=0xe9ecea
      const low=list.map((i):Opening=>i===entry?hole(at(i),wide(1.7),step,3.35,{lit:true})
        :{u:at(i),w:wide(2.6),bottom:step,top:3.3,kind:'shop',surround:'plain',lit:lit(i),wood:t.timber})
      const high=list.map(i=>hole(at(i),wide(1.55),split+.3,H-1.05))
      wall(0,split,low,tint,false);wall(split,H,high,tint,false)
      base(.55,basalt,low)
      t.stock(low)
      low.forEach((o,i)=>i===entry?arched(o,t.timber,tint,false,white,true):t.board(o.u,3.62,Math.min(o.w,2.1)))
      for(const u of ends){
        pilaster(u,.55,split-.3,tint,basalt,1.04)
        pilaster(u,split-.08,H-.47,white,undefined,.95)
        if(joints.includes(u))put('corniceBreak',u,H-.47,face,.95,1,white)
      }
      run('string',split-.3,white);run('cornice',H-.47,white)
      high.forEach((o,i)=>{
        arched(o,shutter,tint,false,white,true)
        const width=o.w+(i===entry?.4:1),y=split+.3,v=.53
        W.piece(o.u,y-.1,.4,width,.2,.8,tint)
        rail([o.u-width/2+.262,o.u+width/2-.262],y,v,white,tint,.95)
        for(const s of [-1,1]){
          W.piece(o.u+s*(width/2-.16),y-.34,.22,.18,.3,.36,white)
          W.piece(o.u+s*(width/2-.262),y+.895,.16,.14,.1,.28,white)
        }
      })
      t.crown()
      break
    }
  }
}
