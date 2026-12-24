// One front of each house type from the shared parts, on the bays and heights of src/northPilot/houses.ts.
// It is a study for DCC_26, not game code. today() draws the same front with the present parts.
import {elevation,plinth,writer} from '/src/sanFrancisco/frontages.ts'
import {drawHouse,layoutOf,rules} from '/src/northPilot/houses.ts'
import {shopSigns} from '/src/santaCatalina/shops.ts'
const flush={start:'flush',end:'flush',inset:0},iron=0x292929,basalt=0x4b4846,white=0xfbf6ec,dark=0x3a2b28,black=0x30231f
const red=0x5c2626,brown=0x5a2f22,oak=0x8a4a22
export const widths={pilaster:11.4,sillar:11.4,weathered:9.6,iron:11.4,hostel:11.4,timber:11.4,stucco:11.4}
export const heightOf=s=>rules[s].height[0]+.3
export function today(k,style,x,seed=4){
  const L=widths[style];drawHouse(k.m,k.g,shopSigns(),{x:x+L/2,z:0,nx:0,nz:1,width:L},{style,height:heightOf(style),wash:rules[style].washes[0],seed,entry:1})
}
/** put(name,x,y,z,sx,sy,color,turn,sz) places one shared copy. base: height of the foot of the wall over x, for a sloping street. */
export function front(k,style,x,level=0){
  const L=widths[style],H=heightOf(style),tint=rules[style].washes[0],{bays,pitch,at}=layoutOf(style,L),entry=1
  const W=writer(k.m,k.g,{a:{x,z:0},b:{x:x+L,z:0},n:{x:0,z:1},length:L},level),z=.02,parts=k.parts
  const list=Array.from({length:bays},(_,i)=>i),joints=list.slice(1).map(i=>.6+i*pitch),wide=w=>Math.min(w,pitch-1.3)
  const put=(name,u,y,v,sx,sy,color)=>k.put(name,x+u,y+level,v,sx,sy,color)
  /** Fit a part to an opening. */
  const fit=(name,o,v,color,rise)=>{const [w,h]=parts[name].size;put(name,o.u,rise?o.top-rise:o.bottom,v,o.w/w,(rise??o.top-o.bottom)/h,color)}
  const hole=(u,w,bottom,top,head='flat')=>({u,w,bottom,top,head,blocks:24,kind:'blind',surround:'none'})
  const leaves=(name,o,v,color,top=o.top)=>{for(const s of [-1,1]){const [w,h]=parts[name].size;put(name,o.u+s*o.w/4,o.bottom,v,o.w/2/w,(top-o.bottom)/h,color);if(name==='doorPosada')put('transomGrille',o.u+s*o.w/4,o.bottom,v,o.w/2/w,(top-o.bottom)/h,iron)}}
  const barred=(name,o,color,leaf,ledge)=>{leaves('shutter',o,-.24,leaf);fit(name,o,z,iron);put('sill',o.u,o.bottom,z,o.w/1.4,1,ledge)}
  const arched=(o,color,stone,key)=>{const rise=Math.min(o.w/2,(o.top-o.bottom)*.3);leaves('doorArch',o,-.2,color,o.top-rise);fit('fanlight',o,-.2,color,rise);fit('surroundArch',o,z,stone,rise);if(key)fit('keystone',o,z,stone,rise)}
  const run=(name,y,color,sy=1,from=0,to=L)=>put(name,from,y,z,to-from,sy,color)
  const pilaster=(u,from,to,color,foot,sx=1)=>{if(foot)put('pilasterFoot',u,0,z,sx,from,foot);put('pilasterShaft',u,from,z,sx,to-.42-from,color);put('pilasterCap',u,to-.42,z,sx,1,color)}
  const walls=(bands,stone)=>{for(const b of bands)elevation(W,[b],b.tint??tint,b.stone??stone,flush,()=>.3)}
  const foot=(h,color,openings)=>plinth(W,h,color,flush,openings.map(o=>o.bottom<.2?{...o,bottom:0,w:o.w+(o.posts?1:0)}:o))
  const rail=(piers,y,v)=>{for(const u of piers)put('pier',u,y,v,1,1,white);for(let i=1;i<piers.length;i++){const a=piers[i-1]+.19,b=piers[i]-.19,n=Math.max(1,Math.round(b-a));for(let j=0;j<n;j++)put('balustrade',a+(b-a)*j/n,y,v,(b-a)/n,1,white)}}
  const ends=[.3,...joints,L-.3]
  switch(style){
    case 'pilaster':{
      const o=list.map(i=>i===entry?hole(at(i),wide(2),.12,3.5):hole(at(i),wide(1.45),1.1,3.45));walls([{y0:0,y1:H,openings:o}],false);foot(.95,basalt,o)
      for(const [i,q] of o.entries())i===entry?leaves('doorPosada',q,-.26,red):barred('cage',q,0,0x5b4032,basalt)
      const top=H-1.14,spots=[.3,...joints.flatMap(u=>[u-.37,u+.37]),L-.3]
      for(const u of spots){pilaster(u,.95,top,white,basalt,.92);put('triglyph',u,top+.22,z+.03,.95,1,white);put('corniceBreak',u,top+.67,z,1,1,white)}
      for(const i of list)for(const d of [-.5,0,.5])put('triglyph',at(i)+d*1.3,top+.22,z,.95,1,white)
      run('string',top,white);run('cornice',top+.67,white);break}
    case 'sillar':{
      const o=list.map(i=>i===entry?hole(at(i),wide(2.1),.12,3.5):hole(at(i),wide(1.45),1,3.4));o[entry].posts=true;walls([{y0:0,y1:H,openings:o}],true);foot(.8,basalt,o)
      for(const [i,q] of o.entries())i===entry?(leaves('doorPosada',q,-.26,oak),fit('surroundDoor',q,z,white)):barred('cageLoops',q,0,0x5b4032,basalt)
      for(const u of ends){put('pilasterFoot',u,0,z,1,.8,basalt);put('pilasterShaft',u,.8,z,1,H-.47-.8,white);for(const y of [4.02,H-1])put('stringBreak',u,y,z,1,1,white);put('corniceBreak',u,H-.47,z,1,1,white)}
      run('stringSteps',4.02,white);run('stringSteps',H-1,white);run('cornice',H-.47,white);rail([.24,...joints,L-.24],H,.02);break}
    case 'weathered':{
      const o=list.map(i=>i===entry?hole(at(i),wide(1.8),.12,3.3):hole(at(i),wide(1.35),.75,3.3));o[entry].posts=true;walls([{y0:0,y1:H,openings:o}],true);foot(.62,0x7d7468,o)
      const pale=0xcabda8
      for(const [i,q] of o.entries()){if(i===entry){leaves('doorPosada',q,-.26,brown);fit('surroundDoor',q,z,pale);continue}
        leaves('shutterBars',q,-.24,brown);fit('grille',q,-.06,iron);put('sillBlocks',q.u,q.bottom,z,q.w/1.2,.9,pale);fit(i%2?'surroundPlain':'surroundCut',q,z,pale)}
      run('corniceFlat',H-.72,pale);break}
    case 'iron':{
      const split=H*.52,top=split-.1,o=[hole(at(0),wide(1.45),1,3.2),hole(at(1),wide(1.95),.12,3.45,'arch'),...list.slice(2).map(i=>hole(at(i),wide(2.1),.12,2.95))]
      const up=list.map(i=>({u:at(i),w:wide(1.3),bottom:split+.22,top:H-.75,kind:'french',surround:'moulded',lit:i===1}))
      walls([{y0:0,y1:split,openings:o},{y0:split,y1:H,openings:up,tint:0xf6f0e3}],false);foot(.62,0x6f6962,o)
      barred('cage',o[0],0,0x5b4032,basalt);arched(o[1],0x7a3a22,white,true)
      for(const q of o.slice(2)){fit('shopArch',q,z,0x59615d);W.pane(q.u,(q.bottom+q.top)/2,-.22,q.w,q.top-q.bottom,true)}
      for(const u of ends)pilaster(u,.62,top-.1,white,0x6f6962,.95)
      run('string',top-.1,white)
      const deck=split+.2,reach=1.05,n=Math.round(L/1.24),tall=H-deck,posts=Math.max(2,Math.round(L/2.9))
      W.piece(L/2,deck-.05,reach/2,L-.02,.1,reach,black);put('galleryEdge',0,deck,reach,L,1,black)
      for(let i=0;i<n;i++)put('railWheel',L*i/n,deck,reach-.09,L/n/1.24,1,iron)
      for(let i=0;i<=posts;i++)put('galleryPost',.12+(L-.24)*i/posts,deck,reach-.12,1,tall/4,dark)
      for(let i=0;i<11;i++)put('galleryEaves',L*i/11,H,reach-.12,L/11,1,black)
      W.piece(L/2,H+.32,reach/2-.3,L-.02,.05,1.9,black);break}
    case 'hostel':{
      const split=H*.53,o=list.map(i=>i===entry?hole(at(i),wide(1.95),.12,3.5):hole(at(i),wide(1.4),1,3.3)),terracotta=0xb5694a
      const up=list.map(i=>({u:at(i),w:wide(1.25),bottom:i%2?split+.25:split+1.05,top:H-1.1,kind:i%2?'french':'window',surround:'none',lit:i===0}))
      walls([{y0:0,y1:split,openings:o,stone:true},{y0:split,y1:H,openings:up,tint:white}],false);foot(.85,basalt,o)
      for(const [i,q] of o.entries())i===entry?leaves('doorPosada',q,-.26,oak):barred('cageLoops',q,0,brown,basalt)
      for(const u of ends){pilaster(u,.85,split-.5,tint,basalt);put('pilasterShaft',u,split,z,.9,H-.28-split,terracotta)}
      run('string',split-.5,tint);run('cornice',split-.27,tint,.9);run('corniceFlat',H-.28,tint);rail([.24,...joints,L-.24],H,.02)
      for(const q of up)if(q.kind==='french'){const w=q.w+.75,y=split+.25;W.piece(q.u,y-.09,.4,w,.2,.8,terracotta);put('pier',q.u-w/2+.19,y,.6,1,.98,terracotta);put('pier',q.u+w/2-.19,y,.6,1,.98,terracotta);const n=Math.max(1,Math.round(w-.76));for(let j=0;j<n;j++)put('balustrade',q.u-w/2+.38+(w-.76)*j/n,y,.6,(w-.76)/n,1,white)}
      break}
    case 'timber':{
      // The balcony itself is the part of DCC_14 and stays as it is.
      const split=H*.5,o=list.map(i=>i===entry?hole(at(i),wide(2),.12,3.35,'arch'):hole(at(i),wide(2),.12,3.35))
      const up=list.map(i=>({u:at(i),w:wide(1.3),bottom:split+.2,top:H-.65,kind:'french',surround:'none',lit:i===1}))
      walls([{y0:0,y1:split,openings:o,stone:true},{y0:split,y1:H,openings:up,tint:0xf3eee3}],false);foot(.5,0x5d5a58,o)
      for(const [i,q] of o.entries())if(i===entry)arched(q,0x8a4326,tint);else{fit('shopArch',q,z,0x9aa39d);W.pane(q.u,(q.bottom+q.top)/2,-.22,q.w,q.top-q.bottom,i===0)}
      run('corniceFlat',split-.25,tint,.9);run('corniceFlat',H-.28,tint);break}
    case 'stucco':{
      const split=H*.46,o=list.map(i=>i===entry?hole(at(i),wide(1.7),.12,3.35,'arch'):hole(at(i),wide(2.6),.12,3.3)),up=list.map(i=>hole(at(i),wide(1.55),split+.3,H-1.05,'arch'))
      walls([{y0:0,y1:split,openings:o},{y0:split,y1:H,openings:up}],false);foot(.55,basalt,o)
      for(const [i,q] of o.entries())if(i===entry)arched(q,0xe9ecea,white,true);else{fit('shopArch',q,z,0x47585a);W.pane(q.u,(q.bottom+q.top)/2,-.22,q.w,q.top-q.bottom,true)}
      for(const q of up){arched(q,0xe9ecea,white,true)
        const w=q.w+.8,y=split+.3;W.piece(q.u,y-.1,.4,w,.2,.8,tint);put('pier',q.u-w/2+.19,y,.6,1,.95,tint);put('pier',q.u+w/2-.19,y,.6,1,.95,tint);const n=Math.max(1,Math.round(w-.76));for(let j=0;j<n;j++)put('balustrade',q.u-w/2+.38+(w-.76)*j/n,y,.6,(w-.76)/n,.97,white)}
      for(const u of ends){pilaster(u,.55,split-.3,tint,basalt);pilaster(u,split,H-.47,white,0)}
      run('string',split-.3,white);run('cornice',H-.47,white);rail([.24,...joints,L-.24],H,.02);break}
  }
}
