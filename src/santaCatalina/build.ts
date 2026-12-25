import {openedGrau} from '../grau/mode'
import {shopSigns} from '../santaCatalina/shops'
import {BoxGeometry,BufferGeometry,CylinderGeometry,Float32BufferAttribute,Group,Mesh,
  MeshStandardMaterial,SphereGeometry,TorusGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart,type Broadleaf} from '../broadleaf'
import {district} from '../sanFrancisco/contracts'
import {streetBatch,coursedStone,windowGlass,facadeWriter} from '../streetFacade'
import type {NorthPilot} from '../northPilot/build'
import {openedBolivar,openedMoralWest,openedUgarteWest} from '../bolivar/mode'
import {convent as modelled} from './convent'
import {cells,fan} from '../paving/cells'
import {surface} from '../jerusalen/street'
import {court,seats,flowerbed,chamfer,sides,roadY,portal,curb,bevel,ramp,fromRoad,pavingY,start,curbAt,easing,lamps,planters,end,arm,half} from './layout'

/** ENV_89. Long strips between the crossings, and corners cut along their curved kerbs. */
export function catalinaWalks(){
  const paving=surface(pavingY),reach=8
  for(const s of sides){
    const wall=s.x,line=(z:number)=>wall-s.sign*curbAt(s.sign,z)
    const bounds=[start,...s.gaps.flatMap(c=>[Math.ceil(c.z+reach),Math.floor(c.z-reach)]),end]
    for(let i=0;i<bounds.length;i+=2){
      const near=bounds[i]!,far=bounds[i+1]!
      const cuts=[near,far,start-3,...Array.from({length:easing},(_,k)=>start-k-1),end+ramp,...district.crossings.map(c=>c.z)].filter(z=>z<=near&&z>=far)
      paving.strip([...new Set(cuts)].sort((a,b)=>b-a).map(z=>[[line(z),z],[line(z)+s.sign*bevel,z],[wall,z]]))
    }
    for(const c of s.gaps){
      const x0=s.sign<0?-77:Math.floor(wall-curb),x1=s.sign<0?Math.ceil(wall+curb):wall
      const beyond=(x:number,z:number)=>s.sign>0?x-wall:Math.min(wall-x,Math.abs(z-c.z)-half)
      cells(x0,x1,Math.floor(c.z-reach),Math.ceil(c.z+reach),fromRoad,beyond,(ring,part)=>{
        if(part===1||part===2)fan(paving,ring)
      },false,bevel)
    }
  }
  // The open corner before the diagonal entrance on Moral.
  const {x,z,cut}=chamfer
  paving.quad([[x,z],[x+cut,z],[x,z-cut],[x,z-cut]])
  for(const [a,b,w] of [[court.far,court.near,court.half],[court.near,court.mouth,1.8]] as const){
    const cuts=district.crossings.map(c=>c.z).filter(z=>Math.abs(z-portal)<w)
    paving.strip([portal-w,...cuts.sort((a,b)=>a-b),portal+w].map(z=>[[a,z],[b,z]]))
  }
  return paving.geometry()
}

export function buildCatalina(source:MeshStandardMaterial,plantTrees:Broadleaf,pilot?:NorthPilot){
  const signs=shopSigns()
  const group=new Group(),stone=source.clone()
  group.name='Calle Santa Catalina'
  stone.vertexColors=true
  const wall=coursedStone(stone),glass=windowGlass()
  const parts:BufferGeometry[]=[]
  function part(g:BufferGeometry,x:number,y:number,z:number,tint:number){
    parts.push(tintedPart(g,x,y+roadY(z),z,tint))
  }
  function add(mesh:Mesh){
    mesh.receiveShadow=mesh.castShadow=true
    group.add(mesh)
  }
  // Keep each property level above the threshold. Split draws at junctions.
  for(const s of sides)for(const [i,{north,south}] of s.runs.entries()){
    const m=streetBatch(true),windows=streetBatch(false,true)
    const front=facadeWriter(m,windows,true,signs)
    // The convent stands here, with its own model.
    if(s.sign<0&&i===2)continue
    const count=Math.max(1,Math.round((south-north)/15))
    const width=(south-north)/count
    const heights=[5.3,8.8,6.9,5.7,9.4,5.1,10.6]
    const levels:number[]=[]
    for(let j=0;j<count;j++){
      const z=south-(j+.5)*width,seed=i*11+j*5+4+s.sign
      const moral=i===1&&j===0,ugarte=i===1&&j===count-1,reyna=i===3&&!j&&s.sign>0
      const tint=moral&&s.sign>0?0xe89573:ugarte?0xe4ae4c:reyna?0xffecce:undefined
      const h=moral?9.1:ugarte?5.6:reyna?10.2:heights[seed%heights.length]!
      const cut=moral&&s.sign>0?chamfer.cut:0
      const wash=tint??[0xe7dac5,0xf7eada,0xd3bda6,0xead9ba][seed%4]
      levels.push(roadY(z))
      // The same rule as the vertex pass below, including shared wall ends.
      const settle=(_x:number,y:number,pz:number)=>{
        const lot=Math.min(count-1,Math.max(0,Math.floor((south-pz)/width)))
        return y+(y<.15?roadY(pz):roadY(south-(lot+.5)*width)+.09)
      }
      if(!cut&&pilot?.take(`santa/${s.sign}/${i}/${j}`,{x:s.x,z,nx:-s.sign,nz:0,width},settle,(m,g,signs,p)=>{
        facadeWriter(m,g,true,signs)(p.x,p.z,-s.sign,0,p.width,h,seed,true,0,wash)
        m.box(p.x+s.sign*5,h/2-.1,p.z,-s.sign,0,p.width-.02,h,8,tint??0xdecdb7,'ashlar')
      }))continue
      front(s.x,z-cut/2,-s.sign,0,width-cut,h,seed,true,0,wash)
      // A recessed backing closes differences in neighbouring roof heights.
      // The mass ends 1 cm short, out of the plane of the wall behind the windows (ENV_90).
      m.box(s.x+s.sign*5,h/2-.1,z-cut/2,-s.sign,0,width-cut-.02,h,8,tint??0xdecdb7,'ashlar')
    }
    for(const dir of [-1,1]){
      const edge=dir===1?south:north
      if((dir===1&&!i)||(dir===-1&&north===end))continue
      const gallery=i===1&&dir===1&&s.sign>0
      const cut=gallery?chamfer.cut:0
      // Out of the planes of the front round the corner and of the street that goes on (ENV_90).
      const clear=gallery?0:.03
      front(s.x+s.sign*((arm+cut)/2+clear),edge-dir*clear/2,0,dir,arm-cut,gallery?9.1:6.7,21+i+dir,true,gallery?0:-s.sign*dir,
        // Each shop keeps the trade and sign it had before the front moved.
        gallery?0xe89573:0xe2d0b5,{z:edge-s.sign*clear/3,width:arm-cut})
      if(gallery){
        const x=s.x+cut/2,z=edge-cut/2,n=Math.SQRT1_2
        front(x,z,-n,n,cut*Math.SQRT2,9.1,18,true,0,0xe89573)
        // Fanlight grille and arched moulding above the diagonal doorway.
        for(let i=-5;i<=5;i++){
          const u=i*.17,h=Math.sqrt(1-u*u)
          m.box(x+n*(u-.14),3.12+h/2,z+n*(u+.14),-n,n,.038,h,.05,0x292929)
        }
        part(new TorusGeometry(1.04,.11,8,32,Math.PI).rotateY(-Math.PI/4),
          x-.14,3.22,z+.14,0xffedd4)
        // The deck and canopy extend into both end mitres.
        for(const sign of [-1,1]){
          const a=x+sign*n*cut*n,b=z+sign*n*cut*n
          for(const [y,depth,h] of [[5.23,1,.19],[9.29,1.15,.15]] as const){
            const d=depth*.4
            m.box(a-n*d,y,b+n*d,-n,n,depth*.85,h,depth*.85,0x563e30)
          }
        }
      }
    }
    for(const mesh of [m.mesh(wall),windows.mesh(glass)]){
      const p=mesh.geometry.getAttribute('position')
      for(let k=0;k<p.count;k++){
        const z=p.getZ(k),y=p.getY(k)
        const lot=levels[Math.min(count-1,Math.max(0,Math.floor((south-z)/width)))]!
        p.setY(k,y+(y<.15?roadY(z):lot+.09))
      }
      add(mesh)
    }
  }
  const m=streetBatch(true),box=m.box
  const stoneTint=0xb8aa97,cap=0xdbcbb3,iron=0x292929
  for(const s of sides)for(const r of s.runs){
    const length=r.south-r.north-2*ramp
    {
      // The paint starts where the kerb runs straight.
      const skip=r.south===start?easing:0
      box(s.x-s.sign*(curb-bevel-.055),.107,(r.south-skip+r.north)/2,1,0,length-skip,.007,.11,0xd3a045)
    }
  }
  // Patio del Silencio study. A pitched profile over the far wall, recessed
  // timber doors and battered red plaster surround an open planted court.
  const {near,far,half:radius}=court
  const clay=0x96402c
  for(const sign of [-1,1]){
    // The real wall on the side of Ugarte is lower.
    const z=portal+sign*(radius+.35),top=sign>0?5.05:6.48
    box((near+far)/2,top/2,z,0,1,near-far+1.4,top+.12,.7,clay,'ashlar')
    box((near+far)/2,top,z,0,1,near-far+1.6,.21,.93,cap)
    box(near+.35,(top-.08)/2,portal+sign*(radius+1.77)/2,1,0,radius-1.77,top+.02,.7,clay)
    for(const d of [3,8,12]){
      box(far+d,3.65,z-sign*.36,0,-sign,1.08,1.36,.09,0x30231f)
      box(far+d,2.95,z-sign*.43,0,-sign,1.28,.11,.28,cap)
      for(let j=-3;j<=3;j++)box(far+d+j*.132,3.65,z-sign*.47,0,-sign,.036,1.36,.05,iron)
    }
  }
  // Splayed piers, a low stone course and shielded wall lanterns.
  const courtLights=[{x:near+2,z:portal}]
  for(const sign of [-1,1]){
    const z=portal+sign*radius,top=sign>0?4.9:6.34
    for(let i=0;i<18;i++){
      const px=far+(i+.5)*(near-far)/18
      box(px,.32,z-sign*.028,0,-sign,(near-far)/18-.012,.49,.09,i%3?0xab937f:0xb59c84,'plinth')
    }
    for(const d of [5.5,10]){
      const px=far+d
      box(px,top/2+.03,z+sign*.21,0,-sign,.72,top,.55,0x8e3c29,'ashlar',0,0,-.32)
      box(px,top+.09,z-sign*.05,0,-sign,.86,.13,.83,cap)
      const pz=z-sign*.59
      box(px,3.13,z-sign*.31,0,-sign,.06,.058,.61,iron)
      box(px,2.8,pz,0,-sign,.235,.39,.235,0xffdda2)
      for(const h of [2.58,3.03])box(px,h,pz,0,-sign,.33,.065,.33,iron)
      for(const u of [-1,1])for(const v of [-1,1])
        box(px+u*.12,2.8,pz+v*.12,0,-sign,.022,.42,.022,iron)
      courtLights.push({x:px,z:pz})
    }
  }
  // The lantern hangs from its bracket on the red wall.
  const lantern=portal+1.24,hook=near+1.4,lift=-.9
  box(hook,3.93+lift,lantern,1,0,.32,.49,.32,0xffdda2)
  for(const y of [3.66,4.2])box(hook,y+lift,lantern,1,0,.42,.085,.42,iron)
  box(hook,4.36+lift,lantern,1,0,.035,.29,.035,iron)
  const bed=flowerbed
  box(bed.x,.29,bed.z,1,0,bed.depth,.48,bed.width,stoneTint,'ashlar')
  box(bed.x,.54,bed.z,1,0,bed.depth-.14,.05,bed.width-.14,0x403325)
  for(const side of [-1,1]){
    box(bed.x,.54,bed.z+side*1.15,0,1,3.49,.125,.19,cap)
    box(bed.x+side*1.64,.54,bed.z,1,0,2.11,.125,.19,cap)
  }
  for(let i=0;i<64;i++){
    const a=i*2.4,r=Math.sqrt((i+1)/64)
    const px=bed.x+1.42*r*Math.sin(a),pz=bed.z+.95*r*Math.cos(a)
    part(new SphereGeometry(.24,6,4),px,.63,pz,i%2?0x43602c:0x304927)
    part(new SphereGeometry(.083,6,4),px,.85,pz,i%3?0xbb3021:0xe66451)
  }
  for(const p of seats){
    const slat=(v:number,y:number,w:number,h:number,d:number,color:number,z=0)=>
      box(p.x+p.sign*v,y+.105,p.z+z,-p.sign,0,w,h,d,color)
    for(let j=-2;j<=2;j++)slat(j*.103,.45,1.92,.052,.092,0x67402c)
    for(let j=0;j<3;j++)slat(-.24,.61+j*.13,1.92,.104,.06,0x563e30)
    for(const z of [-.73,.73]){
      slat(0,.39,.067,.062,.57,iron,z)
      slat(-.24,.46,.067,.92,.065,iron,z)
      slat(.21,.31,.067,.62,.067,iron,z)
      slat(0,.62,.076,.055,.54,iron,z)
    }
  }
  // Recessed end elevations beyond the safety rails.
  // Next to the convent they stop at its wall and stay out of the patio.
  for(const s of sides)if(s.sign<0)for(const [i,c] of s.gaps.entries())if(!(openedBolivar&&i===2)&&!(openedUgarteWest&&i===1)&&!(openedMoralWest&&i===0)){
    const reach=half+6,south=c.z+(i===2?half+.6:reach),north=c.z-(i===1?half+.6:reach)
    box(s.limit+s.sign*5,4,(south+north)/2,1,0,south-north,8,2,0xddceb8,'ashlar')
  }
  if(!openedGrau)box(-57,4,end-12,0,1,46,8,2,stoneTint,'ashlar')
  for(const p of planters){
    for(let j=0;j<6;j++)box(p.x,.056+j*.11,p.z,1,0,1.55,.098,1.1,0x853e2b)
    box(p.x,.66,p.z,1,0,1.45,.04,1,0x30231f)
  }
  plantTrees(group,[{x:bed.x,z:bed.z,y:roadY(bed.z)+.56,size:.56,yaw:1},...planters.map(({x,z},i)=>({x,z,y:roadY(z)+.67,size:.32+i%3*.035,yaw:i*2}))])
  for(const {x,z,sign} of lamps){
    part(new CylinderGeometry(.05,.083,5.1,8),x,2.61,z,0x54575a)
    part(new BoxGeometry(1.16,.078,.078),x-sign*.55,5.14,z,0x54575a)
    part(new BoxGeometry(.68,.13,.32),x-sign*1.2,5.14,z,0x404044)
    part(new BoxGeometry(.59,.055,.26),x-sign*1.2,5.05,z,0xffedc5)
  }
  const mesh=m.mesh(wall),pos=mesh.geometry.getAttribute('position')
  for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+roadY(pos.getZ(i)))
  add(mesh)
  add(modelled(source))
  add(new Mesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true})))
  const lettering=signs.build((_,z)=>roadY(z)+.09)
  if(lettering)group.add(lettering)
  return {group,lights:[...courtLights,...lamps.map(l=>({x:l.x-l.sign*1.2,z:l.z}))]}
}
