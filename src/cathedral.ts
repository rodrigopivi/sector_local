import {cathedralLift,cornerPedestal} from './elevations'
import { towerPools } from './fixtureLight'
import { cutBlock, weathered } from './stone'
import { buildNave } from './nave'
import {
  BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, MathUtils, Mesh, MeshStandardMaterial, Shape, SphereGeometry,
  TorusGeometry, Vector3, type BufferGeometry, type Camera,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// X runs along the measured front, +Z toward the square. Heights are visual estimates.
// The model stands on the platform, cathedralLift above the plaza.
const drop=cathedralLift+.05
export function cathedral(length:number, spacing:number,stone:MeshStandardMaterial) {
  const root=new Group()
  root.name='Basílica Catedral de Arequipa'
  const plain=new MeshStandardMaterial({roughness:.76})
  const fine=plain.clone()
  fine.transparent=true
  fine.depthWrite=false
  const limestone=0xe8e6e2, white=0xfffefa, grey=0xbcb9b3
  const iron=0x242c30, dark=0x1d1c1a, timber=0x633722, copper=0x88aea4
  const sides=[-1,1]
  const batches=new Map<MeshStandardMaterial,BufferGeometry[]>()
  let pivotX=0,pivotZ=0,turn=0
  function add(source:BufferGeometry,color:number,x:number,y:number,z:number,mat=stone) {
    const g=source.index?source.toNonIndexed():source
    g.translate(x,y,z)
    const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),uv=g.getAttribute('uv')
    const tint=new Color(color)
    const phase=Math.sin(x*7.19+y*8.33+z*1.84)
    if(mat===stone) tint.multiplyScalar(.937+.063*phase)
    const rgb=new Float32Array(pos.count*3)
    for(let i=0;i<pos.count;i++){
      const nx=norm.getX(i), ny=norm.getY(i), nz=norm.getZ(i)
      const u=Math.abs(nx)>Math.abs(nz)?-pos.getZ(i)*Math.sign(nx):pos.getX(i)*Math.sign(nz)
      if(Math.abs(ny)>.8) uv.setXY(i,pos.getX(i),-pos.getZ(i))
      else uv.setXY(i,u+phase,pos.getY(i)+phase*.613)
      tint.toArray(rgb,i*3)
    }
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    g.rotateY(turn).translate(pivotX,0,pivotZ)
    if(!batches.has(mat)) batches.set(mat,[])
    batches.get(mat)!.push(g)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color=limestone,mat=stone,angle=0) {
    add(new BoxGeometry(w,h,d).rotateZ(angle),color,x,y,z,mat)
  }
  function shaft(x:number,y:number,z:number,r:number,h:number,color=white,segments=16,sharedBase=false) {
    add(new CylinderGeometry(.89*r,r,h,segments),color,x,y,z)
    for(const sign of sides) {
      const end=y+sign*h/2
      for(const [offset,scale] of [[0,1.21],[.14,1.36]] as const)
        add(new CylinderGeometry(r*scale,r*scale,.15,segments),color,x,end+sign*offset,z)
      if(sign>0 || !sharedBase)box(x,end+sign*.33,z,2.85*r,.23,2.85*r)
    }
  }
  // Carved leaves flare out from a dark neck ring below the abacus.
  function capital(x:number,y:number,z:number,r:number){
    add(new CylinderGeometry(1.08*r,.92*r,.9*r,12),grey,x,y-.25*r,z)
    for(const dy of [-.73,.12])
      add(new CylinderGeometry(1.13*r,1.13*r,.105*r,16),white,x,y+dy*r,z)
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5
      const leaf=new SphereGeometry(1,5,4).scale(.205*r,.56*r,.165*r)
        .rotateX(.38).rotateY(a)
      add(leaf,j%2?limestone:white,x+Math.sin(a)*r,y-.3*r,z+Math.cos(a)*r)
    }
    for(const side of sides){
      add(new TorusGeometry(r*.29,r*.09,5,12),white,x+side*.93*r,y,z+1.07*r)
      add(new SphereGeometry(.15*r,6,4),grey,x+side*.93*r,y,z+1.09*r)
    }
  }
  function disc(x:number,y:number,z:number,r:number,color:number,aspect=1) {
    add(new CylinderGeometry(r,r,.11,32).rotateX(Math.PI/2).scale(1,aspect,1),color,x,y,z,plain)
    add(new TorusGeometry(r+.05,.095,6,32).scale(1,aspect,1),white,x,y,z+.035)
  }
  function arch(x:number,y:number,z:number,r:number,rim:number,depth:number) {
    const outline=new Shape()
    outline.absarc(0,0,r,0,Math.PI,false)
    outline.absarc(0,0,r+rim,Math.PI,0,true)
    outline.closePath()
    add(new ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:20}),white,x,y,z)
  }
  function pediment(x:number,y:number,z:number,w:number) {
    const shape=new Shape()
    shape.moveTo(-w/2,0);shape.lineTo(0,w*.18);shape.lineTo(w/2,0);shape.closePath()
    add(new ExtrudeGeometry(shape,{depth:.26,bevelEnabled:false}),grey,x,y,z)
    box(x,y,z+.12,w+.25,.19,.55,white)
    box(x,y-.19,z+.09,w+.04,.09,.42,grey)
    for(const s of sides){
      box(x+s*w/4,y+w*.09,z+.26,w*.55,.18,.58,white,stone,-s*.346)
      box(x+s*w*.209,y+w*.075,z+.31,w*.435,.07,.17,limestone,stone,-s*.346)
    }
    const bays=Math.floor(w/.31)
    for(let i=0;i<bays;i++)box(x+w*((i+.5)/bays-.5),y-.27,z+.32,.135,.19,.23,white,fine)
    disc(x,y+w*.076,z+.29,w*.032,grey,.86)
  }
  function cornice(x:number,y:number,z:number,w:number,depth:number) {
    for(const [dy,extra,h,col] of [[-.36,0,.25,grey],[-.12,.23,.18,white],[.12,.39,.21,limestone],[.32,.62,.14,white]] as const)
      box(x,y+dy,z,w+extra,h,depth+extra,col)
  }

  root.add(buildNave())
  box(0,19.35,-12.3,length,.5,24.6,grey)
  box(0,9.8,-24.4,length,19.6,.4,grey)
  for(const sign of sides) box(sign*(length/2-.2),9.8,-12.3,.4,19.6,24.6,grey)
  const width=length/64
  // Clip both the backing and the staggered courses to the portal reveals.
  for(const sign of sides) {
    for(const [lo,hi,base] of [[0,2.41,6.63],[2.41,35.98,0],[35.98,40.02,5.26],[40.02,length/2,0]] as const){
      box(sign*(lo+hi)/2,(19.6+base)/2,-.42,hi-lo,19.6-base,.24,grey)
      // Recess the mortar 7 mm behind the face instead of leaving deep black slots.
      box(sign*(lo+hi)/2,(19.6+base)/2,-.15,hi-lo,19.6-base,.316,0xb4aaa0)
      for(let row=0;row<33;row++) {
        const bottom=Math.max(base,row*.59),top=row*.59+.577
        if(top<=bottom)continue
        for(let i=0;i<=32;i++){
          const edge=(i-row%2*.5)*width
          const a=Math.max(lo,edge),b=Math.min(hi,edge+width)
          if(b-a>.015){
            const x=sign*(a+b)/2
            const worn=.005+.002*Math.sin(x*2.53+row*7.2)
            add(cutBlock(b-a-.012,top-bottom,.33,worn),limestone,x,(bottom+top)/2,-.15)
          }
        }
      }
    }
  }
  // Break the projecting plinth at the three door jambs.
  for(const s of sides) {
    for(const [lo,hi] of [[3,35.4],[40.6,length/2]] as const){
      const x=s*(lo+hi)/2
      box(x,.58,.03,hi-lo,1.16,.6,grey)
      cornice(x,1.3,.12,hi-lo-.4,.88)
    }
  }
  for(const y of [10,18.6,19.65])cornice(0,y,.12,length,.88)
  for(let i=-91;i<=91;i++) box(i*.5,18.06,.44,.22,.32,.39,0xcfc8b8,fine)
  for(const s of sides) {
    for(const a of [3.95,5.33,9.68,14.55,15.92,21.4,32.5,34,42.8,44.65]){
      const x=s*a
      shaft(x,5.61,.62,.53,7.65)
      shaft(x,14.28,.6,.48,6.92)
      capital(x,9.21,.62,.53)
      capital(x,17.56,.6,.48)
      for(const y of [9.21,17.53]) {
        for(const b of sides) {
          box(x+b*.22,y-.1,1.14,.13,.49,.13,0xe2d9c5,fine,b*.55)
        }
      }
      box(x,1.08,.6,1.37,1.78,1.45,grey)
      if([5.33,15.92,44.65].includes(a)) {
        box(x,20.42,.1,.68,.85,.68)
        add(new SphereGeometry(.38,10,8),white,x,20.98,.1)
        add(new CylinderGeometry(.04,.22,.76,8),white,x,21.48,.1)
      }
    }
  }
  for(const x of [-38,-18.6,-12,-7.55,0,7.55,12,18.6,38]){
    const w=x===0?2.55:1.75
    box(x,13,.09,w,4.58,.23,dark,plain)
    for(const s of sides){
      box(x+s*(w/2+.2),13,.37,.38,4.85,.62,white)
      box(x+s*(w/2+.015),13,.48,.095,4.48,.56,grey)
      box(x+s*(w/2+.38),13,.64,.11,4.69,.17,limestone)
      box(x+s*(w/2+.2),15.19,.61,.56,.15,.41,white)
    }
    for(const y of [11.18,13.54,14.88])box(x,y,.28,w,.062,.09,iron,plain)
    for(const y of [10.69,15.44])box(x,y,.39,w+1.07,.34,.8)
    for(let j=-3;j<=3;j++) box(x+j*w/8,13,.26,.039,4.4,.07,0x887b67,fine)
    pediment(x,15.94,.25,w+1.7)
  }
  pediment(0,19.74,.51,12.8)
  for(const x of [-38,0,38]) {
    const r=x===0?2.41:2.02, spring=x===0?6.63:5.26
    for(let j=0;j<3;j++){
      // Overlap the bedding so the rounded noses leave no daylight between steps.
      add(cutBlock(r*2+1.78-.2*j,.139,2.25-.48*j,.008,true),grey,x,.128+.115*j,1.19-.24*j)
    }
    box(x,.266,0,2*r,.32,.4,grey)
    const fan=new Shape()
    fan.absarc(0,0,r,0,Math.PI,false)
    fan.closePath()
    add(new ExtrudeGeometry(fan,{depth:.23,bevelEnabled:false}),dark,x,spring,.03,plain)
    arch(x,spring,.14,r,.48,.5)
    arch(x,spring,.61,r,.09,.17)
    arch(x,spring,.58,r+.41,.16,.23)
    arch(x,spring,.28,r*.54,.044,.07)
    for(let j=0;j<17;j++){
      const angle=(j+.5)*Math.PI/17
      const block=new Shape()
      const inner=r+.11,outer=r+(j===8?.76:.395)
      block.absarc(0,0,inner,angle-.089,angle+.089,false)
      block.absarc(0,0,outer,angle+.089,angle-.089,true)
      block.closePath()
      add(new ExtrudeGeometry(block,{depth:j===8?.34:.14,bevelEnabled:false,curveSegments:2}),
        j%3?limestone:white,x,spring,.625)
    }
    for(const s of sides){
      const jamb=x+s*(r+.29)
      box(jamb,spring/2,.57,.51,spring,.48)
      box(jamb+s*.21,spring/2,.79,.092,spring,.15,white)
      box(jamb-s*.19,spring/2,.77,.095,spring,.13,grey)
      for(const dy of [-.24,-.09,.09])box(jamb,spring+dy,.61,.82,.088,.73,white)
      box(jamb,.71,.51,.74,.69,.87,grey)
    }
    for(const s of sides){
      box(x+s*(r+.24),spring/2,.42,.48,spring,.62,white)
      box(x+s*(r+.24),spring,.51,.76,.25,.8)
      const leaf=x+s*(r-.1)
      box(leaf,spring/2,-r/2,.18,spring,r,timber,plain)
      for(let j=0;j<3;j++) {
        const y=(j+.5)*spring/3
        box(leaf-s*.1,y,-r/2,.1,spring/3-.24,r-.22,0x472819,plain)
        box(leaf-s*.16,y,-r/2,.07,spring/3-.5,r-.46,timber,plain)
      }
      box(leaf-s*.2,1.55,.17-r,.13,.54,.07,iron,plain)
      add(new TorusGeometry(.13,.035,6,16).rotateY(Math.PI/2),0xc5a268,leaf-s*.24,1.56,.35-r,fine)
    }
    for(let i=-6;i<=6;i++) {
      const dx=i*r/7, h=Math.sqrt(r*r-dx*dx)
      box(x+dx,spring+h/2,.34,.052,h,.08,0x655d50,fine)
    }
  }

  function belfry(y:number,r:number,h:number,count:number) {
    const width=2*r*Math.tan(Math.PI/count)
    const aperture=width*.255
    for(let i=0;i<count;i++){
      turn=i*2*Math.PI/count
      const top=y+h
      const spring=top-aperture-.64
      const outline=new Shape()
      outline.moveTo(-width/2,0);outline.lineTo(-aperture,0)
      outline.absarc(0,0,aperture,Math.PI,0,true)
      outline.lineTo(width/2,0);outline.lineTo(width/2,top-spring)
      outline.lineTo(-width/2,top-spring);outline.closePath()
      add(new ExtrudeGeometry(outline,{depth:.54,bevelEnabled:false,curveSegments:12}),limestone,0,spring,r-.54)
      arch(0,spring,r,aperture,.2,.13)
      arch(0,spring,r+.09,aperture+.18,.105,.16)
      arch(0,spring,r-.58,aperture,.13,.12)
      box(0,spring+aperture+.14,r+.14,.32,.46,.39,white)
      box(0,top-.54,r,width,.13,.32,grey)
      box(0,top-.38,r,width+.13,.12,.47,white)
      for(const s of sides){
        box(s*(width/2+aperture)/2,(spring+y)/2,r-.27,width/2-aperture,spring-y,.54)
        shaft(s*width*.386,y+h/2,r+.04,width*.057,h-.86,limestone,10)
      }
      if(count===4) {
        for(const s of sides){
          shaft(s*width*.475,y+h/2,r+.09,.35,h-.83,white,10)
          capital(s*width*.386,top-.48,r+.04,width*.057)
        }
        for(let k=-8;k<=8;k++)box(k*.48,top-.6,r+.21,.21,.29,.25,limestone)
      } else {
        box(width/2,top+.21,r,.42,.5,.42)
        add(new CylinderGeometry(.025,.2,1.52,6),white,width/2,top+1.21,r)
        add(new SphereGeometry(.109,8,5),grey,width/2,top+2,r)
      }
    }
    turn=0
    if(count===4) cornice(0,y+h,0,r*2+.6,r*2+.6)
    else add(new CylinderGeometry(r*1.23,r*1.15,.42,8).rotateY(Math.PI/8),white,0,y+h,0)
    // Suspended bells, with a continuous hanger, flared lip and clapper.
    const bell=y+h*.48,scale=count===4?1:.68
    box(0,y+h*.82,0,2*r,.22,.26,0x4f3930,plain)
    box(0,y+h*.65,0,.19,h*.34,.19,iron,plain)
    for(const [dy,top,bottom,height] of [[.43,.39,.63,.77],[-.19,.63,.77,.47],[-.58,.77,1.05,.32],[-.81,1.08,1.08,.14]] as const)
      add(new CylinderGeometry(top*scale,bottom*scale,height*scale,16),0x655039,0,bell+dy*scale,0,plain)
    add(new SphereGeometry(.23*scale,10,6),iron,0,bell-.96*scale,0,plain)
  }
  for(const s of sides) {
    pivotX=s*spacing/2
    box(0,10,.43,9.74,20,1.44)
    for(const y of [1.31,10,19.67])cornice(0,y,.75,9.74,1.91)
    for(const sx of sides)for(const a of [2.74,4.15]){
      shaft(sx*a,5.6,1.26,.48,7.62)
      shaft(sx*a,14.65,1.26,.46,7.52)
      capital(sx*a,9.36,1.26,.48)
      capital(sx*a,18.22,1.26,.46)
    }
    disc(0,5.85,1.23,.8,dark,1.86)
    disc(0,8.23,1.23,.36,dark)
    disc(0,14.97,1.23,1.51,0x283238)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      box(1.21*Math.sin(a),14.97+1.21*Math.cos(a),1.32,.08,.29,.055,0xdbca9b,plain, -a)
    }
    box(.28,15.17,1.35,.83,.11,.06,0xdbcfa8,plain,.62)
    box(-.4,15.37,1.36,1.18,.08,.06,0xdbcfa8,plain,-.79)
    for(const r of [1.37,1.78])add(new TorusGeometry(r,.05,5,40),0xb4a589,0,14.97,1.34,plain)
    for(const sx of sides)box(2.03*sx,14.97,1.18,.18,4.34,.27,white)
    for(const dy of [-2.12,2.12])box(0,14.97+dy,1.18,4.24,.18,.27,white)
    pivotZ=-3.14
    belfry(20,4.2,7.9,4)
    add(new CylinderGeometry(3.32,5.22,3.32,8).rotateY(Math.PI/8),white,0,29.88,0)
    for(const [y,r] of [[28.54,4.99],[31.23,3.84],[32.02,3.57],[33.74,3.55]] as const)
      add(new CylinderGeometry(r,r+.11,.18,8).rotateY(Math.PI/8),white,0,y,0)
    for(let i=0;i<4;i++) {
      turn=i*Math.PI/2
      disc(0,29.54,4.14,.56,iron,.78)
      box(3.84,28.48,3.84,.68,1.02,.68)
      add(new SphereGeometry(.385,10,6),white,3.84,29.09,3.84)
      add(new CylinderGeometry(.035,.24,.72,6),white,3.84,29.58,3.84)
    }
    turn=0
    for(const [y,r,h] of [[31.6,3.63,.6],[32.9,3.34,2.1],[34,3.55,.4]] as const)
      add(new CylinderGeometry(r,r,h,8).rotateY(Math.PI/8),limestone,0,y,0)
    for(let i=0;i<8;i++) {
      turn=i*Math.PI/4
      box(0,32.91,3.09,1.98,1.54,.14,grey)
      box(0,32.91,3.18,1.72,1.25,.16)
    }
    turn=0
    belfry(34,2.91,6.07,8)
    add(new CylinderGeometry(.16,3.24,6.2,8).rotateY(Math.PI/8),copper,0,43.3,0,plain)
    for(let i=0;i<8;i++) {
      turn=i*Math.PI/4+Math.PI/8
      // Follow the sloping edge from the base of the spire to its tip.
      add(new BoxGeometry(.088,6.9,.088).rotateX(-.46),0x405957,0,43.29,1.71,plain)
    }
    turn=0
    add(new SphereGeometry(.63,16,10),0x4e726d,0,46.85,0,plain)
    box(0,48.17,0,.145,2.71,.145,iron,plain)
    box(0,48.51,0,1.49,.145,.145,iron,plain)
    pivotZ=0
  }

  // The two end arches run perpendicular to the long elevation.
  for(const s of sides){
    pivotX=s*(length/2-.6)
    pivotZ=7.65
    turn=s*Math.PI/2
    // Carry the plinth and entablature around the corners. The side
    // elevations are provisional. No new windows or doorways are assumed.
    const back=s*19.95
    for(const h of [1.14,10,18.63,19.45])cornice(back,h,.58,24.5,.56)
    box(back,.52,.62,24.5,1.04,.48,grey)
    for(let i=0;i<5;i++){
      const u=s*(8.3+5.85*i)
      box(u,9.9,.65,1.01,17.45,.41)
      for(const h of [1.64,9.32,10.55,17.97])box(u,h,.72,1.34,.31,.65,white)
    }
    for(let j=0;j<42;j++)box(s*(8+j*.57),18.06,.84,.24,.32,.24,white,fine)
    for(const a of sides){
      box(a*6.05,8.5,0,3.45,17,2.64)
      // A common stone footing carries both columns on each face.
      // The shaft's square base ends 0.445 m below the cylinder.
      const footing=8.23-14.2/2-.445
      // The footing projects past the top platform. Carry it down to the
      // plaza so it stands on the flights and ramp instead of above them.
      box(a*6.05,(footing-drop)/2,0,3.68,footing+drop,4.76,grey)
      for(const c of sides){
        // One continuous pad instead of two intersecting square bases.
        box(a*6.05,footing+.115,c*1.36,1.64+2.85*.7,.23,2.85*.7)
        for(const b of sides)shaft(a*6.05+b*.82,8.23,c*1.36,.7,14.2,white,16,true)
      }
    }
    // Low closed double gates beneath the tall transverse arches.
    // The three openings in the long plaza fence stay clear.
    box(0,1.33,0,.052,2.42,.105,iron,plain)
    for(const a of sides){
      for(const y of [.24,.49,1.95,2.18])
        box(a*2.17,y,0,4.32,.063,.09,iron,plain)
      for(let i=0;i<=24;i++){
        const x=a*(.055+i*.177),h=2.37+.16*Math.cos(i*Math.PI/12)
        box(x,(h+.16)/2,0,i%6===0?.068:.035,h-.16,.05,iron,plain)
        add(new CylinderGeometry(.004,.064,.21,4),iron,x,h+.095,0,plain)
        if(i%3===0)box(x,2.18,0,.085,.085,.117,copper,plain,Math.PI/4)
        if(i<24)for(const y of [.365,2.065])
          add(new TorusGeometry(.079,.012,4,12),iron,x+a*.0885,y,0,plain)
      }
      box(a*.114,1.16,0,.2,.37,.124,iron,plain)
      add(new TorusGeometry(.076,.017,6,16),copper,a*.124,1.13,.086,plain)
    }
    const lintel=new Shape()
    lintel.moveTo(-4.4,0)
    lintel.absarc(0,0,4.4,Math.PI,0,true)
    lintel.lineTo(4.4,6.7);lintel.lineTo(-4.4,6.7);lintel.closePath()
    add(new ExtrudeGeometry(lintel,{depth:2.5,bevelEnabled:false}),limestone,0,10,-1.25)
    for(const face of [-1.51,1.25])arch(0,10,face,4.4,.56,.26)
    for(const sign of sides){
      for(const a of sides)for(const b of sides)capital(a*6.05+b*.82,15.24,sign*1.36,.7)
      arch(0,10,sign>0?1.48:-1.68,4.87,.21,.20)
      box(0,14.87,sign*1.57,.94,1.24,.41,white)
      for(let i=-14;i<=14;i++)box(i*.51,16.24,sign*1.68,.25,.4,.41,white)
    }
    cornice(0,16.84,0,15.84,3.54)
    cornice(0,17.61,0,16.12,3.7)
    // The plaza-facing pier terminates the lateral arch with a paired colonnade.
    turn=0
    pivotZ=15.35
    for(const off of [-.83,.83]) {
      shaft(off,8.15,.24,.69,14.46)
      box(off,.46,.24,1.59,.92,1.75,grey)
      for(const b of sides)
        add(new TorusGeometry(.19,.085,6,12),white,off+b*.46,15.3,.93)
    }
    for(const h of [16.11,17.48]) cornice(0,h,0,4.24,2.17)
    for(let j=-6;j<=6;j++)box(j*.31,16.91,1,.16,.31,.26,white,fine)
  }
  turn=pivotX=pivotZ=0
  // ENV_46: the front corner pedestals stand on the plaza. Each carries its
  // arch footing forward and outward past the lowest tread, so the flights
  // stop against its faces instead of running under a block that rests on
  // the second step. Base course, die and moulded cap.
  for(const s of sides){
    const {x,z,w,d}=cornerPedestal(length,s),top=.685
    box(x,(top-drop)/2,z,w,top+drop,d,grey)
    box(x,-drop+.14,z,w+.12,.28,d+.12,grey)
    box(x,top-.07,z,w+.1,.14,d+.1,limestone)
    box(x,top-.17,z,w+.04,.08,d+.04,limestone)
  }
  // Floor under the platform paving, kept 1 cm below its tread and 10 cm
  // short of the top riser, so the two never share a face.
  box(0,.005,7.65,length,.17,15.3,grey)
  for(const s of sides) {
    for(let j=0;j<2;j++){
      const a=j===0?3.8:41.6,b=j===0?34.4:45.3
      const x=s*(a+b)/2
      box(x,.26,15,b-a,.44,.52,grey)
      for(const y of [.59,1.87,2.14])box(x,y,15,b-a,.075,.08,iron,plain)
      for(let i=a;i<b;i+=.19) {
        box(i*s,1.39,15,.042,1.96,.042,iron,plain)
        add(new CylinderGeometry(.008,.07,.19,4),iron,i*s,2.42,15,fine)
      }
      for(const t of [a,b]){
        box(t*s,1.42,15,.74,2.84,.74)
        box(t*s,2.86,15,.97,.21,.97,white)
        add(new CylinderGeometry(.03,.48,1.12,4).rotateY(Math.PI/4),grey,t*s,3.51,15)
      }
    }
  }
  const litStone=weathered(stone)
  litStone.emissiveNode=towerPools(spacing)
  for(const [mat,parts] of batches) {
    mat.vertexColors=true
    const mesh=new Mesh(mergeGeometries(parts),mat===stone?litStone:mat)
    mesh.castShadow=mat!==fine
    mesh.receiveShadow=true
    root.add(mesh)
  }
  const eye=new Vector3()
  function updateDetail(camera:Camera) {
    // Let mipmaps handle surface detail; fade subpixel grilles and dentils separately.
    root.worldToLocal(eye.copy(camera.position))
    fine.opacity=1-MathUtils.smoothstep(Math.abs(eye.z),40,80)
    fine.visible=fine.opacity>0
  }
  return {root,updateDetail}
}
