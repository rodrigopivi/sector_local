import { naveMaterials, pendants } from './naveMaterials'
import {
  BoxGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, type BufferGeometry,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Local cross-section centred on the processional aisle. All lengths are estimates.
export function buildNave(){
  const nave=new Group()
  nave.name='Nave'
  nave.position.z=-12
  const parts:BufferGeometry[]=[],timber:BufferGeometry[]=[],tile:BufferGeometry[]=[],pipes:BufferGeometry[]=[]
  const cream=0xfff1d7,stone=0xdea976,gold=0xf2af46,ochre=0xbb7731
  const walnut=0x68311b,trim=0x994c27,shadow=0x241310,ivory=0xfff4dc
  const sides=[-1,1], pi=Math.PI
  // Bake warm pools of light into subdivided surfaces. Keep the same exposure at the doors.
  function put(shape:BufferGeometry,x:number,y:number,z:number,hex:number,shine=0,batch=hex===walnut||hex===trim?timber:parts){
    const g=shape.index?shape.toNonIndexed():shape
    g.translate(x,y,z)
    const p=g.getAttribute('position'),n=g.getAttribute('normal')
    // The front aisle's vault runs into the façade. End it inside the inner face, which hides it, not in the street.
    for(let i=0;i<p.count;i++)if(p.getZ(i)>11.4&&p.getY(i)>1)p.setZ(i,11.4)
    const color=new Color(hex),rgb=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),w=p.getZ(i)
      const bay=Math.cos(u*pi/4)
      const pool=Math.exp(-.19*((v-10)**2+(Math.abs(w)-5)**2))*(1-bay)
      const lamp=Math.exp(-.12*((v-15)**2+w*w))*(1+bay)
      const door=Math.exp(-.06*((w-12)**2+Math.min(u*u,(Math.abs(u)-38)**2)))
      const light=.159+.057*bay+.103*n.getY(i)+.061*n.getZ(i)+.056*n.getX(i)
        +pool*.36+lamp*.31+door*.56+.24*Math.max(0,(Math.abs(u)-26)/18)
      const carving=.71+.29*Math.abs(n.getX(i)*.63+n.getY(i)*.52+n.getZ(i)*.57)
      // Bake the overhang of the capital and the deep sanctuary mouldings
      // into the existing colours. Keep the pendant bulbs self-lit.
      const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
      let visibility=1
      if(v>7 && v<10.2 && Math.abs(Math.abs(w)-5)<1.5 && bay<-.38){
        const lip=Math.exp(-3.2*Math.abs(9.66-v))+.58*Math.exp(-4*Math.abs(9.04-v))
        visibility*=1-.54*lip
        if(ny<0)visibility*=1+.46*ny
      }
      let bounce=0
      if(u>30 && Math.abs(w)<5.5){
        // The apse ribs and the canopy screen the back wall from the aisle.
        if(u>40.3 && v<10){
          const behind=Math.max(0,Math.min(1,(3.1-Math.abs(w))*.85))
          visibility*=1-.56*behind*Math.min(1,(10-v)*.6)
        }
        if(v<5.5 && Math.abs(w)>3.6)visibility*=.64
        const side=Math.abs(w)-3.1
        bounce=.47*Math.exp(-.14*((u-37.4)**2+(v-5.1)**2+side*side))
          *Math.max(0,.52-.48*nx-.32*Math.sign(w)*nz)
      }
      const relief=Math.max(.19,.77-.35*nx+.25*ny+.29*nz)
      const k=(Math.max(.067,light+bounce)*carving*relief
        +shine*.49*Math.pow(Math.max(0,.86*nz+.51*Math.abs(nx)),18))*visibility
      if(hex===0xffdd65||hex===0xfffbd1||hex===0xfff8df||hex===0xffffff||hex===0xfffdee){
        rgb.set([3.1,2.78,2.22],i*3)
        continue
      }
      rgb[i*3]=color.r*k
      rgb[i*3+1]=color.g*k
      rgb[i*3+2]=color.b*k
    }
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    batch.push(g)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,tilt=0,batch?:BufferGeometry[]){
    put(new BoxGeometry(w,h,d,Math.ceil(w/2),Math.ceil(h/2),Math.ceil(d/2)).rotateZ(tilt),x,y,z,c,0,batch)
  }
  function rod(x:number,y:number,z:number,r:number,h:number,c:number,top=r){
    put(new CylinderGeometry(top,r,h,12),x,y,z,c,c===gold?1.6:.2)
  }
  function bead(x:number,y:number,z:number,r:number,c:number,stretch=1,tilt=0){
    put(new SphereGeometry(r,10,6).scale(1,stretch,1).rotateX(tilt),x,y,z,c,1)
  }
  function arch(x:number,y:number,z:number,r:number,t:number,c:number){
    put(new TorusGeometry(r,t,6,32,pi).rotateY(pi/2),x,y,z,c,.2)
  }
  // Small lancet leaves in a shared moulding or rosette.
  function leaf(x:number,y:number,z:number,size:number,angle:number,c:number,end=false){
    const g=new SphereGeometry(1,6,4).scale(.33*size,size,.24*size).rotateZ(angle)
    if(end)g.rotateY(pi/2)
    put(g,x,y,z,c,.36)
  }
  function rose(x:number,y:number,z:number,r:number,c:number,end=false){
    for(let j=0;j<8;j++){
      const a=j*pi/4,d=.58*r*Math.sin(a)
      leaf(x-(end?0:d),y+.58*r*Math.cos(a),z+(end?d:0),.49*r,a,c,end)
    }
    bead(x,y,z,r*.18,gold)
  }
  // Inside face of the façade. Leave all three doorways clear.
  for(const t of sides){
    const u=t*19.195
    box(u,5.9,11.3,33.5,11.8,.21,stone)
    box(u,1,11.11,33.5,1.17,.22,walnut)
    for(const y of [1.62,7.21,7.48])box(u,y,11.06,33.5,.136,.36,cream)
    for(let i=1;i<=4;i++){
      const x=t*i*8
      box(x,4.38,11.06,1.43,5.41,.34,cream)
      for(const sign of sides)rod(x+sign*.62,4.38,10.82,.139,5.48,ivory)
      for(const y of [1.86,6.92])box(x,y,10.91,1.94,.21,.58,cream)
    }
  }
  // Inlaid stone pavement and brass-edged processional medallions.
  box(0,.2,0,91.6,.45,24,0x342d28)
  for(let i=-45;i<45;i++)for(let j=-11;j<11;j++){
    const band=Math.abs(j+.5)
    box(i+.5,.424,j+.5,.994,.012,.994,band===1.5?0x3d5046:(i+j)%2?0x958371:0xb2a18c,0,tile)
  }
  for(let i=-4;i<=4;i++){
    for(const r of [.89,.73,.28])put(new TorusGeometry(r,.024,5,32).rotateX(pi/2),8*i,.44,0,gold)
    for(let j=0;j<8;j++)put(new BoxGeometry(.33,.02,.13).translate(.51,0,0).rotateY(j*pi/4),8*i,.45,0,ochre)
  }
  for(const [z,r,h] of [[0,5,10],[-8.5,3.5,8],[8.5,3.5,8]] as const){
    put(new CylinderGeometry(r,r,91.6,36,92,true,-pi/2,pi).rotateZ(pi/2).rotateX(-pi/2),0,h,z,stone)
    for(let x=-44;x<=44;x+=8){
      arch(x,h,z,r-.12,.24,cream)
      for(const s of sides)arch(x+s*.22,h,z,r-.14,.055,gold)
      if(z===0 && x<44){
        for(const t of sides){
          const rib=new TorusGeometry(6.27,.052,5,36,pi).scale(1,.78,1).rotateY(t*.896)
          put(rib,x+4,h,0,ivory)
        }
      }
      if(z===0)for(let j=1;j<32;j++){
        const a=pi*j/32
        const v=h+4.65*Math.sin(a),w=4.65*Math.cos(a)
        bead(x,v,w,.123,ochre)
        for(const side of sides)leaf(x+side*.085,v,w,.167,a,cream,true)
      }
    }
  }
  for(const s of sides){
    const z=s*5
    box(0,14,z,91.6,8,.25,stone)
    box(0,10,z,91.6,.48,.7,cream)
    for(let x=-44;x<=44;x+=8){
      box(x,5,z,1.54,9.8,1.55,stone)
      for(const t of sides)rod(x+t*.51,5.5,z-s*.75,.22,7.3,cream)
      for(const [y,d,h,c] of [[.85,2,.9,walnut],[1.48,1.85,.4,cream],[1.79,1.94,.14,gold],
        [9.07,1.9,.28,ochre],[9.42,2.1,.49,cream],[9.76,2.36,.18,gold],[10,2.56,.26,ivory]] as const)
        box(x,y,z,d,h,d,c)
      for(let i=-3;i<=3;i++){
        const u=x+.267*i
        leaf(u,9.18,z-s*1.058,.343,-i*.15,ivory)
        leaf(u,8.91,z-s*.966,.252,i*.14,cream)
        bead(u,9.43,z-s*1.057,.083,ochre)
        for(const t of sides)leaf(x+t*1.05,9.24,z+.267*i,.35,i*.16,cream,true)
      }
      for(const t of sides){
        put(new TorusGeometry(.16,.049,5,12),x+t*.91,9.47,z-s*1.12,ivory)
        box(x+t*.86,8.77,z,.17,.1,.84,0xfffdee)
      }
      box(x,8.78,z-s*.98,.83,.1,.18,0xffffff)
    }
    for(let x=-40;x<=40;x+=8){
      put(new TorusGeometry(3.26,.32,8,32,pi).scale(1,.86,1),x,7.08,z,cream)
      put(new TorusGeometry(3,.08,6,32,pi).scale(1,.86,1),x,7.08,z-s*.21,gold)
    }
    for(let i=-24;i<=24;i++){
      if(Math.abs(i)<=1)continue
      const x=i*1.14
      box(x,.92,s*2.8,.53,.12,2.91,trim)
      box(x-.26,1.19,s*2.8,.11,.68,2.86,walnut,.12)
      box(x-.31,1.54,s*2.8,.16,.09,2.94,trim)
      for(const end of [1.4,4.2]){
        box(x,.84,s*end,.58,.84,.12,walnut)
        bead(x-.23,1.38,s*end,.096,trim,1.7)
      }
    }
  }
  for(let x=-pendants.limit;x<=pendants.limit;x+=pendants.pitch){
    rod(x,14.32,0,.04,1.42,ochre)
    rod(x,13.61,0,.54,.17,gold,.25)
    put(new SphereGeometry(.295,12,6),x,pendants.height,0,0xfff8df,3)
    for(const r of [.39,.52])put(new TorusGeometry(r,.035,6,20).rotateX(pi/2),x,13.51,0,gold)
  }
  // Recessed panels along the far side aisle frame the view through each entrance.
  box(0,5.96,-11.98,91.6,11.9,.32,stone)
  for(const y of [.85,1.51,7.1,7.39])box(0,y,-11.68,91.6,y===.85?1.23:.16,.31,y<2?walnut:cream)
  for(let x=-40;x<=40;x+=8){
    for(const s of sides){
      rod(x+s*2.12,4.27,-11.49,.25,5.7,cream)
      rod(x+s*2.12,6.94,-11.49,.35,.24,gold)
    }
    // Photo 67's pediment and fluted niche, with the taller double register
    // from 64/65 at the crossing. Bay assignments remain provisional.
    const central=x===0
    box(x,4.12,-11.52,3.75,5.89,.29,ivory)
    box(x,3.73,-11.31,1.87,3.31,.16,0x946637)
    for(const t of sides)rod(x+t*.89,3.97,-11.18,.087,2.94,gold)
    for(const r of [.41,.58])put(new TorusGeometry(r,.036,5,20),x,4.37,-11.15,gold)
    put(new CylinderGeometry(.93,.93,.14,24).rotateX(pi/2),x,5.36,-11.3,0x946637)
    for(const r of [1,1.13,1.58])put(new TorusGeometry(r,.065,6,24,pi),x,5.36,-11.16,cream)
    for(const t of sides){
      for(let i=0;i<4;i++)rod(x+t*(1.16+.14*i),4.29,-11.14,.086,4.47,cream)
      for(const y of [2.12,6.44,6.61])box(x+t*1.38,y,-11.13,.74,.126,.43,ivory)
      if(!central)box(x+t*.99,7.92,-11.22,2.29,.19,.44,cream,-t*.55)
    }
    for(const y of [1.98,6.87,7.15])box(x,y,-11.21,4.28,.16,.77,ivory)
    for(let i=-3;i<=3;i++)rose(x+i*.51,1.62,-11.32,.204,cream)
    if(central){
      box(x,8.48,-11.36,1.62,2.13,.15,ochre)
      for(const t of sides)rod(x+t,8.48,-11.12,.15,2.37,cream)
      figure(x,7.51,-11.05,true)
    }else rose(x,7.61,-11.22,.34,ivory)
    figure(x,2.54,-11.03,true)
    box(x,2.29,-11.04,2.21,.29,1.13,cream)
    for(const t of sides){
      rod(x+t*.77,2.88,-10.87,.04,.89,gold)
      bead(x+t*.77,3.38,-10.87,.052,ivory,1.85)
    }
  }
  sanctuary()
  organ()
  const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({vertexColors:true,side:DoubleSide}))
  const materials=naveMaterials(mesh.material.color)
  // Keep the lighting controller's shared tint. Project the fine finish in
  // metres instead of stretching a complete repeat over each moulding.
  const {position,uv}=mesh.geometry.attributes
  for(let i=0;i<position!.count;i++){
    const x=position!.getX(i),z=position!.getZ(i)
    uv!.setXY(i,(x+.67*z)*.39,(position!.getY(i)-.41*z+.13*x)*.39)
  }
  mesh.material.map=materials.plaster
  nave.add(mesh,new Mesh(mergeGeometries(timber),materials.wood),
    new Mesh(mergeGeometries(tile),materials.floor),new Mesh(mergeGeometries(pipes),materials.pipe))
  return nave

  function figure(x:number,y:number,z:number,front=false){
    const c=front?ivory:gold
    rod(x,y+.43,z,.284,.86,c,.124)
    for(let i=0;i<10;i++){
      const a=i*pi/5
      const fold=new CylinderGeometry(.025,.058,.8,6).rotateZ(.17)
        .translate(.21,0,0).rotateY(a)
      put(fold,x,y+.398,z,c,.66)
    }
    bead(x,y+.84,z,.188,c,1.27)
    for(const t of sides){
      if(!front)leaf(x+.116,y+.74,z+t*.128,.227,-t*.58,ochre,true)
      else leaf(x+t*.126,y+.74,z+.145,.212,t*.58,stone)
    }
    bead(x,y+1.132,z,.129,c,1.31)
    put(new TorusGeometry(.185,.022,6,18).rotateY(front?0:pi/2),x,y+1.18,z,gold)
    for(const t of sides){
      if(front)leaf(x+t*.176,y+.79,z+.057,.253,t*.42,c)
      else {
        bead(x+.03,y+.82,z+t*.21,.101,ochre,2.43,t*.5)
        for(let i=0;i<5;i++)leaf(x,y+.99+i*.064,z+t*(.26+i*.063),.347,t*.52,c,true)
      }
    }
  }

  function sanctuary(){
    for(let i=0;i<4;i++)box(38+i*.2,.51+i*.16,0,15-i*.4,.16,9.9,cream)
    box(34,1.09,0,7,.05,4.5,0x952626)
    for(const s of sides)for(let i=0;i<9;i++){
      const x=32+i
      box(x,3.2,4.14*s,.99,4.4,.38,walnut)
      box(x,3.71,3.92*s,.73,2.41,.12,shadow)
      box(x,3.65,3.84*s,.56,2.12,.08,trim)
      box(x,1.58,3.66*s,.93,.2,1,trim)
      rod(x+.46,3.5,3.8*s,.084,3.86,trim)
      bead(x,5.63,4.14*s,.128,trim,1.9)
      for(const y of [2.37,4.97,5.25,5.39])box(x,y,3.81*s,1,.09,.34,trim)
      for(const t of sides)rod(x+t*.312,3.54,3.742*s,.061,2.19,walnut)
      put(new TorusGeometry(.309,.056,5,16,pi),x,4.55,s*3.739,walnut)
      for(const y of [3.06,4.24])rose(x,y,s*3.754,.267,walnut)
      for(const t of sides)leaf(x+t*.112,3.65,s*3.752,.406,-t*.32,walnut)
      box(x+.46,1.93,3.42*s,.097,.52,1.12,walnut)
      rod(x+.46,1.58,2.94*s,.073,1.04,trim)
    }
    // Fan ribs across the curved end of the sanctuary.
    box(45,7.6,0,.3,15,10,cream)
    // Recessed curved plaster behind the existing fan ribs. A darker
    // reveal on either side of each pilaster separates it from the shell.
    const shell=new CylinderGeometry(4.78,4.78,9.2,64,12,true,0,pi)
    const pos=shell.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const a=Math.atan2(pos.getX(i),pos.getZ(i))
      const r=4.78+.09*Math.cos(32*a)
      pos.setXYZ(i,r*Math.sin(a),pos.getY(i),r*Math.cos(a))
    }
    shell.computeVertexNormals()
    // The camera sees the inner surface.
    const normals=shell.getAttribute('normal')
    for(let i=0;i<normals.count;i++)normals.setXYZ(i,-normals.getX(i),0,-normals.getZ(i))
    put(shell,39.8,5.4,0,0xeec698)
    for(let i=0;i<=16;i++){
      const a=i*pi/16
      put(new TorusGeometry(4.55,.108,6,24,pi/2).rotateY(a-pi/2),39.8,9.97,0,ivory)
      const u=39.8+4.55*Math.sin(a),w=4.55*Math.cos(a)
      rod(u,5.51,w,.163,8.94,cream)
      for(const y of [2,9.31,9.59,9.91])rod(u,y,w,.251,.16,ivory,.306)
      for(let k=1;k<9;k++){
        const b=k*pi/19
        bead(39.8+4.43*Math.sin(a)*Math.cos(b),9.97+4.43*Math.sin(b),4.43*Math.cos(a)*Math.cos(b),.088,cream)
      }
    }
    arch(39.8,10,0,4.55,.22,cream)
    box(42,4.3,0,3,6.5,4,ochre)
    box(40.37,5.41,0,.3,4.54,2.97,0x694021)
    for(const t of sides){
      rod(40,5.23,t*.96,.102,2.34,gold)
      for(const y of [4.28,6.31])rod(40,y,t*.96,.18,.176,ochre)
    }
    for(const r of [.46,.57,.74])put(new TorusGeometry(r,.043,6,28).rotateY(pi/2),40.05,5.45,0,gold)
    for(let i=0;i<16;i++){
      const a=i*pi/8
      leaf(40.09,5.45+.86*Math.cos(a),.86*Math.sin(a),.19,a,gold,true)
    }
    arch(40,7,0,1.57,.23,gold)
    figure(39.84,4.32,0)
    rod(39.86,3.73,0,.69,1.18,cream)
    for(const [y,r] of [[7.71,2.21],[8.08,2.07],[8.44,1.77],[8.79,1.43],[9.14,1.08],[9.49,.73]] as const){
      box(41,y,0,2.37,.38,r*2,stone)
      box(41,y+.172,0,2.51,.103,r*2+.1,cream)
      rose(39.79,y,0,.16,gold,true)
    }
    for(const r of [1.21,1.38,1.67])arch(39.72,6.14,0,r,.082,ivory)
    for(const y of [3.1,3.41,4.11])box(39.79,y,0,.71,.18,3.85,cream)
    for(const t of sides){
      for(const r of [1.41,1.81]){
        rod(39.68,5.13,t*r,.156,3.16,ivory)
        for(const y of [3.64,6.42,6.65])rod(39.68,y,t*r,.242,.15,cream)
      }
      rod(39,1.99,t*2.71,.39,1.86,cream)
      figure(39,2.92,t*2.71)
    }
    box(41,10.8,0,.15,2,.15,walnut)
    box(41,11.19,0,.15,.15,1.19,walnut)
    for(let j=-4;j<=4;j++){
      box(31.21,1.74,j*.49,.1,1.08,.45,trim)
      box(31.14,1.74,j*.49,.06,.84,.36,walnut)
      const radius=j%2===0 ? .167 : .117
      rose(31.095,1.74,j*.49,radius,gold,true)
      if(j%2!==0)put(new TorusGeometry(.16,.014,5,20).rotateY(pi/2),31.086,1.74,j*.49,ochre)
      for(const t of sides)leaf(31.084,1.74+t*.284,j*.49,.109,t*.39,ochre,true)
      rod(31.073,1.74,j*.49+.219,.034,.96,ochre)
    }
    for(const y of [1.2,2.23])box(31.14,y,0,.1,.073,4.59,gold)
    box(32,1.72,0,1.51,1.31,4.6,walnut)
    box(32,2.4,0,1.69,.16,4.92,ivory)
    // Warm red frontal and gold edge below the stone table, as in photo 62.
    box(31.068,2.325,0,.09,.177,4.85,0x9a1824)
    for(const y of [2.25,2.393])box(31.019,y,0,.016,.017,4.85,gold)
    for(const s of sides){
      rod(37.38,2.91,s*2.96,.064,3.68,ochre)
      for(let j=-2;j<=2;j++){
        const z=s*2.96+j*.226,y=4.73-.13*Math.abs(j)
        rod(37.38,y,z,.037,.57,gold)
        bead(37.38,y+.332,z,.028,0xfffbd1,2.1)
      }
      box(37.38,4.28,s*2.96,.102,.089,1.05,ochre)
      rod(40,5,s*1.7,.22,5,gold)
      for(let i=0;i<5;i++){
        const z=s*(1.1+.26*i),h=.46+.13*i
        rod(32,2.68,z,.07,.41,gold)
        rod(32,2.88+h/2,z,.052,h,ivory)
        bead(32,2.934+h,z,.024,0xffdd65,2.4)
      }
    }
  }

  function organ(){
    box(-43,5.13,0,3.7,9.5,9,walnut)
    for(const z of [-3.31,0,3.31]){
      const top=z===0?12.16:10.25
      box(-41.21,top/2, z,1.45,top,2.08,trim)
      for(const y of [1,3.85,4.11,top-.38,top]){
        rod(-40.51,y,z,1.17,.23,y===3.85||y===top?trim:gold,1.26)
      }
      rod(-39.68,top+.16,z,.41,.17,ochre)
      figure(-39.54,top+.24,z)
      for(const y of [1.24,3.71,top-.17,top+.094])
        put(new TorusGeometry(1.171,.057,6,32).rotateX(pi/2),-40.51,y,z,walnut)
      if(z!==0){
        rose(-39.29,2.46,z,.54,gold,true)
        for(const t of sides)leaf(-39.27,2.42,z+t*.541,.661,t*.5,trim,true)
      }
      for(const sign of sides){
        for(let i=0;i<5;i++){
          bead(-39.46,top+1.05+i*.076,z+sign*(.33+i*.06),.079,gold,3,sign*.54)
        }
      }
      for(let j=-3;j<=3;j++)pipe(-39.64+.043*j*j,z+j*.27,4.26,top-.52-.23*Math.abs(j),.129)
      for(const s of sides){
        rod(-40.29,2.44,z+s*.86,.115,2.56,ochre)
        for(let i=0;i<4;i++)bead(-39.59,3.59-.1*i,z+s*.16*i,.129,gold,1.4)
      }
    }
    // STORY_05 mounts the dusk-only mark on this blank brass cartouche.
    box(-39.91,3.25,0,1.11,1.04,1.21,walnut)
    put(new CylinderGeometry(.43,.43,.12,32).rotateZ(pi/2),-39.31,3.24,0,ochre)
    put(new TorusGeometry(.42,.038,6,32).rotateY(pi/2),-39.25,3.24,0,gold)
    const seal=new Group()
    seal.name='Organ seal'
    seal.position.set(-39.19,3.24,0)
    seal.rotation.y=pi/2
    nave.add(seal)
    for(const s of sides){
      for(let i=0;i<13;i++){
        pipe(-40.83,s*(1.08+i*.092),4.06,10.89-1.56*Math.sin(i*pi/24),.044)
        pipe(-40.31,s*(.082+i*.128),.67,2.15+i*.087,.058)
      }
      for(const y of [3.91,4.1])box(-40.73,y,s*1.65,.54,.1,1.39,gold)
    }
  }

  function pipe(x:number,z:number,base:number,top:number,r:number){
    rod(x,base+.42,z,r*.31,.84,gold,r)
    const alloy=r>.1?0xd7af60:r>.05?0xb2a696:0xc6a269
    put(new CylinderGeometry(r,r,top-base-.84,16),x,(base+.84+top)/2,z,alloy,0,pipes)
    rod(x,base+1.02,z,r*1.026,.09,ivory)
    rod(x,top-.11,z,r*1.03,.12,ochre)
    rod(x,base+.86,z,r*1.02,.062,shadow)
  }
}
