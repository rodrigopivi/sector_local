// Scenes for view.html. Each returns the camera: eye, target, vertical angle.
import {elevation,plinth,writer} from '/src/sanFrancisco/frontages.ts'
import {front,heightOf,today,widths} from './fronts.mjs'
const flush={start:'flush',end:'flush',inset:0},sillar=0xe0d8c9,pale=0xe9e2d2,iron=0x292929,maroon=0x5c2626,brown=0x5a2f22,basalt=0x4b4846
const dice=()=>.3
/** A wall along x from 0, facing +z. The face is at z=.02. */
export function wall({m,g},length,height,openings,tint=sillar,stone=true,base=.6){
  const W=writer(m,g,{a:{x:0,z:0},b:{x:length,z:0},n:{x:0,z:1},length},0)
  elevation(W,[{y0:0,y1:height,openings}],tint,stone,flush,dice)
  if(base)plinth(W,base,basalt,flush,openings.map(o=>o.bottom<.2?{...o,bottom:0}:o))
  return W
}
export const scenes={
  // Three windows: zela, library, catalina.
  windows(k){
    const o=[[1.6,1.4,.95,3.35],[4.8,1.4,.95,3.35],[8,1.2,.95,3.5]].map(([u,w,bottom,top],i)=>({u,w,bottom,top,kind:k.old?'window':'blind',grille:k.old?['cage','cage','ornate'][i]:undefined,surround:k.old?['moulded','none','moulded'][i]:'none',lit:false}))
    wall(k,9.6,4.6,o)
    if(!k.old){
      const [a,b,c]=o,z=.02
      for(const s of [-1,1])k.put('shutter',a.u+s*.35,a.bottom,-.24,1,1,maroon)
      for(const s of [-1,1])k.put('shutter',b.u+s*.35,b.bottom,-.24,1,1,0x5b4032)
      for(const s of [-1,1])k.put('shutterBars',c.u+s*.3,c.bottom,-.24,1,1.02,brown)
      k.put('surroundPlain',a.u,a.bottom,z,1,1,pale);k.put('sill',a.u,a.bottom,z,1,1,pale);k.put('cage',a.u,a.bottom,z,1,1,iron)
      k.put('cageLoops',b.u,b.bottom,z,1,1,iron);k.put('sill',b.u,b.bottom,z,1,1,pale)
      k.put('surroundCut',c.u,c.bottom,z,1,1,pale);k.put('sillBlocks',c.u,c.bottom,z,1,1,pale);k.put('grille',c.u,c.bottom,-.06,1,1,iron)
    }
    return {view:'4.8,1.7,8.6,4.8,2.3,0,38'}
  },
  // Doors and shop front: library, merced with keystone, posada, timber.
  doors(k){
    const o=[[1.7,1.95,3.35,'flat'],[5,2,3.36,'arch'],[8.2,2,3.3,'flat'],[11.4,2.1,3.2,'arch']].map(([u,w,tall,head],i)=>({u,w,bottom:.12,top:.12+tall,head,blocks:i===3?24:24,kind:k.old?(i===3?'shop':'door'):'blind',surround:'none',lit:false,wood:0x67402c}))
    if(!k.old)o[3].head='flat'
    const W=wall(k,13.2,4.9,o,sillar,true,.5),z=.02
    if(!k.old){
      const [a,b,c,d]=o,b0=.12
      k.put('surroundDoor',a.u,b0,z,1,1,pale)
      for(const s of [-1,1])k.put('doorPosada',a.u+s*.4875,b0,-.26,.975,1.08,0x5c2626),k.put('transomGrille',a.u+s*.4875,b0,-.26,.975,1.08,iron)
      for(const s of [-1,1])k.put('doorArch',b.u+s*.5,b0,-.2,1,1,0x8a4326)
      k.put('fanlight',b.u,b0+2.36,-.2,1,1,0x8a4326);k.put('surroundArch',b.u,b0+2.36,z,1,1,0xfbf6ec);k.put('keystone',b.u,b0+2.36,z,1,1,0xfbf6ec)
      for(const s of [-1,1])k.put('doorPosada',c.u+s*.5,b0,-.26,1,1.06,0x9a5226),k.put('transomGrille',c.u+s*.5,b0,-.26,1,1.06,iron)
      k.put('shopArch',d.u,b0,z,1,1,0x9aa39d);W.pane(d.u,b0+1.6,-.22,2.1,3.2,true)
    }
    return {view:'6.6,1.7,11.5,6.6,2.3,0,38'}
  },
  // The corner of ugarte.jpg. Two walls, pilasters, foot, band, blocks and cornice.
  corner(k){
    const H=6.2,ochre=0xdf9a35
    k.m.box(-4.4,H/2,-1,0,1,7.2,H,2,ochre);k.m.box(-1,H/2,-4.4,1,0,7.2,H,2,ochre)
    k.put('cornerWall',0,0,0,1,H,ochre);k.put('cornerFoot',0,0,0,1,.95,basalt)
    const top=5.05,white=0xfbf6ec
    k.put('cornerString',0,top,0,1,1,white);k.put('cornerCornice',0,top+.67,0,1,1,white)
    for(const turn of [0,Math.PI/2]){
      const at=(name,u,y,v,sx,sy,c)=>turn?k.put(name,v,y,-u,sx,sy,c,turn):k.put(name,u,y,v,sx,sy,c)
      // u is measured away from the corner. On the first wall that is towards -x.
      const p=u=>turn?u:-u
      for(const u of [1,2.1,2.95,5.2,6.05]){
        at('pilasterFoot',p(u),0,0,1,.95,basalt);at('pilasterShaft',p(u),.95,0,1,top-.42-.95,white);at('pilasterCap',p(u),top-.42,0,1,1,white);at('corniceBreak',p(u),top+.67,0,1,1,white)
        at('triglyph',p(u),top+.22,.03,1,1,white)
      }
      for(const u of [1.55,3.6,4.1,4.6,5.62])at('triglyph',p(u),top+.22,0,1,1,white)
      const from=turn?.8:-8
      at('string',from,top,0,7.2,1,white);at('cornice',from,top+.67,0,7.2,1,white)
      const w=1.05
      at('cage',p(4.1),1.15,0,.95,.95,iron);at('sill',p(4.1),1.15,0,.95,1,basalt)
    }
    return {view:'3.6,1.7,7.6,-.7,3,-.7,52'}
  },
  // Balustrade over a stepped course, and the iron gallery.
  gallery(k){
    const split=4.6,H=9,tint=0xe08a50
    const o=[1.8,5.2,8.6].map(u=>({u,w:1.3,bottom:split+.25,top:H-1.1,kind:'french',surround:'none',lit:u<3}))
    const W=writer(k.m,k.g,{a:{x:0,z:0},b:{x:10.4,z:0},n:{x:0,z:1},length:10.4},0)
    elevation(W,[{y0:0,y1:split,openings:[]},{y0:split,y1:H,openings:o}],tint,false,flush,dice)
    const deck=split+.2,reach=1.05,n=8,dark=0x3a2b28
    W.piece(5.2,deck-.05,reach/2,10.4,.1,reach,0x30231f)
    k.put('galleryEdge',0,deck,reach,10.4,1,0x3a2b24)
    for(let i=0;i<n;i++)k.put('railWheel',10.4*i/n,deck,reach-.09,10.4/n/1.24,1,iron)
    const tall=H-deck-.1
    for(let i=0;i<=4;i++)k.put('galleryPost',.12+10.16*i/4,deck,reach-.12,1,tall/4,dark)
    for(let i=0;i<10;i++)k.put('galleryEaves',i*1.04,deck+tall,reach-.12,1.04,1,0x30231f)
    W.piece(5.2,H+.2,reach/2-.3,10.4,.06,1.9,0x30231f)
    // A house with a balustrade beside it.
    const h=5.4,white=0xfbf6ec,X=11
    k.m.box(X+3.6,h/2,-1,0,1,7.2,h,2,0xcdb89c,'ashlar')
    k.put('corniceFlat',X,h-.28,0,7.2,1,white);k.put('stringSteps',X,h-1.5,0,7.2,1,white)
    for(const u of [.3,2.5,4.7,6.9]){k.put('pilasterShaft',X+u,0,0,1,h-.28,white);k.put('stringBreak',X+u,h-1.5,0,1,1,white);k.put('pier',X+u,h,-.06,1,1,white)}
    for(const a of [.49,2.69,4.89])for(let i=0;i<2;i++)k.put('balustrade',X+a+i*.91,h,-.06,.91,1,white)
    return {view:'9.4,1.7,13.5,9.4,4.8,0,52'}
  },
}
const row=(styles,view)=>k=>{let x=0;for(const s of styles){k.old?today(k,s,x):front(k,s,x);x+=widths[s]+.6}return {view:view??`${x/2-.3},1.7,${x*.62+5},${x/2-.3},3.6,0,46`}}
scenes.one=row(['pilaster','sillar','weathered']);scenes.two=row(['iron','hostel']);scenes.three=row(['timber','stucco'])
for(const s of Object.keys(widths))scenes[s]=row([s],`${widths[s]/2},1.7,${heightOf(s)>7?11.5:9},${widths[s]/2},${heightOf(s)*.46},0,58`)
// A street that climbs 8 %: each house starts higher, and its foot reaches down to the lowest point.
scenes.slope=k=>{let x=0;for(const s of ['pilaster','iron','weathered']){const level=x*.08;k.m.box(x+widths[s]/2,level-1,-.4,0,1,widths[s],2,.8,0x4b4846);front(k,s,x,level);x+=widths[s]+.05}return {view:`${x/2},3,${x*.62+5},${x/2},4.4,0,42`,slope:.08}}
