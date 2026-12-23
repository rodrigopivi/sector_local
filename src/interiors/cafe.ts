// ENV_61. Furniture, lamps and pictures of the pilot cafe behind ?interiors.
// The place is fictional. Everything here is invented: the layout, the dishes
// on the board, the pictures and every size. Tables, chairs and crockery are
// the ones already standing in the passage, drawn again from the same buffers.
import {
  BoxGeometry,BufferGeometry,CanvasTexture,Color,CylinderGeometry,DataTexture,Float32BufferAttribute,InstancedMesh,LatheGeometry,
  Mesh,MeshBasicMaterial,MeshStandardNodeMaterial,Object3D,PlaneGeometry,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,
  RedFormat,SphereGeometry,SRGBColorSpace,TorusGeometry,Vector2,Vector3,type Group,
} from 'three/webgpu'
import {float,positionWorld,texture,uniform,vec2} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hearRooms} from '../ambience'
import {currentThreshold} from '../traversal'
import {chair} from '../passageLayout'
import {barePlan,openCafe} from './doors'
import {cafeSite,type Fixture,type Plan} from './layout'
import {bounds,daylight,lamplight,lamps,lightPeople,vaultAt} from './shelter'
export {buildCafe,openCafe} from './doors'
export {doorImage,reveal,spill} from './shelter'

const {x:X,y:Y,z:Z}=cafeSite
const set={across:.82,long:1.9,top:1.1}
/** How far a chair slides back when someone gets up. */
export const pull=.35
/** Middle of each table. Chairs stand on the two sides along Z. */
export const sets=[[7.57,-127.72],[7.57,-130.37],[7.57,-133.02],[9.34,-129.1],[9.34,-132.2]] as const
const solid=(id:string,x0:number,x1:number,z0:number,z1:number,top:number):Fixture=>({id,left:x0-X,right:x1-X,far:z0-Z,near:z1-Z,top})
const counter={x0:11.65,x1:12.25,z0:-134.35,z1:-129,top:1.1},shelf={x0:13.05,x1:13.35,z0:-133.3,z1:-129,top:2.4}
const plants=[[12.84,-126.92],[11.05,-133.84]] as const
/** The plan of ENV_59 with the five tables set further apart, so that every chair can be pulled out. */
export const cafePlan:Plan={...barePlan,
  fixtures:[
    solid('cafe-counter',counter.x0,counter.x1,counter.z0,counter.z1,counter.top),
    solid('cafe-shelf',shelf.x0,shelf.x1,shelf.z0,shelf.z1,shelf.top),
    ...sets.map(([x,z],i)=>solid(`cafe-table-${i+1}`,x-set.across/2,x+set.across/2,z-set.long/2,z+set.long/2,set.top)),
    ...plants.map(([x,z],i)=>solid(`cafe-plant-${i+1}`,x-.24,x+.24,z-.24,z+.24,1.5)),
  ],
  spots:[
    ...sets.flatMap(([x,z],i)=>[-1,1].map(side=>({id:`cafe-seat-${i*2+(side+3)/2}`,kind:'seat' as const,
      u:x-X,v:z-Z+side*chair.offset,look:[0,-side] as const}))),
    // For the waiter of ART_24: in front of the free end of the counter.
    {id:'cafe-service',kind:'service',u:.7,v:-129.6-Z,look:[1,0]},
  ],
}
/** The cafe with its furniture in the way. */
export const furnishedCafe=()=>openCafe(cafePlan)

const wood=0x67402c,dark=0x563e30,green=0x36504b,iron=0x302b26,brass=0xb68849,cream=0xf0e4cb,stone=0xd9d0be,steel=0xa9aaa5
function kit(){
  const parts:BufferGeometry[]=[]
  // Every shape here is indexed, and stays so: a third of the memory.
  function add(g:BufferGeometry,x:number,y:number,z:number,tint:number,shade=1){
    const c=new Color(tint).multiplyScalar(shade),n=g.getAttribute('position').count
    g.deleteAttribute('uv')
    const rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++)c.toArray(rgb,i*3)
    parts.push(g.setAttribute('color',new Float32BufferAttribute(rgb,3)).translate(x,y,z))
  }
  return {add,
    /** A box from its edges. */
    box:(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,tint:number,shade=1)=>
      add(new BoxGeometry(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,tint,shade),
    /** A turned shape from [radius, height] pairs. */
    turn:(x:number,y:number,z:number,line:readonly (readonly [number,number])[],tint:number,sides=12,shade=1)=>
      add(new LatheGeometry(line.map(([r,h])=>new Vector2(r,h)),sides),x,y,z,tint,shade),
    merge:()=>mergeGeometries(parts)}
}
type Kit=ReturnType<typeof kit>
let seed=61
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

const cup=(k:Kit,x:number,y:number,z:number,tint=cream,near=true)=>{
  k.turn(x,y,z,[[.026,.004],[.042,.07],[.037,.07],[.024,.012]],tint,near?10:7)
  if(near)k.add(new TorusGeometry(.02,.005,3,7),x,y+.038,z+.052,tint)
}
const saucer=(k:Kit,x:number,y:number,z:number,r=.07,tint=cream)=>k.turn(x,y,z,[[0,.004],[r*.6,.004],[r,.016],[0,.01]],tint,12)
/** Bread, alfajores and small tarts, as seen from a table away. */
function pastry(k:Kit,kind:number,x:number,y:number,z:number){
  if(kind===0){ // A three-pointed roll.
    for(let i=0;i<3;i++){const a=i*2.094+z*7;k.add(new SphereGeometry(1,6,4).scale(.045,.026,.026).rotateY(-a),x+.026*Math.cos(a),y+.024,z+.026*Math.sin(a),[0xc98540,0xb87334,0xd49a55][i]!)}
  }else if(kind===1){ // Two biscuits with caramel, dusted.
    k.add(new CylinderGeometry(.037,.037,.014,9),x,y+.008,z,0xecd9ae);k.add(new CylinderGeometry(.034,.034,.012,9,1,true),x,y+.02,z,0x7d4218);k.add(new CylinderGeometry(.036,.037,.013,9),x,y+.032,z,0xf7eedb)
  }else{ // A fruit tart.
    k.turn(x,y,z,[[0,.002],[.036,.002],[.047,.028],[.04,.026]],0xbf7f3d,9);k.add(new SphereGeometry(.037,8,2,0,6.3,0,1.57).scale(1,.4,1),x,y+.022,z,[0xa92f28,0xd98a24,0x6b2340][Math.floor(random()*3)]!)
  }
}

function woodwork(){
  const k=kit(),top=Y+counter.top,{x0,x1,z0,z1}=counter
  // The counter: a plinth, a front of framed panels, and a thick stone top.
  k.box(x0+.07,x1,Y,Y+.1,z0,z1-.04,iron)
  k.box(x0+.04,x1,Y+.1,top-.05,z0,z1-.03,green,.9)
  const panels=7,step=(z1-z0)/panels
  for(let i=0;i<panels;i++){
    const a=z0+i*step+.09,b=z0+(i+1)*step-.09
    k.box(x0+.015,x0+.04,Y+.22,Y+.86,a,b,green,1.15)
    k.box(x0+.003,x0+.02,Y+.3,Y+.78,a+.08,b-.08,green,.92)
  }
  for(let i=0;i<4;i++)k.box(x0+.1+i*.13,x0+.19+i*.13,Y+.2,Y+.88,z1-.032,z1-.012,green,1.12)
  k.box(x0+.01,x1,Y+.93,Y+.965,z0,z1-.005,brass)
  k.box(x0-.05,x1+.02,top-.05,top,z0,z1+.03,stone)
  // Back shelf: a low cupboard, then three open boards between uprights.
  const s=shelf
  k.box(s.x0,s.x1,Y,Y+.86,s.z0,s.z1,dark);k.box(s.x0-.03,s.x1,Y+.86,Y+.9,s.z0-.02,s.z1+.02,stone)
  for(let i=0;i<6;i++){
    const w=(s.z1-s.z0)/6,a=s.z0+i*w
    k.box(s.x0-.014,s.x0,Y+.08,Y+.8,a+.03,a+w-.03,wood);k.add(new SphereGeometry(.014,6,5),s.x0-.026,Y+.56,a+(i%2?.08:w-.08),brass)
  }
  k.box(s.x1-.02,s.x1,Y+.9,Y+2.36,s.z0,s.z1,dark,.8)
  for(let i=0;i<=3;i++){const z=s.z0+.02+i*(s.z1-s.z0-.04)/3;k.box(s.x0,s.x1,Y+.9,Y+2.4,z-.02,z+.02,wood)}
  for(const h of [1.34,1.76,2.36])k.box(s.x0,s.x1,Y+h,Y+h+.035,s.z0,s.z1,wood)
  // Panelling behind the west tables, a rail with it, and the staff door.
  const high=1.02,z2=bounds.z0,z3=bounds.z1
  k.box(bounds.x0,bounds.x0+.018,Y,Y+high,z2,z3,green,.92)
  for(let i=0;i<=11;i++){const z=z2+.03+i*(z3-z2-.06)/11;k.box(bounds.x0,bounds.x0+.03,Y,Y+high,z-.03,z+.03,green,1.1)}
  k.box(bounds.x0,bounds.x0+.034,Y,Y+.13,z2,z3,green,.8);k.box(bounds.x0,bounds.x0+.05,Y+high,Y+high+.045,z2,z3,wood)
  k.box(12.28,13.02,Y,Y+2.12,z2,z2+.05,dark);k.box(12.33,12.97,Y,Y+2.07,z2+.05,z2+.075,wood)
  for(const [a,b] of [[.18,.92],[1.06,1.92]] as const)k.box(12.43,12.87,Y+a,Y+b,z2+.075,z2+.088,wood,.8)
  k.add(new SphereGeometry(.026,8,6),12.4,Y+1.02,z2+.11,brass)
  // A cornice where the vault rests on the side walls.
  for(const side of [bounds.x0,bounds.x1]){const d=side===bounds.x0?1:-1;for(const [w,a,b] of [[.05,3.6,3.68],[.1,3.68,3.8]] as const)k.box(Math.min(side,side+d*w),Math.max(side,side+d*w),a,b,z2,z3,0xe4dac6)}
  return k.merge()
}

function wares(){
  const k=kit(),top=Y+counter.top
  // Espresso machine, seen from the guests' side: a steel back, brass trim, cups to warm on top.
  const mz=-132.15,mx=11.96
  for(const s of [-1,1])for(const t of [-1,1])k.add(new CylinderGeometry(.018,.022,.05,8),mx+s*.16,top+.025,mz+t*.3,iron)
  k.box(mx-.22,mx+.2,top+.05,top+.14,mz-.36,mz+.36,steel,.8);k.box(mx-.22,mx-.02,top+.14,top+.4,mz-.36,mz+.36,0x8c2f24)
  k.box(mx-.235,mx-.22,top+.19,top+.35,mz-.3,mz+.3,0x9c3a2c);k.box(mx-.24,mx+.2,top+.4,top+.45,mz-.38,mz+.38,steel)
  for(const h of [.15,.392])k.box(mx-.235,mx-.21,top+h,top+h+.014,mz-.365,mz+.365,brass)
  for(const t of [-1,1]){k.add(new CylinderGeometry(.036,.03,.07,10),mx+.1,top+.32,mz+t*.17,steel);k.box(mx+.1,mx+.25,top+.27,top+.295,mz+t*.17-.012,mz+t*.17+.012,iron);cup(k,mx+.1,top+.14,mz+t*.17)}
  for(let i=0;i<12;i++)cup(k,mx-.15+.11*(i%3),top+.45,mz-.28+.17*Math.floor(i/3),i%4===1?0xb5532f:cream)
  for(const s of [-1,1])k.box(mx+s*.2-.005,mx+s*.2+.005,top+.48,top+.49,mz-.37,mz+.37,brass)
  // The mill beside it.
  k.box(mx-.1,mx+.1,top,top+.3,mz-.68,mz-.5,iron);k.turn(mx,top+.3,mz-.59,[[.05,0],[.09,.16],[.09,.18],[0,.19]],0x6d4526,12)
  // Pastry case: a tray and one board, with the glass in its own mesh.
  const c=pastryCase
  k.box(c.x0,c.x1,top,top+.035,c.z0,c.z1,wood)
  k.box(c.x0+.03,c.x1-.02,top+.21,top+.222,c.z0+.02,c.z1-.02,steel)
  for(const x of [c.x0,c.x1])for(const z of [c.z0,c.z1])k.box(x-.007,x+.007,top+.03,top+.42,z-.007,z+.007,brass)
  for(const x of [c.x0,c.x1])k.box(x-.007,x+.007,top+.41,top+.424,c.z0,c.z1,brass)
  for(const z of [c.z0,c.z1])k.box(c.x0,c.x1,top+.41,top+.424,z-.007,z+.007,brass)
  for(const [level,y] of [[0,top+.035],[1,top+.222]] as const)for(let tray=0;tray<3;tray++){
    const kind=(tray+level)%3,z=c.z0+.18+tray*.32
    k.box(c.x0+.05,c.x1-.04,y,y+.008,z-.135,z+.135,[0xe9dfca,0x2f3431][level]!)
    for(let i=0;i<9;i++)pastry(k,kind,c.x0+.1+.115*(i%3),y+.008,z-.088+.088*Math.floor(i/3))
  }
  // Free end of the counter, where the waiter picks up: a round tray with two coffees and a bell.
  k.turn(11.92,top,-129.42,[[0,.006],[.17,.006],[.185,.026],[.175,.026],[.165,.012],[0,.012]],0x8f6a3c,24)
  for(const s of [-1,1]){saucer(k,11.92+s*.05,top+.012,-129.42+s*.07);cup(k,11.92+s*.05,top+.02,-129.42+s*.07);k.add(new CylinderGeometry(.036,.036,.003,10),11.92+s*.05,top+.08,-129.42+s*.07,0x3d1e0e)}
  k.turn(11.8,top,-129.76,[[0,.008],[.045,.008],[.045,.016],[.038,.02],[.03,.05],[.008,.06],[.008,.072],[0,.074]],brass,14)
  // A cake on a stand and tall jars.
  k.turn(11.92,top,-133,[[0,.005],[.09,.005],[.03,.03],[.022,.12],[.17,.14],[.17,.15],[0,.15]],cream,20)
  k.turn(11.92,top+.15,-133,[[0,0],[.13,0],[.13,.075],[.12,.085],[0,.085]],0x6b351b,20);k.turn(11.92,top+.235,-133,[[0,.012],[.125,.006],[.13,-.02]],0xf3e3c2,20)
  for(let i=0;i<3;i++){const z=-133.42-i*.24;k.turn(11.98,top,z,[[0,.004],[.075,.004],[.08,.2],[.06,.23]],[0x6a3f22,0xc9a25d,0x8d5a33][i]!,14);k.turn(11.98,top+.23,z,[[.066,0],[.066,.03],[0,.035]],wood,14)}
  // What stands on the shelves. Three bays of three boards.
  for(let bay=0;bay<3;bay++)for(const [row,h] of [[0,.9],[1,1.375],[2,1.795]] as const){
    const w=(shelf.z1-shelf.z0)/3,a=shelf.z0+bay*w+.12,b=a+w-.24,y=Y+h,x=(shelf.x0+shelf.x1)/2-.02,kind=(bay+row*2)%5
    for(let z=a;z<b;){
      if(kind===0){cup(k,x-.05,y,z,random()<.3?0xb5532f:cream,false);cup(k,x+.05,y,z+.02,cream,false);if(row)cup(k,x-.05,y+.07,z,cream,false);z+=.13}
      else if(kind===1){const r=.045+random()*.02,t=.14+random()*.1;k.turn(x,y,z,[[0,0],[r,0],[r,t],[r*.8,t+.02]],[0x5b341c,0xb98a4b,0x7f8a4c,0xa44a2a][Math.floor(random()*4)]!,10);k.turn(x,y+t+.02,z,[[r*.86,0],[r*.86,.025],[0,.03]],wood,10);z+=.16}
      else if(kind===2){const t=.2+random()*.06;k.box(x-.05,x+.05,y,y+t,z-.05,z+.05,[0x8c5a34,0x3d5a50,0xa9683a][Math.floor(random()*3)]!);k.box(x-.052,x-.05,y+.06,y+t-.05,z-.035,z+.035,cream);k.box(x-.03,x+.03,y+t,y+t+.02,z-.05,z+.05,dark);z+=.135}
      else if(kind===3){const r=.1;for(let i=0;i<5+Math.floor(random()*4);i++)k.turn(x,y+i*.014,z+.04,[[0,.003],[r*.6,.003],[r,.014]],i%3?cream:0x7d9088,12);z+=.27}
      else{const tint=[0x33513c,0x6b2a22,0x2f3f4a,0x8a6a2c][Math.floor(random()*4)]!;k.turn(x,y,z,[[0,0],[.036,0],[.036,.17],[.013,.215],[.013,.27],[0,.275]],tint,8);k.box(x-.039,x-.03,y+.05,y+.12,z-.022,z+.022,cream);z+=.1}
    }
  }
  // Two potted plants and a sugar bowl on every table.
  for(const [x,z] of plants){
    k.turn(x,Y,z,[[0,.01],[.15,.01],[.21,.36],[.23,.36],[.23,.42],[.19,.42],[.18,.37],[0,.37]],0xb56540,18)
    for(let i=0;i<34;i++){
      const a=i*2.4,t=.35+.65*random(),lean=.16+.5*(1-t)+random()*.1,length=.36+.25*random()
      const leaf=new PlaneGeometry(.085,length,2,4),q=leaf.getAttribute('position')
      for(let j=0;j<q.count;j++){const v=q.getY(j)/length+.5,w=Math.sin(Math.min(1,v*.93+.07)*Math.PI)**.7;q.setXYZ(j,q.getX(j)*w,v*length,-.32*v*v*length+Math.abs(q.getX(j))*.35)}
      leaf.rotateX(-lean).rotateY(a);leaf.computeVertexNormals()
      // Both faces, so that the plant needs no material of its own.
      const back=leaf.clone();const ix=back.index!;for(let j=0;j<ix.count;j+=3){const m=ix.getX(j);ix.setX(j,ix.getX(j+1));ix.setX(j+1,m)}
      back.computeVertexNormals()
      const reach=.05+.05*random(),y=Y+.37+.5*t*random(),tint=[0x35502a,0x47682f,0x5b7a3a,0x2f4a2c][i%4]!
      for(const g of [leaf,back])k.add(g,x+Math.sin(a)*reach,y,z+Math.cos(a)*reach,tint)
      if(i%4===0)k.add(new CylinderGeometry(.008,.012,y-Y-.36,5),x+Math.sin(a)*reach*.6,(y+Y+.36)/2,z+Math.cos(a)*reach*.6,0x5d4a2c)
    }
  }
  return k.merge()
}
const pastryCase={x0:11.72,x1:12.1,z0:-131.15,z1:-130.15}

function lampParts(){
  const k=kit(),bulb=kit()
  for(const [i,l] of lamps.entries()){
    const roof=vaultAt(l.x),shade=i<5?green:0x8c2f24
    k.add(new CylinderGeometry(.006,.006,roof-l.y-.22,5),l.x,(roof+l.y+.22)/2,l.z,iron);k.turn(l.x,roof-.04,l.z,[[.05,.05],[.05,.02],[0,0]],brass,10)
    k.turn(l.x,l.y,l.z,[[.215,-.03],[.21,-.01],[.13,.09],[.05,.15],[.032,.23],[0,.24]],shade,20);k.turn(l.x,l.y,l.z,[[.052,.15],[.054,.17],[.04,.19]],brass,14)
    // The shade has an inside too, white and close to the bulb.
    bulb.turn(l.x,l.y,l.z,[[.045,.142],[.125,.084],[.204,-.013]],0xf2b872,20,.62);bulb.add(new SphereGeometry(.05,12,8),l.x,l.y+.025,l.z,0xffe9c4,1.25)
  }
  // Two brackets beside the painting. A strip under the top board lights the shelf.
  for(const x of [8.72,11.18]){k.box(x-.04,x+.04,2.05,2.3,bounds.z0,bounds.z0+.03,brass);k.add(new CylinderGeometry(.009,.009,.12,6).rotateX(Math.PI/2),x,2.12,bounds.z0+.08,brass);k.turn(x,2.13,bounds.z0+.14,[[0,0],[.03,.005],[.03,.03]],brass,10);bulb.turn(x,2.15,bounds.z0+.14,[[.03,0],[.062,.05],[.058,.12],[.04,.15]],0xffd9a0,14,.95)}
  bulb.box(shelf.x0+.02,shelf.x0+.045,Y+2.345,Y+2.36,shelf.z0+.05,shelf.z1-.05,0xffd49a,.9)
  return {fittings:k.merge(),bulbs:bulb.merge()}
}

type Frame={wall:'back'|'west'|'east',at:number,y:number,w:number,h:number,u:number,v:number,uw:number,vh:number,rim:number,tint:number}
// Pictures share one drawn sheet, in units of a 1024 by 768 canvas.
const frames:Frame[]=[
  {wall:'back',at:9.95,y:2.12,w:1.9,h:1.14,u:0,v:0,uw:640,vh:384,rim:.07,tint:0x8a6430},
  {wall:'west',at:-127.75,y:1.86,w:.56,h:.74,u:640,v:0,uw:192,vh:254,rim:.035,tint:dark},
  {wall:'west',at:-130.4,y:1.86,w:.56,h:.74,u:832,v:0,uw:192,vh:254,rim:.035,tint:dark},
  {wall:'west',at:-133.05,y:1.86,w:.56,h:.74,u:640,v:256,uw:192,vh:254,rim:.035,tint:dark},
  {wall:'east',at:-131.15,y:3,w:1.75,h:.88,u:0,v:384,uw:640,vh:322,rim:.045,tint:wood},
  {wall:'west',at:-129.075,y:2.16,w:.5,h:1.5,u:832,v:256,uw:170,vh:510,rim:0,tint:wood},
  {wall:'west',at:-131.725,y:2.16,w:.5,h:1.5,u:832,v:256,uw:170,vh:510,rim:0,tint:wood},
]
const deep=.035
/** Place a flat piece on a wall: along it, out from it and up. */
function hang(g:BufferGeometry,f:Frame,out:number){
  if(f.wall==='back')return g.translate(f.at,f.y,bounds.z0+out)
  const west=f.wall==='west'
  return g.rotateY(west?Math.PI/2:-Math.PI/2).translate(west?bounds.x0+out:bounds.x1-out,f.y,f.at)
}
function frameParts(){
  const k=kit()
  for(const f of frames){
    if(!f.rim){k.add(hang(new CylinderGeometry(.013,.013,f.w+.1,8).rotateZ(Math.PI/2).translate(0,f.h/2,0),f,.03),0,0,0,f.tint);continue}
    for(const s of [-1,1]){
      k.add(hang(new BoxGeometry(f.w+f.rim*2,f.rim,deep).translate(0,s*(f.h+f.rim)/2,0),f,deep/2),0,0,0,f.tint)
      k.add(hang(new BoxGeometry(f.rim,f.h,deep).translate(s*(f.w+f.rim)/2,0,0),f,deep/2),0,0,0,f.tint)
    }
  }
  return k.merge()
}
function pictureParts(){
  return mergeGeometries(frames.map(f=>{
    const g=new PlaneGeometry(f.w,f.h),uv=g.getAttribute('uv')
    for(let i=0;i<4;i++)uv.setXY(i,(f.u+uv.getX(i)*f.uw)/1024,1-(f.v+(1-uv.getY(i))*f.vh)/768)
    return hang(g,f,f.rim?.02:.022)
  }))
}

/** All pictures, drawn once in code. */
function drawPictures(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=768
  const c=canvas.getContext('2d')!
  const rnd=(a:number,b:number)=>a+(b-a)*random()
  const poly=(fill:string,points:number[][])=>{c.fillStyle=fill;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x!,y!):c.moveTo(x!,y!));c.closePath();c.fill()}
  const part=(x:number,y:number,w:number,h:number,draw:()=>void)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);draw();c.restore()}
  // Short strokes over a finished area give it the look of paint.
  const strokes=(count:number,x0:number,x1:number,y0:number,y1:number,tints:string[],length:number,width:number,slope=0)=>{
    c.lineCap='round'
    for(let i=0;i<count;i++){
      const x=rnd(x0,x1),y=rnd(y0,y1),l=length*rnd(.5,1.2)
      c.globalAlpha=rnd(.18,.5);c.strokeStyle=tints[Math.floor(random()*tints.length)]!;c.lineWidth=width*rnd(.6,1.4)
      c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+l*slope+rnd(-2,2));c.stroke()
    }
    c.globalAlpha=1
  }
  // The volcano over the fields in evening light. A free view, not a survey.
  part(0,0,640,384,()=>{
    const sky=c.createLinearGradient(0,0,0,250);sky.addColorStop(0,'#4d7f9f');sky.addColorStop(.6,'#c5c8b4');sky.addColorStop(1,'#efc792')
    c.fillStyle=sky;c.fillRect(0,0,640,384);strokes(380,-20,640,0,190,['#6f9db3','#e8d9b8','#8fb0b8','#f0cfa0'],46,5)
    poly('#8b8590',[[0,226],[60,190],[130,206],[190,178],[250,214],[640,240],[640,280],[0,280]])
    const cone=[[96,262],[180,214],[250,150],[306,88],[330,72],[352,76],[372,70],[398,90],[462,156],[540,216],[640,262]]
    poly('#8d6a63',cone);poly('#6c5560',[[330,72],[352,76],[372,70],[398,90],[462,156],[540,216],[640,262],[372,262],[356,180],[342,120]])
    c.save();c.beginPath();cone.forEach(([x,y],i)=>i?c.lineTo(x!,y!):c.moveTo(x!,y!));c.closePath();c.clip()
    strokes(260,110,350,90,262,['#b98a72','#a3776a','#c99c7c','#7d6064'],34,4,-.8);strokes(220,350,600,90,262,['#5c4a5a','#7a5f66','#8d6d6b'],34,4,.8)
    for(let i=0;i<26;i++){const x=rnd(300,402),d=Math.abs(x-350);poly('#f1ece4',[[x-6,74+d*.35],[x+6,72+d*.35],[x+rnd(-3,3)+(x-350)*.14,98+rnd(0,38)+d*.3]])}
    c.restore()
    for(let i=0;i<7;i++){const y=258+i*18;poly(['#7f8a45','#a9a04e','#5f7b3d','#93984a','#6d8440','#b3a452','#54703a'][i]!,[[0,y+Math.sin(i*2)*6],[210,y-5],[430,y+5],[640,y-3],[640,390],[0,390]]);strokes(70,-20,640,y-2,y+18,['#c2b45e','#6f8a42','#8f9c4c','#49652f'],26,3)}
    for(const [x,y,w] of [[70,292,46],[122,298,34],[474,286,52],[530,294,36]] as const){poly('#efe6d3',[[x,y],[x+w,y],[x+w,y+24],[x,y+24]]);poly('#c9b99e',[[x+w*.7,y],[x+w,y],[x+w,y+24],[x+w*.7,y+24]]);poly('#a85d3c',[[x-4,y],[x+w*.35,y-13],[x+w+4,y]]);poly('#54392c',[[x+w*.25,y+9],[x+w*.42,y+9],[x+w*.42,y+24],[x+w*.25,y+24]])}
    for(let i=0;i<16;i++){const x=[30,186,212,236,420,446,600,622][i%8]!+rnd(-9,9),y=rnd(284,316);c.fillStyle=['#2f4a2b','#3f5c30','#53703a'][i%3]!;c.beginPath();c.ellipse(x,y-24,7+rnd(0,4),27+rnd(0,8),0,0,7);c.fill()}
    strokes(150,-20,640,340,384,['#d3b75a','#8f3f2c','#6f8a42','#e0cf86'],12,4,-.6)
  })
  const paper=(w:number,h:number)=>{c.fillStyle='#ece2cc';c.fillRect(0,0,w,h);strokes(60,0,w,0,h,['#e2d5b8','#f3ebd9'],30,6)}
  // An arch and a lantern.
  part(640,0,192,254,()=>{
    paper(192,254);c.fillStyle='#d8c6a2';c.fillRect(28,34,136,186)
    c.fillStyle='#7a5a49';c.beginPath();c.moveTo(62,220);c.lineTo(62,120);c.arc(96,120,34,Math.PI,0);c.lineTo(130,220);c.fill()
    c.strokeStyle='#5b4334';c.lineWidth=2;for(let i=0;i<=8;i++){const a=Math.PI+i*Math.PI/8;c.beginPath();c.moveTo(96+34*Math.cos(a),120+34*Math.sin(a));c.lineTo(96+52*Math.cos(a),120+52*Math.sin(a));c.stroke()}
    c.beginPath();c.arc(96,120,52,Math.PI,0);c.stroke();for(let y=142;y<220;y+=22)for(const x of [36,130]){c.strokeRect(x,y,26,22)}
    poly('#f0b451',[[86,136],[106,136],[103,162],[89,162]]);c.strokeRect(87,136,18,26);c.beginPath();c.moveTo(96,136);c.lineTo(96,86);c.stroke()
  })
  // A coffee branch.
  part(832,0,192,254,()=>{
    paper(192,254);c.strokeStyle='#5d4427';c.lineWidth=4;c.beginPath();c.moveTo(60,226);c.quadraticCurveTo(84,130,128,34);c.stroke()
    for(let i=0;i<9;i++){const t=i/9,x=66+t*58,y=205-t*160,s=i%2?1:-1;c.save();c.translate(x,y);c.rotate(s*.9-.2);c.fillStyle=i%3?'#3f5f36':'#5b7a41';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(15,-26,0,-62);c.quadraticCurveTo(-15,-26,0,0);c.fill();c.strokeStyle='#a9b780';c.lineWidth=1;c.beginPath();c.moveTo(0,0);c.lineTo(0,-56);c.stroke();c.restore()}
    for(let i=0;i<15;i++){c.fillStyle=['#a62f25','#c4492f','#7f2020'][i%3]!;c.beginPath();c.arc(74+(i%5)*11+rnd(-4,4),190-(i%5)*31+rnd(-9,9),7,0,7);c.fill()}
  })
  // Two towers and a dome at dusk, belonging to no particular church.
  part(640,256,192,254,()=>{
    const s=c.createLinearGradient(0,0,0,254);s.addColorStop(0,'#33506a');s.addColorStop(.7,'#d99a6b');s.addColorStop(1,'#e9c08c');c.fillStyle=s;c.fillRect(0,0,192,254)
    strokes(90,-10,192,0,170,['#466a82','#c9a07c','#7d7f8c'],30,4);c.fillStyle='#f4e7bf';c.beginPath();c.arc(150,44,11,0,7);c.fill()
    for(const x of [36,126]){poly('#f0e2c6',[[x,230],[x,122],[x+30,122],[x+30,230]]);poly('#c6ae8c',[[x+20,230],[x+20,122],[x+30,122],[x+30,230]]);poly('#e3d1b0',[[x+4,122],[x+4,98],[x+26,98],[x+26,122]]);poly('#b99d79',[[x+4,98],[x+15,68],[x+26,98]]);c.fillStyle='#4c3a35';c.fillRect(x+10,132,9,20);c.fillRect(x+11,103,8,14)}
    c.fillStyle='#dcc8a5';c.beginPath();c.arc(96,166,30,Math.PI,0);c.fill();poly('#eadbbd',[[66,230],[66,166],[126,166],[126,230]]);c.fillStyle='#54392c';c.beginPath();c.moveTo(86,230);c.lineTo(86,200);c.arc(96,200,10,Math.PI,0);c.lineTo(106,230);c.fill();poly('#5d5644',[[0,254],[0,226],[192,226],[192,254]])
  })
  // The board. Ordinary local fare without prices or brands.
  part(0,384,640,322,()=>{
    c.fillStyle='#26302c';c.fillRect(0,0,640,322);strokes(90,0,640,0,322,['#313d38','#1f2825','#3b4641'],120,14)
    c.fillStyle='#efe6d0';c.textAlign='center';c.font='italic 600 46px Georgia, serif';c.fillText('Hoy',320,56)
    c.strokeStyle='#d8a75c';c.lineWidth=2;for(const s of [-1,1]){c.beginPath();c.moveTo(320+s*62,42);c.lineTo(320+s*210,42);c.stroke()}
    c.font='32px Georgia, serif';const list=['Café pasado','Chocolate caliente','Té de muña','Pan de tres puntas','Alfajores','Queso helado']
    list.forEach((t,i)=>{c.textAlign='left';c.fillStyle=i%3===1?'#f0cf94':'#efe6d0';c.fillText(t,i<3?52:346,122+(i%3)*58);c.fillStyle='#b9683f';c.beginPath();c.arc(i<3?36:330,112+(i%3)*58,4,0,7);c.fill()})
    c.strokeStyle='#efe6d0';c.lineWidth=2.5;c.beginPath();c.moveTo(296,284);c.quadraticCurveTo(300,310,320,310);c.quadraticCurveTo(340,310,344,284);c.closePath();c.stroke();c.beginPath();c.arc(349,293,8,-1.4,1.7);c.stroke()
    for(const x of [310,322,332]){c.beginPath();c.moveTo(x,277);c.quadraticCurveTo(x+6,269,x,262);c.stroke()}
  })
  // A woven hanging: plain stripes with rows of steps and diamonds.
  part(832,256,170,510,()=>{
    const bands=['#8c2f24','#d08a34','#2f4f4a','#efe0c0','#8c2f24','#55303a','#c9772f','#2f4f4a','#8c2f24']
    let y=0,i=0
    while(y<510){
      const h=[46,10,30,8][i%4]!;c.fillStyle=bands[i%9]!;c.fillRect(0,y,170,h)
      if(h>20)for(let x=0;x<170;x+=34){const m=y+h/2;poly(bands[(i+3)%9]!,[[x+17,m-h*.36],[x+31,m],[x+17,m+h*.36],[x+3,m]]);poly(bands[(i+1)%9]!,[[x+17,m-h*.16],[x+23,m],[x+17,m+h*.16],[x+11,m]])}
      y+=h;i++
    }
    c.globalAlpha=.16;c.fillStyle='#1d1512';for(let q=0;q<510;q+=3)c.fillRect(0,q,170,1);c.globalAlpha=1
  })
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  return map
}

/** Terracotta tiles of 30 cm, sixteen to a sheet, each with its own tone. */
function tiles(){
  const size=256,data=new Uint8Array(size*size*4),tone=Array.from({length:16},()=>[random(),random()])
  const a=new Color(0x86533d),b=new Color(0xa27057),joint=new Color(0x6a5a4d),c=new Color()
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x%64,v=y%64,edge=Math.min(u,v,63-u,63-v),[s,d]=tone[(x>>6)+(y>>6)*4]!
    c.copy(a).lerp(b,s!).multiplyScalar(.84+.2*d!+.09*(random()-.5)+.05*Math.sin(x*.21+y*.13+d!*9))
    c.lerp(joint,edge<1?1:edge<2?.55:0).convertLinearToSRGB()
    data.set([c.r*255,c.g*255,c.b*255,255].map(k=>Math.max(0,Math.min(255,k))),(y*size+x)*4)
  }
  const map=new DataTexture(data,size,size)
  map.wrapS=map.wrapT=RepeatWrapping;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true;map.anisotropy=8;map.colorSpace=SRGBColorSpace;map.needsUpdate=true
  return map
}

/**
 * How much light reaches each spot of the floor, 8 cm apart: a few rays to
 * the lamps and around, stopped by the furniture. It grounds tables and
 * chairs without shadow maps.
 */
export function floorShade(){
  const cell=.08,w=Math.ceil((bounds.x1-bounds.x0)/cell),h=Math.ceil((bounds.z1-bounds.z0)/cell),data=new Uint8Array(w*h)
  const boxes=[[counter.x0,counter.x1,0,1.1,counter.z0,counter.z1],[shelf.x0,shelf.x1,0,2.4,shelf.z0,shelf.z1],
    ...plants.flatMap(([x,z])=>[[x-.2,x+.2,0,.42,z-.2,z+.2],[x-.26,x+.26,.6,.9,z-.26,z+.26]]),
    ...sets.flatMap(([x,z])=>[[x-.4,x+.4,.7,.76,z-.4,z+.4],[x-.17,x+.17,0,.07,z-.17,z+.17],
      ...[-1,1].flatMap(s=>[[x-.21,x+.21,.42,.49,z+s*chair.offset-.21,z+s*chair.offset+.21],[x-.19,x+.19,.5,.95,z+s*.9-.03,z+s*.9+.03]])])]
  const around=Array.from({length:14},(_,i)=>{const y=1-(i+.5)/16,r=Math.sqrt(1-y*y),a=i*2.39996;return [r*Math.cos(a),y,r*Math.sin(a)] as const})
  const blocked=(x:number,z:number,dx:number,dy:number,dz:number,far:number)=>boxes.some(([x0,x1,y0,y1,z0,z1])=>{
    let a=0,b=far
    for(const [o,d,lo,hi] of [[x,dx,x0,x1],[.005,dy,y0,y1],[z,dz,z0,z1]] as number[][]){
      if(Math.abs(d!)<1e-6){if(o!<lo! || o!>hi!)return false;continue}
      const p=(lo!-o!)/d!,q=(hi!-o!)/d!
      a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))
      if(a>=b)return false
    }
    return true
  })
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=bounds.x0+(i+.5)*cell,z=bounds.z0+(j+.5)*cell
    let lit=0,all=0
    for(const l of lamps){
      const dx=l.x-x,dy=l.y-Y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz,share=dy/Math.sqrt(d2)/(d2+.75)
      if(d2>20)continue
      all+=share*4
      for(const [ox,oz] of [[-.11,-.05],[.05,-.11],[.11,.05],[-.05,.11]] as const)if(!blocked(x,z,dx+ox,dy,dz+oz,1))lit+=share
    }
    let open=0
    for(const [dx,dy,dz] of around)if(!blocked(x,z,dx,dy,dz,1.6))open++
    data[j*w+i]=Math.round(255*(.14+.52*lit/Math.max(all,1e-6)+.34*open/around.length))
  }
  const map=new DataTexture(data,w,h,RedFormat)
  map.magFilter=map.minFilter=LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
  return map
}

// The pane over the door belongs to the facade. Light it like the panes of
// other lit houses, so that the cafe looks open from the street at night.
function lightFanlight(scene:Object3D){
  scene.traverse(o=>{
    const info=(o as Mesh).geometry?.getAttribute('paneInfo'),q=info && (o as Mesh).geometry.getAttribute('position')
    if(info && q)for(let i=0;i<q.count;i++)if(Math.abs(q.getX(i)-X)<1.1 && Math.abs(q.getZ(i)-Z)<.6 && q.getY(i)>4 && q.getY(i)<5.2)info.setW(i,1)
  })
}

/** Put everything in the room. The terrace lends its table and crockery. */
export function furnish(group:Group,terrace:Object3D,scene:Object3D){
  seed=61
  const lit=(roughness:number,options:ConstructorParameters<typeof MeshStandardNodeMaterial>[0]={})=>{
    const m=new MeshStandardNodeMaterial({vertexColors:true,roughness,...options})
    m.emissiveNode=lamplight();m.aoNode=daylight
    return m
  }
  function put(name:string,geometry:BufferGeometry,material:Mesh['material']){
    const mesh=new Mesh(geometry,material)
    mesh.name='Café · '+name;mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  }
  const {fittings,bulbs}=lampParts(),joinery=lit(.62)
  put('carpintería',mergeGeometries([woodwork(),frameParts(),fittings]),joinery)
  put('vajilla',wares(),lit(.42))
  put('bombillas',bulbs,new MeshBasicMaterial({vertexColors:true}))
  const pictures=lit(.8,{vertexColors:false,...(typeof document==='undefined'?{}:{map:drawPictures()})})
  put('cuadros',pictureParts(),pictures)
  const c=pastryCase,top=Y+counter.top
  const glass=put('vitrina',new BoxGeometry(c.x1-c.x0,.38,c.z1-c.z0).translate((c.x0+c.x1)/2,top+.225,(c.z0+c.z1)/2),
    new MeshStandardNodeMaterial({color:0xdfe8e4,roughness:.08,transparent:true,opacity:.13,depthWrite:false}))
  glass.receiveShadow=false
  // The floor takes its tiles and its shade by position.
  const floor=group.getObjectByName('Café · piso') as Mesh<BufferGeometry,MeshStandardNodeMaterial>
  const p=positionWorld,shade=texture(floorShade(),vec2(p.x.sub(bounds.x0).div(bounds.x1-bounds.x0),p.z.sub(bounds.z0).div(bounds.z1-bounds.z0))).r
  // The player's own shadow under so many lamps is a soft spot at the feet.
  const feet=uniform(new Vector3()),off=p.xz.sub(feet.xz)
  const underfoot=off.dot(off).add(feet.y.sub(Y).max(0).mul(.4)).smoothstep(.004,.13).mul(.5).add(.5)
  let walker:Object3D|undefined
  floor.onBeforeRender=()=>{
    if(walker?.parent!==scene)walker=scene.children.find(o=>o.name==='Caminante')
    if(walker)feet.value.copy(walker.position)
    else feet.value.set(0,0,0)
  }
  const tiled=new MeshStandardNodeMaterial({roughness:.58,map:tiles()})
  tiled.emissiveNode=lamplight(shade.mul(underfoot));tiled.aoNode=daylight.mul(shade).mul(underfoot)
  floor.material.dispose();floor.material=tiled
  const uv=floor.geometry.getAttribute('uv'),q=floor.geometry.getAttribute('position')
  for(let i=0;i<uv.count;i++)uv.setXY(i,(q.getX(i)-X)/1.2,(q.getZ(i)-Z)/1.2)
  // Tables, chairs and crockery from the passage.
  const pose=new Object3D()
  function again(from:string,name:string,places:readonly {x:number,z:number,turn:number}[]){
    const source=terrace.getObjectByName(from) as InstancedMesh|undefined
    if(!source)return
    const m=lit(.7)
    // Under a table top little lamplight is left.
    const under=p.y.smoothstep(Y+.4,Y+.76).mul(.62).add(.38)
    m.emissiveNode=lamplight(from==='Terrazas'?under:float(1))
    const mesh=new InstancedMesh(source.geometry,m,places.length)
    places.forEach(({x,z,turn},i)=>{
      pose.position.set(x,Y,z);pose.rotation.set(0,turn,0);pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
      const t=.93+.07*Math.sin(x*19+z*7)
      mesh.setColorAt(i,new Color(t,t*.97,t*.93))
    })
    mesh.name='Café · '+name;mesh.receiveShadow=true
    group.add(mesh)
  }
  again('Terrazas','mesas',sets.map(([x,z],i)=>({x,z,turn:Math.PI/2+(i%2?.03:-.02)})))
  again('Café y desayuno','servicio',([[0,1],[1,-1],[1,1],[4,1]] as const).map(([i,side])=>({x:sets[i][0],z:sets[i][1],turn:side*Math.PI/2})))
  lightFanlight(scene)
  lightPeople(scene)
  hearRooms(p=>currentThreshold()?.acoustics?.(p))
  return group
}
