import {BoxGeometry, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, Shape, SphereGeometry, Vector2} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart} from '../broadleaf'
import {coursedStone,streetBatch} from '../streetFacade'
import {atriumLift} from '../elevations'
import {atriumEdge,precinct,gardenRails,naveX,naveStart,chapelZ,type DistrictBuilder,type Solid} from './contracts'

// The review link cannot change mission or encounter geometry.
export function portalMode(){
  if(typeof location==='undefined')return
  const q=new URLSearchParams(location.search),mode=q.get('portal')
  if(!q.has('campaign')&&!q.has('pilot')&&(mode==='study'||mode==='control'))return mode
}

// Provisional relief dimensions from the street photographs. Local offsets are
// measured from the portal at pavement level, positive Z towards Zela.
export const buildChurch:DistrictBuilder=({layout,stone})=>{
  const {portal,tower,fence}=layout.church
  const {east,north,divide,south}=precinct
  const X=portal.x,Z=portal.z,Y=layout.section(fence.z).street+.004+atriumLift
  // The fence stands at the top of the Zela flight (ENV_42).
  const left=divide-X,right=east-X,gate=atriumEdge-Z
  const group=new Group(),solids:Solid[]=[]
  let batch=streetBatch(true)
  let trim:BufferGeometry[]=[],metal:BufferGeometry[]=[]
  const lime=0xeee6d8,shadow=0xb7a993,brick=0xab7056,edge=0xd39772,iron=0x292929
  const sides=[-1,1],pi=Math.PI
  function block(x:number,y:number,z:number,w:number,h:number,d:number,c=lime){
    batch.box(x+X,y+Y,z+Z,0,1,w,h,d,c,'ashlar')
  }
  function solid(x:number,z:number,width:number,depth:number,h:number){
    solids.push({x:X+x,z:Z+z,width,depth,top:Y+h,yaw:0})
  }
  function part(g:BufferGeometry,x:number,y:number,z:number,c:number,parts=trim){
    parts.push(tintedPart(g,X+x,Y+y,Z+z,c))
  }
  function relief(shape:Shape,x:number,y:number,z:number,d:number,c:number){
    part(new ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:14}),x,y,z,c)
  }
  function arch(x:number,y:number,z:number,r:number,w:number,d:number,c:number,angle=pi){
    const a=new Shape()
    a.absarc(0,0,r+w,0,angle,false)
    a.absarc(0,0,r,angle,0,true)
    relief(a,x,y,z,d,c)
  }
  function lunette(x:number,y:number,z:number,r:number,c:number){
    const shape=new Shape()
    shape.absarc(0,0,r,0,pi,false)
    relief(shape,x,y,z,.04,c)
  }
  function pediment(x:number,y:number,w:number,h:number,z:number,t:number){
    for(const s of sides)part(new BoxGeometry(Math.hypot(w,h)+t*.4,t,t*2).rotateZ(-s*Math.atan2(h,w)),
      x+s*w/2,y+h/2,z,edge)
  }

  // Continuous apron uses the route's existing paving. Four 12 cm rises,
  // a shared landing and a 1:12.5 east ramp with guarded drops.
  const rise=.48,landing=3,run=6,tread=.6,split=5,outer=7.4
  block(0,rise/2,landing/2,outer*2,rise,landing,shadow)
  for(let i=1;i<4;i++){
    const h=rise*(1-i/4)
    block((split-outer)/2,h/2,landing+(i-.5)*tread,outer+split,h,tread,0xcabfac)
  }
  const ramp=new BoxGeometry(outer-split,rise,run)
  const pos=ramp.getAttribute('position')
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setY(i,-pos.getZ(i)*rise/run)
  ramp.computeVertexNormals()
  part(ramp,(outer+split)/2,rise/2,landing+run/2,shadow)
  function height(x:number,z:number){
    const u=x-X,v=z-Z
    // The side chapel's three steps rise from the garden-side platform.
    const out=chapel.face-u
    if(out>=0 && out<chapel.flight && Math.abs(v-chapel.v)<=chapel.width/2)
      return Y+chapel.step*(3-Math.floor(out/chapel.going))
    if(u<left||u>right||v<0||v>=gate)return
    if(Math.abs(u)>outer)return Y
    if(v<=landing)return Y+rise
    const d=v-landing
    return Y+rise*Math.max(0,u>=split?1-d/run:(3-Math.floor(d/tread))/4)
  }
  for(const [u,start,end] of [[-outer,0,landing+3*tread],[outer,0,landing+run],[split,landing,landing+run]] as const){
    solid(u,(start+end)/2,.1,end-start,1.5)
    const count=Math.ceil((end-start)/.8)
    for(let i=0;i<=count;i++){
      const v=start+(end-start)*i/count
      block(u,.68,v,.065,1.36,.065,iron)
    }
    for(const h of [.76,1.36])block(u,h,(start+end)/2,.07,.065,end-start,iron)
  }
  for(const [a,b] of [[left,fence.x-X-fence.width/2],[fence.x-X+fence.width/2,right]] as const){
    solid((a+b)/2,gate,b-a,.16,1.7)
    for(const h of [.23,1.28,1.42])block((a+b)/2,h,gate,b-a,.048,.075,iron)
    const n=Math.ceil((b-a)/.19)
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*(b-a)/n,w=i%10===0?.083:.035
      block(u,.77,gate,w,1.54,w,iron)
      part(new CylinderGeometry(.006,.055,.16,4),u,1.62,gate,iron,metal)
    }
  }

  // The garden rail runs the whole side, with a gate before the chapel.
  for(const rail of gardenRails){
    const sideZ=rail.z-Z
    solid(left,sideZ,rail.width,rail.depth,1.7)
    for(const h of [.23,1.28,1.42])block(left,h,sideZ,.075,.048,rail.depth,iron)
    const n=Math.ceil(rail.depth/.5)
    for(let i=0;i<=n;i++){
      const v=sideZ-rail.depth/2+i*rail.depth/n,end=i===0||i===n
      block(left,end?.85:.77,v,end?.1:.04,end?1.7:1.54,end?.1:.04,iron)
      part(new CylinderGeometry(.006,.055,.16,4),left,1.62,v,iron,metal)
    }
  }

  // The nave's west elevation on the garden side (ENV_45): ashlar on a
  // plinth, two stepped buttresses, small deep windows high in the wall
  // and the side chapel's frontispiece with its own short stair.
  const naveU=naveX-X,top=12.4,back=7.2
  const vN=precinct.north-1-Z,vS=naveStart-Z+.2,nave=(vN+vS)/2,length=vS-vN
  block((naveU+back)/2,(top-.3)/2,nave,back-naveU,top+.3,length)
  solid((naveU+back)/2,nave,back-naveU,length,top)
  block(naveU-.1,.29,nave,.2,.58,length,shadow)
  block(naveU-.12,top-.42,nave,.24,.16,length,shadow)
  block(naveU-.2,top-.2,nave,.4,.28,length)
  for(const v of [-16.1,-25.9]){
    for(const [w,d,h] of [[1.9,1.25,9.6],[1.7,.8,top+.5]] as const)block(naveU-d/2,h/2,v,d,h,w)
    part(new BoxGeometry(1.3,.24,1.95).rotateZ(.62),naveU-.62,9.7,v,shadow)
    solid(naveU-.62,v,1.25,1.9,top)
  }
  function sidePart(shape:Shape,v:number,y:number,u:number,d:number,c:number){
    part(new ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:14}).rotateY(-pi/2),u,y,v,c)
  }
  function sideArch(v:number,y:number,u:number,r:number,w:number,d:number,c:number){
    const a=new Shape()
    a.absarc(0,0,r+w,0,pi,false)
    a.absarc(0,0,r,pi,0,true)
    sidePart(a,v,y,u,d,c)
  }
  function sideWindow(v:number,y:number,w:number,h:number){
    block(naveU-.02,y,v,.06,h,w,0x2a2522)
    block(naveU-.09,y,v,.12,h+.36,w+.36,shadow)
    block(naveU-.02,y,v,.1,h-.12,w-.12,0x2a2522)
    for(let i=-1;i<=1;i++)block(naveU-.16,y,v+i*w/4,.03,h,.03,iron)
    block(naveU-.18,y-h/2-.2,v,.3,.14,w+.5)
  }
  for(const v of [-14.2,-28.4])sideWindow(v,9.2,1.05,1.2)
  // The tower base's own garden face: plinth and one deep window.
  block(left-.1,.29,-6.42,.2,.58,12)
  block(left-.12,13.18,-6.42,.24,.16,12,shadow)
  block(left+.02,9.6,-7.4,.06,1.3,1.1,0x2a2522)
  block(left-.07,9.6,-7.4,.12,1.66,1.46,shadow)
  for(let i=-1;i<=1;i++)block(left-.14,9.6,-7.4+i*.27,.03,1.3,.03,iron)
  block(left-.16,8.75,-7.4,.3,.14,1.6)
  const chapel={v:chapelZ-Z,face:naveU-.42,width:3.3,step:.15,going:.32,flight:.96}
  const cv=chapel.v,sill=3*chapel.step
  sideWindow(cv,10.1,.95,1.05)
  // Frontispiece: a shallow slab with paired pilasters, entablature,
  // a niche with its figure, and a coped gable.
  block(naveU-.21,3.9,cv,.42,7.8,5.3)
  const cr=1.08,lintel=sill+3.1
  const door=new Shape()
  door.moveTo(-cr,0)
  door.lineTo(cr,0)
  door.absarc(0,lintel-sill,cr,0,pi,false)
  door.closePath()
  sidePart(door,cv,sill,naveU-.36,.08,0x6e4526)
  for(const k of [-1,1]){
    block(naveU-.43,sill+(lintel-sill)/2,cv+k*cr/2,.05,lintel-sill-.1,cr-.08,0x7b4f2a)
    for(let j=0;j<4;j++)block(naveU-.47,sill+.5+j*.8,cv+k*cr/2,.04,.06,cr-.25,iron)
    for(const p of [1.55,2.05])block(naveU-.5,sill+(lintel-sill)/2,cv+k*p,.34,lintel-sill,.32,lime)
    block(naveU-.52,lintel+.05,cv+k*1.8,.4,.18,.75,lime)
  }
  sideArch(cv,lintel,naveU-.42,cr,.28,.12,lime)
  block(naveU-.5,lintel+1.5,cv,.4,.2,4.6,lime)
  block(naveU-.56,lintel+1.7,cv,.48,.14,4.8,shadow)
  block(naveU-.47,lintel+2.5,cv,.12,1.25,.8,0x8f8576)
  sideArch(cv,lintel+3.1,naveU-.47,.4,.12,.16,lime)
  for(const k of [-1,1])block(naveU-.5,lintel+2.5,cv+k*.48,.22,1.3,.16,lime)
  part(new CylinderGeometry(.13,.18,.95,8),naveU-.62,lintel+2.48,cv,0xcfc7b8)
  part(new SphereGeometry(.12,8,6),naveU-.62,lintel+3.07,cv,0xcfc7b8)
  for(const k of [-1,1])part(new BoxGeometry(.22,.16,2.7).rotateX(k*.42),naveU-.42,7.85+.52,cv+k*1.2,shadow)
  solid(naveU-.25,cv,.5,5.3,7.8)
  // Three steps, lowest the longest, held between low parapets.
  for(let k=1;k<=3;k++){
    const out=chapel.flight-(k-1)*chapel.going
    block(chapel.face-out/2,k*chapel.step/2,cv,out,k*chapel.step,chapel.width,0xbdb2a2)
  }
  for(const k of [-1,1]){
    block(chapel.face-chapel.flight/2,.33,cv+k*(chapel.width/2+.13),chapel.flight,.66,.26,shadow)
    solid(chapel.face-chapel.flight/2,cv+k*(chapel.width/2+.13),chapel.flight,.26,.66)
  }

  // Seal both returns. Keep the entire park edge south of the tower open.
  // The east return still reaches Zela's building line beside the flight.
  for(const [u,start,end,h] of [[right+.5,0,south-Z,8]] as const){
    block(u,h/2,(start+end)/2,1,h,end-start)
    solid(u,(start+end)/2,1,end-start,h)
  }
  const annex=8.2
  block((annex+left)/2,6.8,-6.42,annex-left,13.6,12)
  block((right+annex)/2,6.1,-5,right-annex,12.2,10)
  solid((left+right)/2,-6,right-left,12,12.2)
  block((right+annex)/2,12.12,-.3,right-annex,.32,1,shadow)
  const sideDoor=(right+annex)/2
  block(sideDoor,2,.05,2.6,4,.12,0x30231f)
  for(const s of sides)block(sideDoor+s*1.5,2,.14,.4,4,.35,shadow)
  lunette(sideDoor,4,.07,1.3,0x30231f)
  solid(sideDoor,.15,3.4,.3,5.7)
  arch(sideDoor,4,0,1.3,.4,.32,shadow)
  pediment(sideDoor,5.9,2.1,.94,.22,.19)

  // Three shallow scallops with warm coping. Overlap the wall at the bed.
  for(const [u,w,h] of [[-4.1,1.56,.6],[0,2.56,2.1],[4.1,1.56,.6]] as const){
    const curve=new Shape()
    curve.moveTo(-w,0)
    curve.quadraticCurveTo(0,2*h,w,0)
    curve.lineTo(w,-.22)
    curve.lineTo(-w,-.22)
    relief(curve,u,13.6,-2.4,2.03,lime)
    for(let i=-8;i<8;i++){
      const f=(i+.5)/8,dy=-2*h*f/8
      part(new BoxGeometry(Math.hypot(w/8,dy)+.024,.18,.52).rotateZ(Math.atan2(dy,w/8)),
        u+w*f,13.6+h*(1-f*f),-.36,brick)
    }
  }
  block(-.2,13.56,-.49,16.55,.16,.44,brick)
  part(new CylinderGeometry(.46,.46,.18,32).rotateX(pi/2),0,12.88,-.31,0x241f21,metal)
  arch(0,12.88,-.45,.46,.17,.32,brick,2*pi)
  for(let i=0;i<4;i++)arch(.44*Math.cos(i*pi/2),12.88+.44*Math.sin(i*pi/2),-.43,.37,.085,.19,edge,2*pi)
  for(const s of sides){
    const u=s*3.38
    block(u,10,-.39,1.93,2.55,.1,0x24232a)
    for(const k of sides)block(u+k*1.04,10,-.26,.21,2.66,.42,brick)
    for(const y of [8.65,11.34]){
      block(u,y,-.19,2.54,.2,.54,brick)
      block(u,y+.13,-.16,2.68,.072,.58,edge)
    }
    for(let i=-4;i<=4;i++)block(u+i*.2,10,-.16,.04,2.5,.05,iron)
    for(const y of [9.2,10,10.8])block(u,y,-.125,1.91,.05,.05,iron)
    pediment(u,11.5,1.16,.55,-.12,.11)
  }

  // Recessed double leaves under a round arch. Carry the shared plaza
  // joinery shader through the raised panels, straps and individual planks.
  const r=1.62,spring=rise+portal.height-r
  // Keep the backing 2 cm behind the jambs and arch to avoid coplanar stone faces.
  const backingRadius=r+.02,backingWidth=4.86-backingRadius
  const head=new Shape()
  head.moveTo(-backingRadius,0)
  head.absarc(0,0,backingRadius,pi,0,true)
  head.lineTo(backingRadius,6.7-spring)
  head.lineTo(-backingRadius,6.7-spring)
  relief(head,0,spring,-.4,.57,brick)
  // Separate only the pieces that can be replaced. Ordinary play keeps three batches.
  const original=portalMode()?{batch,trim,metal}:undefined
  if(original){batch=streetBatch(true);trim=[];metal=[]}
  for(let i=-8;i<8;i++){
    const x=(i+.5)*r/8,h=spring+Math.sqrt(r*r-x*x)-rise+.035
    block(x,rise+h/2,-.32,r/8-.006,h,.16,i%3?0x67402c:0x563e30)
  }
  for(const s of sides){
    for(const d of [.42,1.18])for(let j=0;j<4;j++)
      batch.raised(X+s*d,Y+rise+.36+j*.69,Z-.234,0,1,.63,.53,0x67402c,0)
    for(let j=0;j<7;j++){
      const y=rise+.13+j*.66,w=Math.sqrt(r*r-Math.max(0,y-spring)**2)-.06
      block(s*(w/2+.016),y,-.16,w,.06,.045,iron)
      for(let k=0;k<5;k++)part(new SphereGeometry(.049,7,4),s*w*(k+.5)/5,y,-.125,0xa17b4b,metal)
    }
    arch(s*.27,2,-.105,.085,.027,.04,iron,2*pi)
  }
  block(0,rise+portal.height/2,-.19,.045,portal.height,.09,iron)
  for(const [offset,w,d,c] of [[0,.09,.66,edge],[.09,.22,.59,0x8c4d38],[.31,.07,.73,edge]] as const){
    arch(0,spring,-.31,r+offset,w,d,c)
    for(const s of sides)block(s*(r+offset+w/2),spring/2,-.31+d/2,w,spring,d,c)
  }
  const control=original?{batch,trim,metal}:undefined
  if(original){batch=original.batch;trim=original.trim;metal=original.metal}
  for(const s of sides){
    block(s*(backingRadius+backingWidth/2),3.35,-.1,backingWidth,6.7,.57,brick)
    const niche=s*3.29
    block(niche,2.45,.2,1.17,2.54,.05,0x704538)
    lunette(niche,3.72,.185,.585,0x704538)
    arch(niche,3.72,.19,.585,.128,.2,edge)
    for(const k of sides)block(niche+k*.65,2.45,.29,.12,2.54,.2,edge)
    block(niche,1.13,.31,1.56,.16,.32,edge)
    pediment(niche,4.56,.86,.49,.32,.09)
    for(const col of [2.25,4.49,4.95]){
      const x=col*s
      block(x,3.31,.34,.38,5.66,.44,0xa36549)
      for(const k of sides)block(x+.17*k,3.45,.56,.07,5,.065,edge)
      for(const [y,w,h] of [[.78,.61,.6],[1.12,.58,.12],[1.24,.48,.12],[5.86,.48,.1],
        [6.03,.58,.18],[6.19,.69,.14]] as const)block(x,y,.37,w,h,w,edge)
      solid(x,.35,.6,.7,6.3)
    }
    solid(s*3.35,.19,3.46,.38,6.7)
  }
  for(const [y,w,h,c] of [[6.34,10.55,.16,edge],[6.6,10.37,.36,brick],[6.85,10.74,.14,edge],
    [7,10.96,.16,brick]] as const)block(0,y,.24,w,h,.96,c)
  pediment(0,7.07,3.26,2,.1,.2)
  pediment(0,7.1,2.93,1.76,.09,.08)

  // Belfry with a clear opening through both faces, a suspended bronze
  // bell and a shallow cap. Preserve the mapped height at the cross tip.
  const tx=tower.x-X,tz=tower.z-Z,cap=tower.height-4.45
  const deck=13.76,base=cap-2.56
  block(tx,deck/2,(tz-3.34)/2,6.68,deck,3.34-tz)
  for(const y of [10.54,deck]){
    block(tx,y,-.18,6.93,.21,.65,shadow)
    block(tx,y+.14,-.18,7.1,.1,.78)
  }
  for(const s of sides)block(tx+s*2.36,(deck+cap)/2,tz,1.96,cap-deck,6.68)
  const span=new Shape()
  span.moveTo(-1.38,0)
  span.absarc(0,0,1.38,pi,0,true)
  span.lineTo(1.38,cap-base)
  span.lineTo(-1.38,cap-base)
  relief(span,tx,base,tz-3.34,6.68,lime)
  arch(tx,base,tz+3.33,1.38,.42,.15,shadow)
  for(const h of [deck,cap]){
    block(tx,h-.25,tz,6.94,.24,6.94,shadow)
    block(tx,h,tz,7.26,.27,7.26)
  }
  for(let i=-6;i<=6;i++)block(tx+i*.21,deck+.55,tz+3.23,.04,1,.05,iron)
  block(tx,deck+1.05,tz+3.23,2.76,.06,.08,iron)
  const bellZ=tz+2.15
  block(tx,base-.24,bellZ,3,.24,.35,0x30231f)
  block(tx,base-.56,bellZ,.18,.6,.18,iron)
  const profile=[[.92,0],[.91,.12],[.79,.16],[.62,.52],[.48,1.42],[.33,1.55],[0,1.59]]
  part(new LatheGeometry(profile.map(([a,b])=>new Vector2(a,b)),32),tx,base-2.33,bellZ,0x594b36,metal)
  part(new SphereGeometry(.16,12,8),tx,base-2.43,bellZ,iron,metal)
  block(tx,base-1.66,bellZ,.08,1.56,.08,iron)
  const crown=tz+.72
  block(tx,cap+.36,tz,6.57,.6,6.57,shadow)
  part(new SphereGeometry(2.8,32,12,0,2*pi,0,pi/2).scale(1,.78,1),tx,cap+.56,crown,shadow)
  block(tx,cap+3.55,crown,.105,1.8,.105,iron)
  block(tx,cap+3.87,crown,1.04,.086,.09,iron)
  for(const s of sides)block(tx+s*.44,cap+3.87,crown,.055,.26,.07,iron)

  const source=stone.clone()
  source.vertexColors=true
  const surfaces=[batch.mesh(coursedStone(source)),new Mesh(mergeGeometries(trim),source),
    new Mesh(mergeGeometries(metal),new MeshStandardMaterial({vertexColors:true,roughness:.72}))]
  for(const mesh of surfaces){
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  if(control){
    const door=new Group()
    door.name='SanFranciscoDoor'
    door.userData.threshold=[X,Y+rise,Z]
    door.add(control.batch.mesh(surfaces[0]!.material),
      new Mesh(mergeGeometries(control.trim),source),
      new Mesh(mergeGeometries(control.metal),surfaces[2]!.material))
    for(const child of door.children)child.castShadow=child.receiveShadow=true
    group.add(door)
  }
  return {group,solids,height}
}
