// ENV_62. A small textile shop on Mercaderes behind ?shop: the knitwear
// window and the door of one ENV_58 front (lot n03), with a sales floor behind
// them. The shop is fictional. Its room, goods, patterns and every size inside
// are invented. The window display is the one the street has without the shop.
//
// Everything is built in the local metres of layout.ts and set down once, so
// the room follows the slight angle of the street.
import {
  BoxGeometry,BufferGeometry,CanvasTexture,CylinderGeometry,DataTexture,DoubleSide,Color,Float32BufferAttribute,Group,LatheGeometry,
  LinearFilter,LinearMipmapLinearFilter,Mesh,MeshBasicMaterial,MeshStandardNodeMaterial,PlaneGeometry,RepeatWrapping,SphereGeometry,
  SRGBColorSpace,TorusGeometry,Vector2,type Material,type Object3D,
} from 'three/webgpu'
import {materialColor,texture,uv} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {parcels,type WalkIn} from '../mercaderes/frontages'
import {random} from '../mercaderes/displays'
import {streetLevel} from '../passageLayout'
import {streetBatch} from '../streetFacade'
import {bakeFloor,footShadow,kit,lit,type Kit} from './craft'
import {ashlar,box,finish,openPlace,residentsIn,type Maps} from './doors'
import type {Fixture,Plan,Site} from './layout'
import {daylight,glowOf,lamplight,openTo,type LampRow} from './shelter'

const lot=parcels.find(p=>p.block===1 && p.side==='north' && p.style==='display')!
export const shopSite:Site={x:lot.x,y:streetLevel,z:lot.z,yaw:Math.atan2(lot.nx,lot.nz)}
const right=1.9,ceiling=3.4,beam=.2,head=2.66,left=-5.85,far=-6.8,near=-1.1,wall=.35
/** The boards lie this much over the street, because the paving goes on under the houses at street level. */
const step=.02
/** The window bay as frontages.ts draws it. */
const glass={left:-5.85,right:-2.43,top:head,riser:.22}
export const walkIn:WalkIn={parcel:lot,right,ceiling}

const solid=(id:string,left:number,right:number,far:number,near:number,top:number):Fixture=>({id,left,right,far,near,top})
const shelf={left:-5.6,right:-.5,far,near:-6.38,top:2.22}
const rail={u:-5.57,far:-5.95,near:-2.55,y:1.82}
const table={left:-3.75,right:-2.15,far:-4.9,near:-3.8,top:.84}
const counter={left:.45,right:1.05,far:-6,near:-4.1,top:1}
const loom={left:1.34,right,far:-3.72,near:-2.32}
const bench={left:-5.15,right:-2.75,far:-1.55,near,top:.46}
const form={u:-1.78,v:-1.46}
export const shopPlan:Plan={
  id:'shop',wall,
  rooms:[{id:'shop-floor',left,right,far,near,floor:step,ceiling:ceiling+step}],
  openings:[{id:'shop-door',from:'street',to:'shop-floor',left:-1.1,right:1.1,far:near,near:.2,head,leaves:{at:-.41,thick:.05}}],
  fixtures:[
    solid('shop-shelf',shelf.left,shelf.right,shelf.far,shelf.near,shelf.top),
    solid('shop-rail',left,-5.27,rail.far,rail.near,1.9),
    solid('shop-table',table.left,table.right,table.far,table.near,1.2),
    solid('shop-counter',counter.left,counter.right,counter.far,counter.near,1.1),
    solid('shop-cupboard',1.62,right,counter.far,counter.near,.9),
    solid('shop-loom',loom.left,right,loom.far,loom.near,2),
    solid('shop-bench',bench.left,bench.right,bench.far,bench.near,.7),
    solid('shop-form',form.u-.3,form.u+.3,form.v-.27,form.v+.3,1.7),
    solid('shop-baskets',-.42,.12,-6.72,-6.2,.5),
  ],
  // For the shopkeeper of a later card: behind the counter, and a customer in front.
  spots:[{id:'shop-customer',kind:'service',u:0,v:-5,look:[1,0]}],
}
const rows:readonly [LampRow,LampRow,LampRow]=[
  {u:-4.45,y:2.32,v:-2.75,step:2.35,count:2},
  {u:-1.85,y:2.32,v:-2.75,step:2.35,count:2},
  {u:.72,y:2.22,v:-4.45,step:1.2,count:2},
]
const lamps=rows.flatMap(r=>Array.from({length:r.count},(_,i)=>({u:r.u,y:r.y,v:r.v-i*r.step})))
export const shopGlow=glowOf(shopPlan,shopSite,{top:ceiling,lamps:.86,image:3,day:.34,window:(glass.left+glass.right)/2,pane:(glass.right-glass.left)/2,sill:glass.riser,
  rows:rows.map(r=>({...r,y:r.y+streetLevel+step})) as unknown as typeof rows})
export const openShop=()=>openPlace({plan:shopPlan,site:shopSite,glow:shopGlow,name:'Tienda de tejidos · Calle Mercaderes',
  onFoot:'A la tienda se entra a pie. Frena y bájate de la bicicleta.',
  overhead:()=>streetLevel+step+ceiling-beam,window:{left:glass.left,right:glass.right,far:-.5,near:0}})

const wood=0x7a4f33,dark=0x4a3225,pale=0xb98d5f,iron=0x302b26,brass=0xb68849,cream=0xefe4cd,straw=0xcfa865
// The palettes of the window display: undyed alpaca, and dyed wool a little softer than behind the glass.
const alpaca=[0xe9dcc3,0xc8b394,0x8a6e55,0x4a4643,0xa0522d,0x2f6b6b,0x7c2f3f,0x5b6f8f]
const dyed=[0x9e352e,0xb4592f,0xc9953f,0x4c7350,0x2c5273,0x99426a,0x573663]
let dice=random(62)

/** One folded piece with its rounded fold towards +V, or -U with turn. */
function fold(k:Kit,u:number,y:number,v:number,w:number,t:number,d:number,tint:number,turn=0){
  const body=new BoxGeometry(w,t,d-t/2).translate(0,0,-t/4),edge=new CylinderGeometry(t/2,t/2,w,6,1,false).rotateZ(Math.PI/2).translate(0,0,d/2-t/2)
  for(const g of [body,edge])k.add(g.rotateY(turn),u,y+t/2,v,tint)
}
function stack(k:Kit,u:number,y:number,v:number,count:number,w:number,d:number,tints:readonly number[],turn=0){
  for(let i=0;i<count;i++){
    const t=dice.range(.045,.062)
    fold(k,u+dice.range(-.008,.008),y,v+dice.range(-.008,.008),w*dice.range(.95,1),t,d,dice.pick(tints),turn+dice.range(-.03,.03));y+=t
  }
  return y
}
const ball=(k:Kit,u:number,y:number,v:number,r:number,tint:number)=>{
  k.add(new SphereGeometry(r,8,6),u,y+r*.96,v,tint)
  // Two turns of yarn catch the light and keep it from reading as fruit.
  for(const a of [.5,2])k.add(new TorusGeometry(r*.97,r*.09,3,9).rotateY(a).rotateX(a*.6),u,y+r*.96,v,tint,1.25)
}
function basket(k:Kit,u:number,v:number,r:number,h:number){
  k.turn(u,0,v,[[0,.01],[r*.8,.01],[r*.93,h*.5],[r,h],[r*1.06,h+.02],[r,h+.035],[r*.92,h],[r*.8,h*.6],[0,h*.55]],straw,14)
  for(let y=.05;y<h;y+=.06)k.add(new TorusGeometry(r*(.8+.2*y/h)+.004,.009,3,14).rotateX(Math.PI/2),u,y,v,straw,.72)
}
/** A garment seen side-on from the room: narrow shoulders, a wider wavy hem. */
function garment(k:Kit,v:number,length:number,tint:number){
  const wide=dice.range(.42,.5),g=new BoxGeometry(wide,length,.052,4,4,1),p=g.getAttribute('position'),phase=dice.next()*6
  for(let i=0;i<p.count;i++){
    const t=.5-p.getY(i)/length,x=p.getX(i)/wide
    p.setX(i,p.getX(i)*(.62+.38*Math.min(1,t*3.2))+.012*Math.sin(t*5+phase))
    p.setY(i,p.getY(i)-.09*Math.abs(x)*(1-t))
    p.setZ(i,p.getZ(i)*(.55+.6*t)+.012*Math.sin(x*9+phase)*t)
  }
  g.computeVertexNormals()
  k.add(g,rail.u,rail.y-.05-length/2,v,tint)
  k.add(new TorusGeometry(.022,.004,3,6,4.4),rail.u,rail.y-.012,v,iron)
}
function hat(k:Kit,u:number,y:number,v:number,a:number,b:number,out:-1|1=1){
  k.turn(u,y,v,[[.098,0],[.102,.05],[.085,.12],[.05,.18],[.012,.215],[0,.22]],a,12)
  k.turn(u,y+.035,v,[[.104,0],[.106,.035],[.101,.04]],b,12);k.add(new SphereGeometry(.026,6,5),u,y+.235,v,b)
  // Ear flaps with their cords.
  for(const s of [-1,1]){k.box(u-.012+out*.03,u+.012+out*.03,y-.1,y+.02,v+s*.07-.03,v+s*.07+.03,a);k.box(u-.004+out*.03,u+.004+out*.03,y-.24,y-.1,v+s*.07-.005,v+s*.07+.005,b)}
}

function joinery(){
  const k=kit()
  // Boards and beams of the ceiling.
  for(let i=0;i<9;i++){const u=left+.35+i*(right-left-.7)/8;k.box(u-.07,u+.07,ceiling-beam,ceiling,far,near,dark,.95)}
  // Skirting, and a rail that carries the hats on the west wall.
  for(const [a,b] of [[left,left+.02],[right-.02,right]] as const)k.box(a,b,0,.12,far,near,dark)
  k.box(left,right,0,.12,far,far+.02,dark)
  k.box(left,left+.025,2.12,2.2,-6.2,-1.5,wood);for(let i=0;i<10;i++)k.add(new CylinderGeometry(.009,.009,.09,6).rotateZ(Math.PI/2),left+.06,2.16,-1.85-i*.46,pale)
  // The wall of shelves: five bays, a deep bottom board and a cornice.
  const s=shelf,bay=(s.right-s.left)/5
  k.box(s.left,s.right,.1,s.top,s.far,s.far+.02,dark,.85);k.box(s.left,s.right,0,.1,s.far,s.near-.03,dark)
  for(let i=0;i<=5;i++){const u=s.left+i*bay;k.box(u-.018+(i?0:.018)-(i===5?.018:0),u+.018+(i?0:.018)-(i===5?.018:0),0,s.top,s.far,s.near,wood)}
  for(const y of [.1,.62,1.12,1.62])k.box(s.left,s.right,y,y+.028,s.far,s.near-.005,wood)
  k.box(s.left-.03,s.right+.03,s.top,s.top+.05,s.far,s.near+.03,wood);k.box(s.left-.05,s.right+.05,s.top+.05,s.top+.075,s.far,s.near+.05,pale)
  // Display table on turned legs with a lower board.
  const t=table
  k.box(t.left,t.right,t.top-.045,t.top,t.far,t.near,pale);k.box(t.left+.08,t.right-.08,t.top-.13,t.top-.045,t.far+.08,t.near-.08,wood)
  k.box(t.left+.08,t.right-.08,.2,.23,t.far+.08,t.near-.08,wood)
  for(const u of [t.left+.11,t.right-.11])for(const v of [t.far+.11,t.near-.11])k.turn(u,0,v,[[.028,0],[.04,.06],[.03,.12],[.042,.2],[.042,.26],[.026,.34],[.04,.62],[.03,.7],[.045,.72]],wood,10)
  // Counter with framed panels.
  const c=counter,step=(c.near-c.far)/4
  k.box(c.left+.06,c.right,0,.08,c.far,c.near-.04,iron);k.box(c.left+.03,c.right,.08,c.top-.045,c.far,c.near-.02,wood)
  for(let i=0;i<4;i++){const a=c.far+i*step+.07,b=a+step-.14;k.box(c.left+.008,c.left+.03,.18,.84,a,b,pale,.85);k.box(c.left,c.left+.012,.26,.76,a+.07,b-.07,wood,.95)}
  k.box(c.left-.04,c.right+.03,c.top-.045,c.top,c.far,c.near+.03,pale)
  // Low cupboard behind it.
  k.box(1.62,right,0,.86,c.far,c.near,wood);k.box(1.59,right,.86,.89,c.far-.02,c.near+.02,pale)
  for(let i=0;i<4;i++){const a=c.far+i*step+.03;k.box(1.605,1.62,.08,.8,a,a+step-.06,dark,1.15);k.add(new SphereGeometry(.014,6,5),1.597,.52,a+(i%2?.07:step-.13),brass)}
  // Pegs for the skeins over it.
  for(const y of [1.42,1.86,2.3])k.box(right-.022,right,y,y+.045,c.far+.05,c.near-.05,wood)
  // Staff door in the back wall.
  k.box(.78,1.58,0,2.1,far,far+.045,dark);k.box(.84,1.52,0,2.04,far+.045,far+.07,wood)
  for(const [a,b] of [[.16,.9],[1.04,1.9]] as const)k.box(.94,1.42,a,b,far+.07,far+.083,wood,.8)
  k.add(new SphereGeometry(.025,8,6),.92,1,far+.1,brass)
  // The display floor of the window runs back to the wall face, with a bench before it.
  k.box(glass.left,glass.right,glass.riser-.03,glass.riser,near,-.45,pale);k.box(glass.left,glass.right,0,glass.riser-.03,near-.005,near+.02,wood)
  const b=bench
  k.box(b.left,b.right,b.top-.04,b.top,b.far,b.near,pale);k.box(b.left+.04,b.right-.04,.12,.15,b.far+.04,b.near,wood)
  for(const u of [b.left+.05,(b.left+b.right)/2,b.right-.05])k.box(u-.025,u+.025,0,b.top-.04,b.far+.03,b.near,wood)
  // A back board for the hats and scarves that hang in the window.
  k.box(-3.86,-2.45,1.46,head,-.46,-.425,pale,.9)
  // The rail for the garments.
  k.add(new CylinderGeometry(.014,.014,rail.near-rail.far,8).rotateX(Math.PI/2),rail.u,rail.y,(rail.far+rail.near)/2,iron)
  for(const v of [rail.far+.06,(rail.far+rail.near)/2,rail.near-.06]){k.add(new CylinderGeometry(.013,.013,rail.y,8),rail.u,rail.y/2,v,iron);k.box(rail.u-.22,rail.u+.22,0,.025,v-.02,v+.02,iron)}
  // An upright loom against the east wall.
  const l=loom,mu=(l.left+l.right)/2+.08
  for(const v of [l.far+.05,l.near-.05]){k.box(mu-.045,mu+.045,0,1.95,v-.035,v+.035,wood);k.box(l.left,l.right-.02,0,.07,v-.04,v+.04,wood)}
  for(const [y,r] of [[1.84,.045],[.5,.05]] as const)k.add(new CylinderGeometry(r,r,l.near-l.far,10).rotateX(Math.PI/2),mu-.02,y,(l.far+l.near)/2,pale)
  k.box(mu-.09,mu-.05,1.3,1.335,l.far+.02,l.near-.02,pale);k.box(mu-.1,mu-.07,1.16,1.19,l.far+.12,l.near-.3,dark)
  for(let i=0;i<44;i++){const v=l.far+.14+i*(l.near-l.far-.28)/43;k.add(new PlaneGeometry(.005,.78).rotateY(-Math.PI/2),mu-.066,1.43,v,i%5?cream:0xb22d2b)}
  // Lamps: straw shades on cords.
  for(const p of lamps){
    k.add(new CylinderGeometry(.006,.006,ceiling-p.y-.2,5),p.u,(ceiling+p.y+.2)/2,p.v,iron);k.turn(p.u,ceiling-.035,p.v,[[.05,.035],[.05,.01],[0,0]],brass,10)
    k.turn(p.u,p.y,p.v,[[.25,-.05],[.235,.02],[.17,.12],[.07,.19],[.03,.2],[0,.21]],straw,18,.9)
    for(const [r,y] of [[.252,-.05],[.215,.06],[.13,.155]] as const)k.add(new TorusGeometry(r,.008,3,18).rotateX(Math.PI/2),p.u,p.y+y,p.v,dark)
  }
  return k.merge()
}

function wares(){
  dice=random(62)
  const k=kit(),s=shelf,bay=(s.right-s.left)/5
  // Shelves: folded jumpers and blankets, rolled cloth and balls of yarn.
  for(let i=0;i<5;i++)for(const [row,y] of [.128,.648,1.148,1.648].entries()){
    const a=s.left+i*bay+.06,w=bay-.12,kind=(i*2+row*3)%5,v=(s.far+s.near)/2+.01
    if(kind===1 && row<3){
      const r=.062
      for(let level=0;level<3;level++)for(let j=0;j<7-level;j++){
        const u=a+r+level*r+j*2*r+.02,h=y+r+level*r*1.74,c=dice.pick(dyed)
        k.add(new CylinderGeometry(r*.97,r*.97,.36,10).rotateX(Math.PI/2),u,h,v,c);k.add(new CylinderGeometry(r*.3,r*.3,.366,6).rotateX(Math.PI/2),u,h,v,cream,.8)
      }
    }else if(kind===3){
      const tint=dyed[(i+row)%7]!
      for(let j=0;j<7;j++)ball(k,a+.07+j*.128,y,v+.06,.06,j%3?tint:dice.pick(alpaca));for(let j=0;j<6;j++)ball(k,a+.134+j*.128,y+.1,v+.05,.057,j%2?tint:dice.pick(dyed))
    }else{
      const tints=kind===0?dyed:kind===2?alpaca.slice(0,4):alpaca
      for(let j=0;j<3;j++)stack(k,a+w*(j+.5)/3,y,v,4+Math.floor(dice.next()*3),w/3-.03,.34,tints)
    }
  }
  // Garments on the rail, set out by colour, as they hang in the window.
  const count=31
  for(let i=0;i<count;i++)garment(k,rail.far+.14+i*(rail.near-rail.far-.28)/(count-1),dice.range(.72,1.12),i%6===5?dice.pick(dyed):alpaca[Math.floor(i/count*8)]!)
  for(let i=0;i<9;i++)if(i!==4)hat(k,left+.14,1.98,-1.85-i*.46-.0,dyed[(i*3)%7]!,[...dyed,cream][(i*3+4)%8]!)
  // The table: stacks around a low wooden tray with yarn, and a folded shawl.
  const t=table
  for(const [i,u] of [t.left+.26,t.left+.66,t.right-.26].entries())stack(k,u,t.top,t.near-.24,3+i%2*2,.34,.3,i===1?dyed:alpaca)
  for(const [i,u] of [t.left+.26,t.right-.6,t.right-.22].entries())stack(k,u,t.top,t.far+.24,5-i,.32,.3,i===1?alpaca:dyed,Math.PI)
  for(let i=0;i<3;i++)stack(k,t.left+.36+i*.44,.23,(t.far+t.near)/2,4,.38,.5,alpaca)
  // Counter: wrapped parcel, a bowl of yarn, scissors block and a measuring rule.
  const c=counter,u=(c.left+c.right)/2
  stack(k,u,c.top,-4.45,2,.3,.34,dyed,-Math.PI/2)
  k.box(u-.15,u+.15,c.top,c.top+.1,-5.12,-4.82,0xc29a68);k.box(u-.153,u+.153,c.top,c.top+.103,-4.98,-4.965,0xb22d2b);k.box(u-.008,u+.008,c.top,c.top+.103,-5.123,-4.817,0xb22d2b)
  k.turn(u,c.top,-5.5,[[0,.01],[.08,.01],[.17,.09],[.18,.1],[.165,.1],[.07,.03],[0,.03]],wood,16)
  for(const [i,[a,b]] of ([[-.06,-.05],[.07,-.03],[0,.07]] as const).entries())ball(k,u+a,c.top+.05,-5.5+b,.058,dyed[i*2]!)
  k.box(c.left+.02,c.left+.05,c.top,c.top+.008,-5.3,-4.4,brass)
  // Skeins by colour, from ochre to violet, over the cupboard.
  for(const [row,y] of [1.42,1.86,2.3].entries())for(let i=0;i<11;i++){
    const tint=new Color(dyed[[2,1,0,5,6,4,3][Math.floor(i/11*7)]!]!).lerp(new Color(cream),[.32,.1,0][row]!).getHex(),v=c.far+.16+i*(c.near-c.far-.32)/10
    k.add(new TorusGeometry(.045,.026,5,9).scale(1,2.5,.95).rotateY(Math.PI/2),right-.075,y-.1,v,tint);k.add(new CylinderGeometry(.032,.032,.035,7),right-.075,y-.03,v,tint,.8)
    k.add(new CylinderGeometry(.008,.008,.1,5).rotateZ(Math.PI/2),right-.06,y+.022,v,pale)
  }
  for(let i=0;i<4;i++)stack(k,1.77,.89,c.far+.25+i*.46,3+i%2,.3,.22,alpaca,-Math.PI/2)
  // Baskets of yarn beside the shelves and by the loom.
  for(const [i,[bu,bv,r]] of ([[-.15,-6.46,.25]] as const).entries()){
    basket(k,bu,bv,r,.32)
    for(let j=0;j<9;j++){const a=j*2.4,q=j?r*.58:0;ball(k,bu+q*Math.cos(a),.25+(j?0:.07)+.02*(j%3),bv+q*Math.sin(a),.075,dyed[(j+i*3)%7]!)}
  }
  // Fringes of the rug.
  for(const v of [-5.44,-2.46])for(let i=0;i<34;i++)k.box(-1.49+i*.0385,-1.478+i*.0385,.002,.008,v-.045,v+.045,cream,.85)
  // The bench goes on with what lies in the window: folded jumpers and blankets.
  for(let i=0;i<6;i++)stack(k,bench.left+.24+i*.385,bench.top,(bench.far+bench.near)/2+.02,[3,5,2,4,3,4][i]!,.34,.32,i%2?dyed:alpaca,Math.PI)
  for(let i=0;i<4;i++)stack(k,bench.left+.34+i*.57,.15,(bench.far+bench.near)/2,3,.42,.32,alpaca,Math.PI)
  // Stool and shuttle at the loom, and the stand of the dress form.
  k.turn(loom.left-.0+.05,.42,-3.02,[[0,0],[.15,.0],[.155,.03],[0,.035]],pale,14);for(let i=0;i<3;i++){const a=i*2.094;k.add(new CylinderGeometry(.013,.017,.42,6),loom.left+.05+.09*Math.cos(a),.21,-3.02+.09*Math.sin(a),wood)}
  const {u:fu,v:fv}=form
  k.turn(fu,0,fv,[[0,.03],[.17,.03],[.18,.012],[.18,0]],iron,16);k.add(new CylinderGeometry(.014,.014,.85,8),fu,.45,fv,iron)
  k.turn(fu,.84,fv,[[0,0],[.13,.01],[.15,.12],[.12,.3],[.15,.47],[.13,.58],[.05,.64],[.045,.71],[0,.72]],cream,14,.9);k.add(new SphereGeometry(.03,8,6),fu,1.585,fv,wood)
  return k.merge()
}

// Woven cloth. Six invented patterns stand side by side on one sheet and repeat upwards.
const patterns=6
function cloth(g:BufferGeometry,pattern:number,repeat:number,across=1){
  const q=g.getAttribute('uv')
  for(let i=0;i<q.count;i++)q.setXY(i,(pattern+.02+.96*(across<1?q.getX(i)*across:q.getX(i)))/patterns,q.getY(i)*repeat)
  return g
}
/** A hanging or lying piece, w by h, that waves a little. */
function sheet(w:number,h:number,pattern:number,repeat:number,wave=0,nx=10,ny=8){
  const g=new PlaneGeometry(w,h,nx,ny),p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){const t=.5-p.getY(i)/h;p.setZ(i,wave*Math.sin(p.getX(i)/w*17+pattern)*(.25+.75*t))}
  g.computeVertexNormals()
  return cloth(g,pattern,repeat)
}
function poncho(){
  const g=new LatheGeometry([[.4,0],[.37,.16],[.32,.33],[.255,.5],[.185,.62],[.09,.7],[.06,.73]].map(([r,y])=>new Vector2(r!,y!)),28),p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),low=1-y/.73,r=1+.07*low*Math.sin(a*9)
    // Longer at the front and the back, open at the arms.
    p.setXYZ(i,x*r*.92,y-.16*low*Math.abs(Math.sin(a))**2,z*r*.66)
  }
  g.computeVertexNormals()
  const q=g.getAttribute('uv')
  for(let i=0;i<q.count;i++)q.setX(i,(q.getX(i)*2)%1)
  return cloth(g,0,.85)
}
function weavings(){
  const c=counter,mu=(loom.left+loom.right)/2+.08,parts=[
    // The rug from the door to the counter, and a runner on the table.
    sheet(1.3,2.9,2,1.7).rotateX(-Math.PI/2).translate(-.85,.008,-3.95),
    sheet(.5,1.1,3,.8).rotateX(-Math.PI/2).translate((table.left+table.right)/2,table.top+.006,(table.far+table.near)/2),
    // Blankets high on the back wall and one behind the window board.
    sheet(1.25,.82,0,.62,.012).translate(-4.75,2.78,far+.05),sheet(1.25,.82,4,.62,.012).translate(-3.05,2.78,far+.05),sheet(1.25,.82,3,.62,.012).translate(-1.35,2.78,far+.05),
    sheet(1.2,1.02,1,.7,.012).translate(-3.15,2.05,-.49),
    // The cloth on the loom, and shawls over the counter's end and the rail.
    sheet(loom.near-loom.far-.28,.62,5,.55).rotateY(-Math.PI/2).translate(mu-.075,.82,(loom.far+loom.near)/2),
    sheet(.46,.62,4,.5,.008).translate((c.left+c.right)/2-.02,c.top-.3,c.near+.045),
    sheet(.5,.34,4,.27).rotateX(-Math.PI/2).translate((c.left+c.right)/2-.02,c.top+.006,c.near-.13),
    poncho().translate(form.u,.79,form.v),
  ]
  return mergeGeometries(parts)
}
function drawWeavings(){
  const canvas=document.createElement('canvas'),W=170,H=512
  canvas.width=1024;canvas.height=H
  const c=canvas.getContext('2d')!,r=random(6)
  const sets=[['#8f2620','#e0a23a','#24344f','#efe2c6','#c4512a'],['#d9c7a4','#7b5c44','#efe6d2','#463b34','#a98a66'],['#7f2a24','#d9b173','#2c4a4a','#efe2c6','#3a2b2a'],
    ['#c98a2d','#7a2f1f','#f0e3c4','#2f5a4a','#b3532a'],['#5a2850','#d0632f','#e8cf94','#a22a52','#26364f'],['#2a4668','#ecdfc2','#b2392c','#d9a544','#1d2c40']]
  sets.forEach((tint,i)=>{
    const x0=Math.round(i*1024/6)
    c.save();c.beginPath();c.rect(x0,0,W+1,H);c.clip();c.translate(x0,0)
    c.fillStyle=tint[0]!;c.fillRect(0,0,W+1,H)
    // Two equal halves, so that the pattern repeats. Bands of plain stripes between bands of figures.
    for(let half=0;half<2;half++){
      let y=half*256
      const line=(h:number,t:number)=>{c.fillStyle=tint[t%5]!;c.fillRect(0,y,W+1,h);y+=h}
      y+=14;line(4,3);line(10,1);line(4,3);line(6,2)
      const band=y+4,size=W/6
      for(let k=0;k<6;k++)for(const [s,t] of [[1,1],[.66,2],[.34,3]] as const){
        // Stepped diamonds, as a loom makes them.
        c.fillStyle=tint[t]!;const m=(k+.5)*size
        for(let j=-4;j<=4;j++){const w=size*s*(1-Math.abs(j)/5);c.fillRect(m-w/2,band+36+j*7.4*s-3.8*s,w,7.6*s)}
      }
      y=band+76;line(6,2);line(4,3);line(10,4);line(4,3);y+=16
      const low=y
      for(let k=0;k<12;k++){c.fillStyle=tint[k%2?1:3]!;for(let j=0;j<4;j++)c.fillRect((k+.5)*W/12-W/24+(j<2?j:3-j)*3.5,low+j*7,W/26,7)}
      y=low+38;line(5,1);line(14,2);line(5,1);line(3,3)
    }
    // Threads: fine weft lines and uneven dye.
    c.globalAlpha=.13;c.fillStyle='#160f0c';for(let y=0;y<H;y+=4)c.fillRect(0,y,W+1,1.5)
    c.globalAlpha=.07;for(let y=0;y<H;y+=4){c.fillStyle=r.next()<.5?'#fff3dc':'#120b08';c.fillRect(0,y,W+1,4)}
    c.globalAlpha=1;c.restore()
  })
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace;map.wrapT=RepeatWrapping;map.anisotropy=4
  return map
}

/** Boards 14 cm wide, eight to a sheet of 1.12 by 2.24 m. */
function boards(){
  const w=256,h=512,data=new Uint8Array(w*h*4),r=random(9),plank=Array.from({length:8},()=>[r.next(),r.next(),r.next()*h] as const)
  const a=new Color(0x6d4a33),b=new Color(0x9a7350),c=new Color()
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=x>>5,[tone,phase,end]=plank[i]!,edge=Math.min(x%32,31-x%32),joint=Math.abs(y-end)<1.2
    const grain=Math.sin((x%32)*.9+phase*20+1.6*Math.sin(y*2*Math.PI/h*(2+i%3)+phase*7))*.5+.5
    c.copy(a).lerp(b,.15+.5*tone+.3*grain).multiplyScalar((.94+.1*r.next())*(edge<1 || joint?.5:1)).convertLinearToSRGB()
    data.set([c.r*255,c.g*255,c.b*255,255].map(k=>Math.max(0,Math.min(255,k))),(y*w+x)*4)
  }
  const map=new DataTexture(data,w,h)
  map.wrapS=map.wrapT=RepeatWrapping;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true;map.anisotropy=8;map.colorSpace=SRGBColorSpace;map.needsUpdate=true
  return map
}

/** Shade of the furniture on the floor. */
export const shopShade=()=>bakeFloor({x0:left,x1:right,z0:far,z1:near,floor:0},lamps.map(p=>({x:p.u,y:p.y,z:p.v})),[
  [shelf.left,shelf.right,0,2.2,shelf.far,shelf.near],[counter.left,counter.right,0,1,counter.far,counter.near],[1.62,right,0,.88,counter.far,counter.near],
  [table.left,table.right,.72,.84,table.far,table.near],[table.left+.08,table.right-.08,.2,.44,table.far+.08,table.near-.08],
  [bench.left,bench.right,.1,bench.top,bench.far,bench.near],[left,-5.33,.72,1.7,rail.far,rail.near],
  [form.u-.3,form.u+.3,.7,1.4,form.v-.24,form.v+.24],[-.38,.08,0,.35,-6.7,-6.22],[loom.left,right,0,.07,loom.far,loom.near],[1.5,1.7,.5,1.9,loom.far,loom.near]])

/**
 * The room, and apart from it what belongs to the street front: the leaves,
 * and a lit backing that stands in for the room when that is not drawn.
 */
export function buildShop({place,door,live}:ReturnType<typeof openShop>,scene:Object3D,stone:Maps,facade:Material,pane:Material){
  const room=new Group(),front=new Group()
  room.name='Tienda de tejidos';front.name='Tienda de tejidos · frente'
  for(const g of [room,front]){g.position.set(shopSite.x,shopSite.y+(g===room?step:0),shopSite.z);g.rotation.y=shopSite.yaw}
  function put(name:string,geometry:BufferGeometry,material:Material,to=room){
    const mesh=new Mesh(geometry,material)
    mesh.name='Tienda · '+name;mesh.receiveShadow=true
    to.add(mesh)
    return mesh
  }
  const {leaves,...opening}=place.plan.openings[0]!,a=opening.left,b=opening.right,back=-.79,plaster=0xeee3cf,roof=ceiling+wall
  const shell=[
    box(left-wall,left,-.1,roof,far-wall,back,plaster,3),box(right,right+wall,-.1,roof,far-wall,back,plaster,3),
    box(left,right,-.1,roof,far-wall,far,plaster,3),box(left,right,ceiling,roof,far,back,0xc7a37c,3),
    // Back of the street wall: beside the door, and over the door and the window.
    box(glass.right,a,-.1,head,near,back,plaster,3),box(b,right,-.1,head,near,back,plaster,3),
    box(left,right,head,ceiling,near,-.48,plaster,3),
  ]
  const walls=put('muros',mergeGeometries(shell),finish(stone))
  ;(walls.material as MeshStandardNodeMaterial).colorNode=materialColor.mul(ashlar())
  walls.castShadow=true
  // One floor from the street line to the back wall, with the shade in a second set of coordinates.
  const ground=mergeGeometries([box(left,right,-.1,0,far,near,0xffffff,1),box(a,b,-.1,0,near,.02,0xffffff,1)]),p=ground.getAttribute('position'),uvs=ground.getAttribute('uv'),shade:number[]=[]
  for(let i=0;i<p.count;i++){if(p.getZ(i)>0 && p.getY(i)>-.05)p.setY(i,-step*(.02-near)/(.2-near));uvs.setXY(i,p.getX(i)/1.12,p.getZ(i)/2.24);shade.push((p.getX(i)-left)/(right-left),(p.getZ(i)-far)/(near-far))}
  ground.setAttribute('uv1',new Float32BufferAttribute(shade,2))
  const planks=new MeshStandardNodeMaterial({roughness:.6,map:boards(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),floor=put('piso',ground,planks)
  const dim=texture(shopShade(),uv(1)).r.mul(footShadow(floor,scene,shopSite.y+step))
  planks.emissiveNode=lamplight(dim);planks.aoNode=daylight.mul(dim)

  put('carpintería',joinery(),lit(.62));put('tejidos',wares(),lit(.92))
  put('telas',weavings(),lit(.95,{vertexColors:false,side:DoubleSide,...(typeof document==='undefined'?{}:{map:drawWeavings()})}))
  const bulbs=kit()
  for(const l of lamps){bulbs.turn(l.u,l.y,l.v,[[.06,.175],[.16,.112],[.225,.015],[.24,-.045]],0xf2b872,18,.6);bulbs.add(new SphereGeometry(.05,12,8),l.u,l.y+.03,l.v,0xffe9c4,1.25)}
  put('bombillas',bulbs.merge(),new MeshBasicMaterial({vertexColors:true,side:DoubleSide}))
  const w=glass.right-glass.left
  put('vidrio',new PlaneGeometry(w,glass.top-glass.riser).translate(glass.left+w/2,(glass.top+glass.riser)/2,-.075),
    new MeshStandardNodeMaterial({color:0xdfe8e4,roughness:.08,transparent:true,opacity:.1,depthWrite:false,side:DoubleSide})).receiveShadow=false

  // The leaves the front already shows, now each on its own hinge.
  const half=(b-a-leaves!.thick)/2,slate=0x40494c
  const pivots=[-1,1].map(side=>{
    const batch=streetBatch(true)
    batch.box(-side*half/2,head/2+.004,0,0,1,half-.006,head-.02,.05,slate)
    for(let i=0;i<3;i++){
      const u=-side*(i+.5)*half/3
      for(const y of [.72,2])batch.raised(u,y,.06,0,1,half/3-.05,y>1?.98:1.04,slate,0)
    }
    for(const y of [.28,1.32,2.4])batch.box(-side*half/2,y,-.031,0,1,half-.1,.13,.012,0x563e30)
    batch.box(-side*(half-.1),1.13,.105,0,1,.046,.4,.055,0xbd995c);batch.box(-side*(half-.1),1.13,-.034,0,1,.046,.3,.018,0xbd995c)
    const leaf=batch.mesh(facade)
    leaf.name='Tienda · hoja';leaf.castShadow=leaf.receiveShadow=true
    leaf.position.set(side*half,0,leaves!.at)
    front.add(leaf)
    return {leaf,side}
  })
  const panes=streetBatch(false,true)
  panes.windowPane((glass.left+glass.right)/2,1.55,-.46,0,1,w,2.31,true)
  panes.windowPane((glass.left+glass.right)/2,.3,-.455,0,1,w,.21,false)
  panes.windowPane(0,head/2,back,0,1,b-a,head,true)
  const standIn=panes.mesh(pane)
  standIn.name='Tienda · fondo';front.add(standIn)
  function draw(){
    openTo(shopGlow,door.amount)
    for(const {leaf,side} of pivots)leaf.rotation.y=-side*door.amount*Math.PI/2
  }
  draw()
  live.draw=draw
  live.crowd=()=>residentsIn(scene)
  /** Show the room, or only its front. */
  function show(near:boolean){room.visible=near;standIn.visible=!near}
  return {room,front,show}
}
