import {trimmer} from './paving/trim'
import {laneOffset,westGrade} from './elevations'
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardNodeMaterial, Object3D,
  PlaneGeometry, TorusGeometry, Vector3,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { diffuseColor, vec3 } from 'three/tsl'
import { fixtures } from './fixtureLight'
import { chair, diningSeats, cornerHeight, corners, cornerWrap, cornerWraps, panelWidth, gates, posts, brackets, shades, curb, lane, laneRamp, plantBeds, sidewalks, sidewalkHeight, streetLevel, tables } from './passageLayout'

// Drop triangles lying flat on the cobbles. They would share the road's face
// and flicker where a sidewalk ramps flush with the street (ENV_43).
function trimFlush(g:PlaneGeometry){
  const pos=g.getAttribute('position'),index=g.getIndex()!,keep:number[]=[]
  const flush=(i:number)=>Math.abs(pos.getY(i)-streetLevel-westGrade(pos.getX(i),pos.getZ(i)))<1e-5
  for(let t=0;t<index.count;t+=3){
    const tri=[index.getX(t),index.getX(t+1),index.getX(t+2)]
    if(!tri.every(flush))keep.push(...tri)
  }
  g.setIndex(keep)
  return g
}
/** Metres before the end of an inner sidewalk where its corner starts. */
const turn=2
const road=(x:number,z:number)=>streetLevel+westGrade(x,z)
/** Cut a fine grid exactly along its kerb (ENV_89). */
function trimmed(g:BufferGeometry,height:(x:number,z:number)=>number){
  const points=[...g.getAttribute('position').array],kept:number[]=[],from=g.getIndex()!
  const add=trimmer(points,kept,(x,z)=>height(x,z)-road(x,z),road)
  for(let t=0;t<from.count;t+=3)add([from.getX(t),from.getX(t+1),from.getX(t+2)])
  const whole=new BufferGeometry()
  whole.setAttribute('position',new Float32BufferAttribute(points,3))
  whole.setAttribute('uv',new Float32BufferAttribute(new Float32Array(points.length/3*2),2))
  whole.setIndex(kept)
  whole.computeVertexNormals()
  return whole
}
// A broad slab and a chamfer along the road. Keep the ramp stations identical
// to the ground solver, including the transition onto the higher lane paving.
export function sidewalkPaving(){
  // Outer walks turn each plaza corner with a rounded curb (ENV_43).
  const wraps=cornerWraps.map(w=>{
    const back=Math.abs(w.exit-w.x),step=.1
    const us=Math.ceil((back+w.width+.1)/step),deep=w.width+w.grow+.1,vs=Math.ceil(deep/step)
    const g=new PlaneGeometry(1,1,us,vs)
    const pos=g.getAttribute('position')
    for(let j=0;j<=vs;j++)for(let i=0;i<=us;i++){
      // Keep X increasing along each row so every face points up.
      const k=w.side>0?i:us-i
      const u=-back+k*(back+w.width+.1)/us,v=j*deep/vs
      const x=w.x+u*w.side,z=w.z+v
      pos.setXYZ(j*(us+1)+i,x,cornerWrap(x,z)??streetLevel+westGrade(x,z),z)
    }
    return trimmed(g,(x,z)=>cornerWrap(x,z)??road(x,z))
  })
  const returns=corners.map(({inner,join,start,end})=>{
    const g=new PlaneGeometry(1,1,1,2)
    const xs=[inner,join].sort((a,b)=>a-b)
    const zs=[start,end-curb,end]
    zs.forEach((z,j)=>xs.forEach((x,i)=>
      g.getAttribute('position').setXYZ(j*2+i,x,cornerHeight(end,z),z)))
    g.computeVertexNormals()
    return g
  })
  return mergeGeometries(sidewalks.map((walk):BufferGeometry=>{
    const {edge,wall,end}=walk
    const xs=[edge,edge+Math.sign(wall-edge)*curb,wall].sort((a,b)=>a-b)
    // San Francisco's sidewalks continue through the passage mouth (ENV_41).
    const mouth=walk.start<lane.rear?[walk.start,walk.start+1.25,lane.shops-laneRamp,lane.shops]:[]
    const zs=[...new Set([...mouth,lane.rear,lane.rear+laneRamp,lane.rear+1.2,...(-74<end-turn?[-74]:[]),...(walk.wrap?[end-1.25,end]:[end-turn])])].sort((a,b)=>a-b)
    const g=new PlaneGeometry(1,1,xs.length-1,zs.length-1)
    const pos=g.getAttribute('position')
    zs.forEach((z,j)=>xs.forEach((x,i)=>pos.setXYZ(j*xs.length+i,x,sidewalkHeight(walk,x,z),z)))
    g.computeVertexNormals()
    return walk.start<lane.rear?trimFlush(g):g
  }).concat(returns,wraps,sidewalks.filter(w=>!w.wrap).map(walk=>{
    const {edge,wall,end}=walk,columns=Math.ceil(Math.abs(wall-edge)/.1),rows=Math.round(turn/.1)
    const g=new PlaneGeometry(1,1,columns,rows),pos=g.getAttribute('position'),x0=Math.min(edge,wall),wide=Math.abs(wall-edge)
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const x=x0+wide*i/columns,z=end-turn+turn*j/rows
      pos.setXYZ(j*(columns+1)+i,x,sidewalkHeight(walk,x,z),z)
    }
    return trimmed(g,(x,z)=>sidewalkHeight(walk,x,z))
  })))
}

type Spot={x:number,z:number,angle:number,size?:number}
const tau=2*Math.PI
const iron=0x302b26
const brass=0xb68849

export function passageDining(){
  const root=new Group(),pose=new Object3D()
  const parts:BufferGeometry[]=[]
  function part(shape:BufferGeometry,x:number,y:number,z:number,tint:number){
    const g=shape.index?shape.toNonIndexed():shape
    g.deleteAttribute('uv')
    g.translate(x,y,z)
    const rgb=new Float32Array(g.getAttribute('position').count*3)
    const color=new Color(tint)
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(g)
  }
  function batch(name:string,spots:Spot[],both=false,bounce=0,glowing=false){
    const material=new MeshStandardNodeMaterial({
      vertexColors:true,roughness:.78,...(both?{side:DoubleSide}:{}),
    })
    if(bounce)material.emissiveNode=diffuseColor.rgb.mul(vec3(1,.48,.15)).mul(fixtures).mul(bounce)
    if(glowing)material.emissiveNode=vec3(2.7,1.27,.38).mul(fixtures)
    const mesh=new InstancedMesh(mergeGeometries(parts),material,spots.length)
    mesh.name=name
    spots.forEach(({x,z,angle,size=1},i)=>{
      pose.position.set(x,lane.level+westGrade(x,z),z)
      pose.rotation.set(0,angle,0)
      pose.scale.setScalar(size)
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
      const tint=Math.sin(x*19)
      mesh.setColorAt(i,new Color().setRGB(.92+.08*tint,.89+.1*tint,.84+.15*tint))
    })
    mesh.castShadow=!glowing
    mesh.receiveShadow=true
    root.add(mesh)
    parts.length=0
  }
  // Individual coping stones along the pitched curb with narrow mortar joints.
  for(const {edge,wall,end,start,through} of sidewalks){
    const side=Math.sign(wall-edge)
    const low=through?start+1.25:lane.rear+1.2
    const length=end-1.25-low,count=Math.round(length/.8)
    for(let i=0;i<count;i++){
      const z=end-1.25-(i+.5)*length/count
      part(new BoxGeometry(.195,.031,length/count-.009),
        edge+side*(curb+.094),.074-lane.level+westGrade(edge,z),z,[0xc3b6a3,0xafa597,0xbdb1a1][i%3]!)
    }
  }
  batch('Bordillos',[{x:0,z:0,angle:0}])
  // Dark forged iron with pairs of scrolls, spear tips and bronze collars.
  const forged=0x282725,accent=0xa17839
  for(const x of [-.45,-.15,.15,.45])part(new BoxGeometry(.044,3.3,.055),x,1.69,0,forged)
  for(let i=0;i<6;i++){
    const y=.16+i*.52
    part(new BoxGeometry(panelWidth,.046,.065),0,y,0,forged)
    for(const x of [-.3,0,.3])part(new TorusGeometry(.127,.017,5,18),x,y+.26,0,forged)
  }
  batch('Paños fijos',gates.map(g=>g.panel))
  const width=gates[0]!.width
  for(const y of [.22,.44,1.06,2.52,2.76])
    part(new BoxGeometry(width,.057,.08),0,y,0,forged)
  for(let i=0;i<=10;i++){
    const f=i/10,x=(f-.5)*width,h=2.97+.33*f*f
    const bar=i%5===0?.057:.029
    part(new BoxGeometry(bar,h-.14,bar),x,(h+.14)/2,0,forged)
    disc(h,.012,.055,.17,accent,x)
    disc(h-.105,.04,.04,.05,accent,x)
    if(i<10)for(const y of [.33,2.64])
      part(new TorusGeometry(.081,.013,5,14),x+width/20,y,0,forged)
    if(i%5===0)disc(1.06,.049,.049,.11,accent,x)
  }
  for(const x of [-width/4,width/4]){
    part(new TorusGeometry(.35,.019,6,28),x,1.8,0,forged)
    for(const s of [-1,1]){
      part(new TorusGeometry(.147,.015,6,16),x+s*.16,1.8,0,accent)
      part(new TorusGeometry(.168,.019,5,16),x,1.8+s*.524,0,forged)
    }
  }
  for(const y of [.43,1.06,2.66])disc(y,.067,.067,.23,forged,-width/2)
  batch('Rejas abiertas',[...gates,...gates.map(g=>g.fold)])
  part(new BoxGeometry(.25,3.48,.25),0,1.74,0,forged)
  for(const y of [.155,.49,3.18,3.44])
    part(new BoxGeometry(.38,y<.2?.31:.115,.38),0,y,0,forged)
  disc(3.56,.124,.18,.18,accent)
  part(new IcosahedronGeometry(.147,1),0,3.74,0,forged)
  disc(3.93,.006,.074,.18,accent)
  batch('Pilares de las rejas',gates.map(g=>({...g.hinge,angle:0})))

  function rod(a:Vector3,b:Vector3,r:number,tint:number,tip=r){
    const tube=new CylinderGeometry(tip,r,a.distanceTo(b),6)
    const mid=a.clone().lerp(b,.5)
    tube.applyQuaternion(pose.quaternion.setFromUnitVectors(new Vector3(0,1,0),b.clone().sub(a).normalize()))
    part(tube,mid.x,mid.y,mid.z,tint)
  }
  function disc(y:number,top:number,base:number,h:number,color:number,x=0,z=0){
    part(new CylinderGeometry(top,base,h,16),x,y,z,color)
  }

  // Fluted plinth and tapered post. Both lantern heads face across the
  // lane, so the pair remains legible from either end of the passage.
  part(new BoxGeometry(.44,.135,.44),0,.067,0,iron)
  for(const [y,r,b,h] of [[.19,.178,.21,.13],[.49,.127,.164,.48],[.79,.104,.159,.14],
    [1.94,.051,.093,2.2],[3.05,.092,.103,.19]] as const)disc(y,r,b,h,iron)
  for(const y of [.28,.71,.86,2.94])disc(y,y<1?.159:.103,y<1?.159:.103,.029,0x725538)
  for(let i=0;i<10;i++)disc(.49,.014,.018,.41,iron,.142*Math.sin(i*tau/10),.142*Math.cos(i*tau/10))
  batch('Faroles • bases',posts)
  part(new BoxGeometry(.1,.69,.24),.85,3.1,0,iron)
  part(new BoxGeometry(.92,.066,.081),.42,3.32,0,iron)
  rod(new Vector3(.82,2.84,0),new Vector3(0,3.32,0),.035,iron)
  batch('Faroles • ménsulas',brackets)

  const pairs=[...posts,...brackets]
  disc(3.31,.042,.068,.55,iron)
  disc(3.62,.012,.083,.17,brass)
  for(const sign of [-1,1]){
    const z=sign*.59
    part(new BoxGeometry(.062,.058,.61),0,3.27,z/2,iron)
    for(const [r,y,offset] of [[.182,3.248,.26],[.092,3.19,.504],[.081,3.4,.105]] as const)
      part(new TorusGeometry(r,.021,6,18).rotateY(Math.PI/2),0,y,sign*offset,iron)
    disc(3.425,.118,.043,.31,iron,0,z)
    disc(3.59,.157,.131,.052,iron,0,z)
    disc(4.128,.247,.252,.056,iron,0,z)
    disc(4.23,.064,.238,.165,iron,0,z)
    disc(4.366,.017,.063,.128,brass,0,z)
    for(let i=0;i<6;i++){
      const a=i*tau/6
      const point=(r:number,y:number)=>new Vector3(r*Math.sin(a),y,z+r*Math.cos(a))
      rod(point(.132,3.6),point(.214,4.11),.015,iron)
      rod(point(.185,4.185),point(.235,4.31),.017,iron,.004)
    }
  }
  batch('Faroles • forja',pairs)
  for(const sign of [-1,1])part(new CylinderGeometry(.21,.13,.5,6),0,3.856,.59*sign,0xffefce)
  batch('Faroles • vidrio',pairs,false,0,true)
  for(let i=0;i<4;i++){
    const a=i*tau/4+tau/8
    const x=.96*Math.sin(a),z=.96*Math.cos(a)
    disc(2.515,.034,.048,.195,iron,x,z)
  }
  batch('Sombrillas • casquillos',shades)
  for(let i=0;i<4;i++){
    const a=i*tau/4+tau/8
    part(new IcosahedronGeometry(.061,1).scale(1,1.26,1),.96*Math.sin(a),2.368,.96*Math.cos(a),0xffedbd)
  }
  batch('Sombrillas • bombillas',shades,false,0,true)

  // Slatted cedar tops, cast pedestal bases and bent iron cafe chairs.
  disc(.035,.19,.265,.07,iron)
  disc(.35,.047,.069,.63,iron)
  disc(.655,.19,.05,.09,iron)
  disc(.13,.074,.074,.022,brass)
  for(let i=-3;i<=3;i++)part(new BoxGeometry(.81,.055,.107),0,.73,i*.112,
    [0xa96536,0xb57641,0xc28751,0xaa6d38][(i+3)%4]!)
  for(const s of [-1,1]){
    const x=s*chair.offset
    disc(chair.top-.0325,.218,.206,.065,0xe6cfa2,x)
    disc(.407,.21,.196,.04,iron,x)
    for(const t of [-1,1]){
      const back=s*.937
      rod(new Vector3(x-s*.2,0,t*.183),new Vector3(x-s*.14,.412,t*.142),.016,iron)
      rod(new Vector3(back,0,t*.2),new Vector3(x+s*.15,.42,t*.147),.017,iron)
      rod(new Vector3(x+s*.15,.42,t*.147),new Vector3(back,.938,t*.19),.017,iron)
      part(new TorusGeometry(.088,.011,5,16).rotateY(Math.PI/2),s*.913,.745,t*.087,iron)
      disc(.95,.022,.022,.029,brass,back,t*.19)
    }
    for(const h of [.596,.9])part(new BoxGeometry(.036,.041,.385),s*(.824+h*.125),h,0,iron)
  }
  // Small ceramic bud vase and two settings.
  disc(.824,.041,.058,.136,0x637470,.22,.24)
  for(const s of [-1,1]){
    disc(.771,.109,.09,.02,0xeee4cd,s*.265,-s*.045)
    part(new BoxGeometry(.118,.014,.052),s*.25,.767,-s*.225,0xb6a785)
  }
  batch('Terrazas',tables,false,.48)

  // One batch for all occupied places, including the solo customer's side.
  // Rotate around the table centre, matching the asymmetric plate offsets.
  const cream=0xf6e9cd
  {
    const x=.25,z=.131
    disc(.766,.071,.064,.012,cream,x,z)
    disc(.812,.05,.035,.083,cream,x,z)
    disc(.855,.043,.043,.003,0x492512,x,z)
    part(new TorusGeometry(.024,.006,6,16),x+.053,.814,z,cream)
  }
  part(new IcosahedronGeometry(1,1).scale(.075,.033,.044),.26,.809,0,0xcd803a)
  part(new IcosahedronGeometry(.028,1),.273,.806,-.068,0xb7412a)
  part(new IcosahedronGeometry(.024,1),.222,.803,-.063,0x74933b)
  batch('Café y desayuno',diningSeats.map(({table,side})=>({
    x:table.x,z:table.z,angle:table.angle+(side<0?Math.PI:0),
  })),false,.5)

  // Eight cloth gores. Sag between ribs and gather the valance into
  // scallops. Separate seams and spokes remain visible from underneath.
  disc(1.91,.026,.034,2.3,0x644129)
  disc(2.34,.067,.052,.14,brass)
  disc(3.115,.042,.071,.18,0x744c2d)
  for(let i=0;i<8;i++){
    const theta=i*tau/8
    const point=(r:number,y:number)=>new Vector3(Math.sin(theta)*r,y,Math.cos(theta)*r)
    rod(point(0,3.019),point(1.415,2.459),.014,0x755338)
    rod(point(0,2.34),point(.78,2.71),.011,0x86623f)
    const g=new PlaneGeometry(1,1,8,6)
    const pos=g.getAttribute('position')
    for(let j=0;j<=6;j++)for(let k=0;k<=8;k++){
      const u=k/8,v=Math.min(1,j/5),wave=Math.sin(Math.PI*u)
      const r=1.43*v*(1-.065*wave)+.012*Math.sin(k*Math.PI/2)*v*v
      const a=theta+u*tau/8
      const y=3.095-.54*v-.075*wave*v-.064*Math.sin(v*Math.PI)-(j===6?.115+.077*wave:0)
      pos.setXYZ(j*9+k,r*Math.sin(a),y,r*Math.cos(a))
    }
    g.computeVertexNormals()
    part(g,0,0,0,i%2?0xf6e4be:0xffefd1)
  }
  batch('Sombrillas',shades,true,.36)

  // Flowering oleanders in stone beds and smaller terracotta pots.
  let seed=273
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const tall of [true,false]){
    const clay=tall?0xb4a492:0xb56540
    disc(.245,.54,.397,.49,clay)
    disc(.475,.59,.574,.106,tall?0xe2d7bd:0xcd8050)
    disc(.536,.51,.51,.02,0x46342b)
    disc(.112,.451,.45,.049,clay)
    for(let i=0;i<14;i++){
      const a=tau*(i*.382),r=.36+.5*random()
      const y=(tall?2.65:1.02)+random()*.94-r*.38
      const end=new Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
      const trunk=new Vector3(.19*Math.cos(a),tall?1.64:.82,.19*Math.sin(a))
      rod(new Vector3(.12*Math.sin(a),.5,.06),trunk,.034,0x624c32,.022)
      rod(trunk,end,.024,0x70573a,.009)
      for(let j=0;j<27;j++){
        const b=random()*tau
        const p=trunk.clone().lerp(end,.56+.53*random())
        const leaf=new IcosahedronGeometry(1).scale(.065,.224,.036).rotateX(.38+random()*1.66).rotateY(b)
        part(leaf,p.x+.158*Math.sin(b),p.y,p.z+.158*Math.cos(b),
          [0x30431e,0x617730,0x45612a,0x849345,0x354f21][j%5]!)
      }
      for(let j=0;j<14;j++){
        const b=j*2.4
        part(new IcosahedronGeometry(.035+random()*.035),end.x+.127*Math.sin(b),
          y+.14*random(),end.z+.117*Math.cos(b),[0xb72856,0xf47692,0xda3f63][j%3]!)
      }
    }
    batch(tall?'Adelfas':'Macetas',plantBeds.filter(p=>(p.z> -120)===tall)
      .map(p=>({...p,angle:p.x,size:.93+.066*Math.sin(p.x)})))
  }
  root.add(contactShadows())
  return root
}

// Soft occlusion at feet, pedestals and pots where the sun is hidden by the
// Cathedral. One transparent mesh, no new textures or dynamic shadow maps.
function contactShadows(){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  function patch(x:number,z:number,w:number,d:number,opacity:number){
    const start=positions.length/3
    positions.push(x,lane.level+laneOffset(x)+.006,z)
    colors.push(0,0,0,opacity)
    for(let i=0;i<16;i++){
      const a=i*tau/16
      positions.push(x+w*Math.sin(a),lane.level+laneOffset(x)+.006,z+d*Math.cos(a))
      colors.push(0,0,0,0)
      indices.push(start,start+i+1,start+(i+1)%16+1)
    }
  }
  for(const {x,z,angle,shade} of tables){
    patch(x,z,1.38,shade?1.12:.76,shade?.36:.23)
    patch(x,z,.46,.46,.6)
    for(const s of [-1,1]){
      patch(x+s*.71,z-s*.71*angle,.44,.39,.34)
      for(const t of [-1,1])for(const w of [.501,.937])
        patch(x+s*w+t*.19*angle,z+t*.19-s*w*angle,.11,.1,.55)
    }
  }
  for(const {x,z} of posts)patch(x,z,.55,.55,.7)
  for(const {x,z} of plantBeds)patch(x,z,.89,.89,.73)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,4))
  g.setIndex(indices)
  g.computeVertexNormals()
  return new Mesh(g,new MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true}))
}
