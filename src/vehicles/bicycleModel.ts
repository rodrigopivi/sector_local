import {
  BoxGeometry,BufferGeometry,CatmullRomCurve3,Color,CylinderGeometry,Float32BufferAttribute,Group,Matrix4,Mesh,
  MeshStandardMaterial,Quaternion,SphereGeometry,TorusGeometry,TubeGeometry,Vector3,
} from 'three/webgpu'
import {attribute} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {BIKE,type Basket,type Frame,type ParkedBicycle} from './parking'

// ART_20: a procedural Arequipa city bicycle. Local frame: x to the rider's
// right, y up, forward −z (the game's yaw 0), origin on the ground under
// the midpoint between the tyre contacts. Every part carries its colour and
// a metalness/roughness pair, so a whole bicycle, or a plaza of them, is one
// draw with one material.

export interface BicycleStyle{frame:Frame,paint:number,basket:Basket}
type V=[number,number,number]

const R=BIKE.wheelRadius,L=BIKE.wheelbase
/** Steering axis: 70° head angle, pointing up and back. */
const H=new Vector3(0,Math.sin(70*Math.PI/180),Math.cos(70*Math.PI/180))
const frontAxle=new Vector3(0,R,-L/2),rearAxle=new Vector3(0,R,L/2)
const crown=frontAxle.clone().addScaledVector(H,.34)
/** Top of the stem and the bar clamp ahead of it. */
const stemTop=crown.clone().addScaledVector(H,.29)
const bar={y:stemTop.y+.015,z:stemTop.z-.06}
/** Points the rider and the riding code need, in the local frame. */
export const RIG={
  wheelRadius:R,
  frontAxle:frontAxle.toArray() as V,
  rearAxle:rearAxle.toArray() as V,
  bottomBracket:[0,.285,.095] as V,
  crank:.17,
  /** Pedal spindles stand this far out from the frame centre line. */
  pedalX:.16,
  saddle:[0,.982,.31] as V,
  /** Middle of each grip. */
  grips:[[-.28,bar.y+.012,bar.z+.18],[.28,bar.y+.012,bar.z+.18]] as [V,V],
  /** Steering axis through the fork crown. */
  head:{origin:crown.toArray() as V,axis:H.toArray() as V},
  /** Front basket: centre and size, carried by the bars. */
  basket:{centre:[0,bar.y-.085,bar.z-.25] as V,size:[.36,.22,.27] as V},
  /** Kickstand foot, deployed, and the roll it holds. */
  stand:{foot:[-.2,.02,.27] as V},
}

// Finishes: [metalness, roughness].
const CHROME=[.9,.28],ENAMEL=[.25,.42],RUBBER=[0,.92],LEATHER=[0,.62],DARK=[.6,.5],WICKER=[0,.85]
const TYRE=0x1d1c1b,STEEL=0xc4c6c8,CHAIN=0x3a3836,SADDLE=0x3b2618,GRIP=0x2e2219

function finish(g:BufferGeometry,color:number,[metal,rough]:number[]){
  const geometry=g.index?g.toNonIndexed():g
  geometry.deleteAttribute('uv')
  const n=geometry.getAttribute('position').count
  const rgb=new Float32Array(n*3),mr=new Float32Array(n*2)
  const c=new Color(color).toArray()
  for(let i=0;i<n;i++){rgb.set(c,i*3);mr[i*2]=metal!;mr[i*2+1]=rough!}
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3))
  geometry.setAttribute('finish',new Float32BufferAttribute(mr,2))
  return geometry
}
const up=new Vector3(0,1,0)
function tube(a:V|Vector3,b:V|Vector3,r:number,color:number,f:number[],segments=8){
  const p=a instanceof Vector3?a:new Vector3(...a),q=b instanceof Vector3?b:new Vector3(...b)
  const d=q.clone().sub(p),length=d.length()
  // Ends of thin rods are never seen: leave them open.
  const g=new CylinderGeometry(r,r,length,segments,1,r<.01)
  g.applyQuaternion(new Quaternion().setFromUnitVectors(up,d.normalize()))
  g.translate((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2)
  return finish(g,color,f)
}
function bent(points:V[],r:number,color:number,f:number[],segments=16){
  const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  return finish(new TubeGeometry(curve,segments,r,7,false),color,f)
}
function box(c:V,size:V,color:number,f:number[],rotX=0){
  return finish(new BoxGeometry(...size).rotateX(rotX).translate(...c),color,f)
}

/** A spoked wheel centred on its hub, turning about x. */
export function wheelGeometry(){
  const parts:BufferGeometry[]=[]
  // Ring in the yz plane: TorusGeometry lies in xy, so turn it onto x.
  parts.push(finish(new TorusGeometry(R-.022,.022,8,40).rotateY(Math.PI/2),TYRE,RUBBER))
  parts.push(finish(new TorusGeometry(R-.048,.011,5,40).rotateY(Math.PI/2),STEEL,CHROME))
  parts.push(finish(new CylinderGeometry(.022,.022,.11,10).rotateZ(Math.PI/2),STEEL,CHROME))
  for(const s of [-1,1])parts.push(finish(new CylinderGeometry(.03,.03,.006,10).rotateZ(Math.PI/2).translate(s*.03,0,0),STEEL,CHROME))
  // 18 tangent-laced spokes per side would be lost at game distance: 16 crossing pairs.
  for(let i=0;i<32;i++){
    const a=i*Math.PI*2/32,side=i%2?1:-1,lace=side*.32
    const hub:V=[side*.03,.03*Math.sin(a+lace),.03*Math.cos(a+lace)]
    const rim:V=[side*.004,(R-.055)*Math.sin(a),(R-.055)*Math.cos(a)]
    parts.push(tube(hub,rim,.0022,0xb9bbbe,CHROME,3))
  }
  return mergeGeometries(parts)
}

/** Cranks, spindle and chainring centred on the bottom bracket, turning about x. */
export function crankGeometry(){
  const c=RIG.crank,parts:BufferGeometry[]=[]
  parts.push(finish(new CylinderGeometry(.018,.018,.2,8).rotateZ(Math.PI/2),STEEL,CHROME))
  parts.push(finish(new TorusGeometry(.095,.007,5,32).rotateY(Math.PI/2).translate(.07,0,0),CHAIN,DARK))
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5
    parts.push(tube([.07,0,0],[.07,.09*Math.sin(a),.09*Math.cos(a)],.008,CHAIN,DARK,4))
  }
  // Right arm down-forward, left arm opposite.
  parts.push(tube([.1,0,0],[.11,-c,0],.013,STEEL,CHROME,6))
  parts.push(tube([-.1,0,0],[-.11,c,0],.013,STEEL,CHROME,6))
  return mergeGeometries(parts)
}
/** One pedal centred on its spindle; the riding code keeps it level. */
export function pedalGeometry(){
  return mergeGeometries([
    box([0,0,0],[.1,.022,.065],0x2a2a2a,RUBBER),
    finish(new CylinderGeometry(.007,.007,.05,6).rotateZ(Math.PI/2),STEEL,CHROME),
  ])
}

/** Kickstand on the left chainstay, deployed or folded along the stay. */
export function standGeometry(deployed:boolean){
  const pivot:V=[-.05,.27,.21]
  return tube(pivot,deployed?RIG.stand.foot:[-.06,.29,.52],.009,STEEL,CHROME,6)
}

/** Static frame: tubes, stays, saddle, rear rack, guard, chain and chain guard. */
export function frameGeometry(style:BicycleStyle){
  const paint=style.paint,parts:BufferGeometry[]=[]
  const bb=new Vector3(...RIG.bottomBracket)
  const headLow=crown.clone().addScaledVector(H,.02),headTop=crown.clone().addScaledVector(H,.17)
  const seatTop:V=[0,.79,.25]
  parts.push(tube(headLow,headTop,.02,paint,ENAMEL,10))
  parts.push(tube(bb,seatTop,.016,paint,ENAMEL))
  if(style.frame==='diamond'){
    parts.push(tube(headTop.clone().addScaledVector(H,-.025),[0,.765,.235],.015,paint,ENAMEL))
    parts.push(tube(headLow.clone().addScaledVector(H,.03),bb,.018,paint,ENAMEL))
  }else{
    // Step-through: a swept main tube and a lower twin.
    const a=headLow.clone().addScaledVector(H,.09),b=headLow.clone().addScaledVector(H,.02)
    parts.push(bent([a.toArray() as V,[0,.55,-.22],[0,.38,-.03],[0,.31,.07]],.019,paint,ENAMEL))
    parts.push(bent([b.toArray() as V,[0,.47,-.25],[0,.33,-.08],[0,.29,.05]],.012,paint,ENAMEL))
  }
  for(const s of [-1,1]){
    parts.push(tube([s*.025,.75,.24],[s*.06,R,L/2],.009,paint,ENAMEL,6))
    parts.push(tube([s*.03,.29,.12],[s*.06,R,L/2],.011,paint,ENAMEL,6))
    // Rear rack: side rails and struts to the axle.
    parts.push(tube([s*.07,.77,.24],[s*.07,.77,.66],.006,STEEL,CHROME,5))
    parts.push(tube([s*.07,.77,.6],[s*.065,R+.01,L/2],.005,STEEL,CHROME,5))
    parts.push(tube([s*.07,.77,.24],[s*.03,.74,.235],.005,STEEL,CHROME,5))
  }
  parts.push(tube([0,.77,.62],[0,.77,.26],.006,STEEL,CHROME,5))
  for(const z of [.3,.66])parts.push(tube([-.07,.77,z],[.07,.77,z],.006,STEEL,CHROME,5))
  // Seatpost and sprung saddle.
  parts.push(tube(seatTop,[0,.92,.285],.013,STEEL,CHROME))
  // Broad sprung seat at the back, tapering to a narrow nose.
  parts.push(finish(new SphereGeometry(1,16,8).scale(.088,.034,.095).translate(0,.95,.335),SADDLE,LEATHER))
  parts.push(finish(new SphereGeometry(1,12,6).scale(.06,.03,.08).translate(0,.952,.27),SADDLE,LEATHER))
  parts.push(finish(new SphereGeometry(1,10,6).scale(.03,.025,.075).translate(0,.955,.2),SADDLE,LEATHER))
  for(const s of [-1,1])parts.push(tube([s*.02,.935,.17],[s*.055,.925,.37],.004,STEEL,CHROME,4))
  for(const s of [-1,1])parts.push(finish(new CylinderGeometry(.014,.014,.045,8).translate(s*.06,.915,.38),STEEL,CHROME))
  // Rear mudguard over the top of the wheel, and a red reflector at its tail.
  parts.push(guard(rearAxle,55,200,style.frame==='step'?paint:STEEL,style.frame==='step'?ENAMEL:CHROME))
  const tail=150*Math.PI/180,gr=R+.05
  parts.push(box([0,R+gr*Math.sin(tail),L/2-gr*Math.cos(tail)],[.05,.022,.01],0xa01812,[.1,.35],-tail+Math.PI/2))
  // Chain over the ring and sprocket, sprocket, chain guard.
  const ring=.095,cog=.035
  for(const s of [-1,1])parts.push(tube([.07,bb.y+s*ring,bb.z],[.07,R+s*cog,L/2],.0045,CHAIN,DARK,4))
  parts.push(finish(new CylinderGeometry(cog,cog,.01,14).rotateZ(Math.PI/2).translate(.07,R,L/2),CHAIN,DARK))
  parts.push(box([.105,bb.y+.07,(bb.z+L/2)/2-.03],[.006,.05,.36],style.frame==='step'?paint:0x1e1e1e,ENAMEL,Math.atan2(R+cog-bb.y-ring,L/2-bb.z)))
  // Hub of the bottom bracket.
  parts.push(finish(new CylinderGeometry(.028,.028,.08,10).rotateZ(Math.PI/2).translate(...RIG.bottomBracket),paint,ENAMEL))
  return mergeGeometries(parts)
}

/** Mudguard arc over a wheel: angles from forward (0°) over the top (90°) to the back. */
function guard(axle:Vector3,from:number,to:number,color:number,f:number[]){
  const arc=(to-from)*Math.PI/180
  const g=new TorusGeometry(R+.025,.022,4,24,arc).rotateZ(from*Math.PI/180).scale(1,1,1.7).rotateY(Math.PI/2)
  g.translate(axle.x,axle.y,axle.z)
  return finish(g,color,f)
}

/** Steering assembly: fork, stem, swept-back bars, front guard, lamp, bell and basket. */
export function frontGeometry(style:BicycleStyle){
  const paint=style.paint,parts:BufferGeometry[]=[]
  const fork=paint
  for(const s of [-1,1]){
    parts.push(bent([[s*.045,R,-L/2-.005],[s*.047,R+.2,-L/2+.04],crown.clone().add(new Vector3(s*.04,0,.005)).toArray() as V],.011,fork,ENAMEL,8))
  }
  parts.push(box(crown.toArray() as V,[.11,.03,.05],fork,ENAMEL))
  parts.push(tube(crown,stemTop,.013,STEEL,CHROME))
  parts.push(tube(stemTop,[0,bar.y,bar.z],.013,STEEL,CHROME))
  const cy=bar.y,cz=bar.z
  for(const s of [-1,1]){
    parts.push(bent([[0,cy,cz],[s*.13,cy+.005,cz-.015],[s*.23,cy+.01,cz+.03],[s*.275,cy+.012,cz+.14]],.011,STEEL,CHROME,10))
    parts.push(tube([s*.268,cy+.012,cz+.12],[s*.29,cy+.012,cz+.24],.017,GRIP,LEATHER,8))
    // Brake levers.
    parts.push(tube([s*.2,cy+.02,cz+.04],[s*.26,cy-.005,cz+.12],.005,STEEL,CHROME,4))
  }
  // Bell on the left bar.
  parts.push(finish(new SphereGeometry(.028,10,6,0,Math.PI*2,0,Math.PI/2).translate(-.12,cy+.03,cz-.005),STEEL,CHROME))
  // Front guard and lamp on the crown.
  parts.push(guard(frontAxle,25,150,style.frame==='step'?paint:STEEL,style.frame==='step'?ENAMEL:CHROME))
  const lamp=crown.clone().add(new Vector3(0,.07,-.08))
  parts.push(finish(new CylinderGeometry(.032,.026,.06,12).rotateX(Math.PI/2).translate(lamp.x,lamp.y,lamp.z),STEEL,CHROME))
  parts.push(finish(new CylinderGeometry(.027,.027,.004,12).rotateX(Math.PI/2).translate(lamp.x,lamp.y,lamp.z-.032),0xf2ecd8,[.1,.15]))
  // The basket clears the guard's crown (R + 0.39 above the axle).
  if(style.basket)parts.push(...basket(style.basket,new Vector3(...RIG.basket.centre)))
  return mergeGeometries(parts)
}

/** Open basket in front of the bars: woven wicker bands or a black wire cage. */
function basket(kind:'wicker'|'wire',c:Vector3){
  const [w,h,d]=RIG.basket.size,parts:BufferGeometry[]=[]
  const at=(x:number,y:number,z:number):V=>[c.x+x,c.y+y,c.z+z]
  if(kind==='wicker'){
    const tones=[0xa77a45,0x8d6234]
    for(let i=0;i<6;i++){
      const y=-h/2+(i+.5)*h/6,t=tones[i%2]!
      parts.push(box(at(0,y,-d/2),[w,h/6+.002,.014],t,WICKER),box(at(0,y,d/2),[w,h/6+.002,.014],t,WICKER))
      parts.push(box(at(-w/2,y,0),[.014,h/6+.002,d],t,WICKER),box(at(w/2,y,0),[.014,h/6+.002,d],t,WICKER))
    }
    parts.push(box(at(0,-h/2,0),[w,.014,d],0x8d6234,WICKER))
    // Upright stakes the weave runs round.
    for(let i=1;i<8;i++)for(const s of [-1,1])parts.push(tube(at(-w/2+i*w/8,-h/2,s*(d/2+.008)),at(-w/2+i*w/8,h/2,s*(d/2+.008)),.0045,0x6a4522,WICKER,4))
    for(let i=1;i<6;i++)for(const s of [-1,1])parts.push(tube(at(s*(w/2+.008),-h/2,-d/2+i*d/6),at(s*(w/2+.008),h/2,-d/2+i*d/6),.0045,0x6a4522,WICKER,4))
    for(const s of [-1,1]){
      parts.push(tube(at(-w/2-.01,h/2,s*d/2),at(w/2+.01,h/2,s*d/2),.012,0x7b5329,WICKER,6))
      parts.push(tube(at(s*w/2,h/2,-d/2-.01),at(s*w/2,h/2,d/2+.01),.012,0x7b5329,WICKER,6))
    }
  }else{
    const black=0x161616,r=.0035
    for(const y of [-h/2,0,h/2])for(const s of [-1,1]){
      parts.push(tube(at(-w/2,y,s*d/2),at(w/2,y,s*d/2),y===h/2?.006:r,black,DARK,4))
      parts.push(tube(at(s*w/2,y,-d/2),at(s*w/2,y,d/2),y===h/2?.006:r,black,DARK,4))
    }
    for(let i=0;i<=8;i++){
      const x=-w/2+i*w/8
      for(const s of [-1,1])parts.push(tube(at(x,-h/2,s*d/2),at(x,h/2,s*d/2),r,black,DARK,3))
      parts.push(tube(at(x,-h/2,-d/2),at(x,-h/2,d/2),r,black,DARK,3))
    }
    for(let i=1;i<6;i++){
      const z=-d/2+i*d/6
      for(const s of [-1,1])parts.push(tube(at(s*w/2,-h/2,z),at(s*w/2,h/2,z),r,black,DARK,3))
    }
  }
  // Two struts down to the fork crown.
  for(const s of [-1,1])parts.push(tube(at(s*.08,-h/2,d/2-.02),crown.clone().add(new Vector3(s*.05,.02,-.02)),.005,0x161616,DARK,4))
  return parts
}

/** One material for every bicycle: vertex colour, per-vertex metalness and roughness. */
export function bicycleMaterial(){
  const m=new MeshStandardMaterial({vertexColors:true})
  const f=attribute('finish','vec2')
  m.metalnessNode=f.x
  m.roughnessNode=f.y
  return m
}

const _m=new Matrix4(),_q=new Quaternion()
function about(axis:Vector3,angle:number,pivot:Vector3){
  return new Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z)
    .multiply(new Matrix4().makeRotationFromQuaternion(_q.setFromAxisAngle(axis,angle)))
    .multiply(new Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z))
}
/** Local pose of the parts: steer right is positive, lean right is positive. */
export function poseMatrices(p:{lean:number,steer:number,crank:number,wheel:number}){
  const roll=new Matrix4().makeRotationZ(-p.lean)
  const steer=about(H,-p.steer,crown)
  const spin=(axle:Vector3)=>new Matrix4().makeTranslation(axle.x,axle.y,axle.z).multiply(new Matrix4().makeRotationX(-p.wheel))
  const bb=new Vector3(...RIG.bottomBracket)
  const crank=new Matrix4().makeTranslation(bb.x,bb.y,bb.z).multiply(new Matrix4().makeRotationX(-p.crank))
  const pedal=(side:1|-1)=>{
    // Spindle at the arm's end; the pedal stays level.
    const a=-p.crank,r=side>0?-RIG.crank:RIG.crank
    return new Matrix4().makeTranslation(side*RIG.pedalX,bb.y+r*Math.cos(a),bb.z+r*Math.sin(a))
  }
  return {
    frame:roll.clone(),
    front:roll.clone().multiply(steer),
    frontWheel:roll.clone().multiply(steer).multiply(spin(frontAxle)),
    rearWheel:roll.clone().multiply(spin(rearAxle)),
    crank:roll.clone().multiply(crank),
    pedalLeft:roll.clone().multiply(pedal(-1)),
    pedalRight:roll.clone().multiply(pedal(1)),
  }
}

/**
 * All parked bicycles of one plaza merged into one mesh: one draw, plus
 * its shadow. height(x, z) gives the paving under each bicycle.
 */
export function parkedBicyclesMesh(list:readonly ParkedBicycle[],height:(x:number,z:number)=>number,material=bicycleMaterial()){
  const wheel=wheelGeometry(),crank=crankGeometry(),pedal=pedalGeometry()
  const parts:BufferGeometry[]=[],ranges=new Map<string,[number,number]>()
  let count=0
  for(const b of list){
    const first=parts.length
    const style={frame:b.frame,paint:b.paint,basket:b.basket}
    const place=new Matrix4().makeTranslation(b.x,height(b.x,b.z),b.z).multiply(new Matrix4().makeRotationY(b.yaw))
    const m=poseMatrices(b)
    const add=(g:BufferGeometry,local:Matrix4)=>parts.push(g.clone().applyMatrix4(_m.copy(place).multiply(local)))
    add(frameGeometry(style),m.frame)
    add(frontGeometry(style),m.front)
    add(wheel,m.frontWheel)
    // The rear wheel of each bicycle sits at its own angle.
    add(wheel,m.rearWheel.multiply(new Matrix4().makeRotationX(b.wheel*.7+1)))
    add(crank,m.crank)
    add(pedal,m.pedalLeft)
    add(pedal,m.pedalRight)
    add(standGeometry(b.stand==='kickstand'),m.frame)
    const n=parts.slice(first).reduce((sum,g)=>sum+g.getAttribute('position').count,0)
    ranges.set(b.id,[count,n])
    count+=n
  }
  const mesh=new Mesh(mergeGeometries(parts),material)
  mesh.name='Parked bicycles'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.ranges=ranges
  return mesh
}

/**
 * Show or hide one parked bicycle in its plaza mesh, for the one being
 * ridden: its triangles collapse to a point and come back unchanged.
 */
export function showParked(mesh:Mesh,id:string,visible:boolean){
  const range=(mesh.userData.ranges as Map<string,[number,number]>|undefined)?.get(id)
  if(!range)return false
  const position=mesh.geometry.getAttribute('position') as Float32BufferAttribute
  const kept=(mesh.userData.kept??=new Map<string,Float32Array>()) as Map<string,Float32Array>
  const [start,n]=range,array=position.array as Float32Array
  if(!visible && !kept.has(id)){
    kept.set(id,array.slice(start*3,(start+n)*3))
    for(let i=start+1;i<start+n;i++)array.set(array.subarray(start*3,start*3+3),i*3)
  }else if(visible && kept.has(id)){
    array.set(kept.get(id)!,start*3)
    kept.delete(id)
  }else return true
  position.addUpdateRange(start*3,n*3)
  position.needsUpdate=true
  return true
}

/**
 * A rideable bicycle: one material, separate groups for the parts that
 * move. ANIM_09 drives it with pose().
 */
export function bicycleModel(style:BicycleStyle,material=bicycleMaterial()){
  const root=new Group()
  root.name='Bicycle'
  const mesh=(g:BufferGeometry,name:string)=>{
    const m=new Mesh(g,material)
    m.name=name
    m.castShadow=m.receiveShadow=true
    m.matrixAutoUpdate=false
    root.add(m)
    return m
  }
  const wheel=wheelGeometry(),pedal=pedalGeometry()
  const parts={
    frame:mesh(frameGeometry(style),'frame'),
    front:mesh(frontGeometry(style),'front'),
    frontWheel:mesh(wheel,'front wheel'),
    rearWheel:mesh(wheel,'rear wheel'),
    crank:mesh(crankGeometry(),'crank'),
    pedalLeft:mesh(pedal,'left pedal'),
    pedalRight:mesh(pedal,'right pedal'),
    stand:mesh(standGeometry(false),'kickstand'),
  }
  const standDown=standGeometry(true),standUp=parts.stand.geometry
  function pose(p:{lean:number,steer:number,crank:number,wheel:number,stand?:boolean}){
    const m=poseMatrices(p)
    for(const key of ['frame','front','frontWheel','rearWheel','crank','pedalLeft','pedalRight'] as const)parts[key].matrix.copy(m[key])
    parts.stand.matrix.copy(m.frame)
    parts.stand.geometry=p.stand?standDown:standUp
  }
  pose({lean:0,steer:0,crank:0,wheel:0})
  return {root,parts,pose}
}
