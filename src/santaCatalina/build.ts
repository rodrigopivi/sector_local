import {BoxGeometry,BufferGeometry,CylinderGeometry,Float32BufferAttribute,Group,Mesh,
  MeshStandardMaterial,SphereGeometry,TorusGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart,type Broadleaf} from '../broadleaf'
import {district} from '../sanFrancisco/contracts'
import {streetBatch,coursedStone,windowGlass,facadeWriter} from '../streetFacade'
import {chamfer,cornerRise,sides,roadY,portal,curb,bevel,ramp,rise,lamps,planters,end,arm,half} from './layout'

// Triangulate each curb diagonally along the intersection of its two slopes.
export function catalinaWalks(){
  const pos:number[]=[],indices:number[]=[]
  for(const s of sides)for(const {north,south} of s.runs){
    const cuts=[south,south-ramp,north+ramp,north,...district.crossings.map(c=>c.z)
      .filter(z=>z>north&&z<south)].sort((a,b)=>b-a)
    for(const [i,z] of cuts.entries()){
      const along=Math.min(south-z,z-north)
      for(const d of [0,curb-bevel,curb]){
        const k=pos.length/3
        pos.push(s.x-s.sign*d,roadY(z)+rise(d,along),z)
        if(!i||!d)continue
        const tris=z>=south-ramp?[[k-4,k-3,k-1],[k-3,k,k-1]]:[[k-4,k-3,k],[k-4,k,k-1]]
        for(const tri of tris)if(tri.some(j=>pos[3*j+1]!>roadY(pos[3*j+2]!)+.00001))
          indices.push(...(s.sign>0?tri.reverse():tri))
      }
    }
  }
  // Break the apron at the two ramp creases used by cornerRise.
  const {x,z,cut}=chamfer
  const start=pos.length/3
  for(const [u,v] of [[0,0],[1.8,0],[cut,0],[cut-1.6,1.6],[0,1.6],[0,cut]] as const)
    pos.push(x+u,roadY(z-v)+cornerRise(u,v),z-v)
  for(const i of [0,1,4,1,2,3,1,3,4,4,3,5])indices.push(start+i)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function buildCatalina(source:MeshStandardMaterial,plantTrees:Broadleaf){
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
    const front=facadeWriter(m,windows,true)
    const convent=s.sign<0&&i===2
    const count=Math.max(1,Math.round((south-north)/15))
    const width=(south-north)/count
    const heights=[5.3,8.8,6.9,5.7,9.4,5.1,10.6]
    const levels:number[]=[]
    if(!convent)for(let j=0;j<count;j++){
      const z=south-(j+.5)*width,seed=i*11+j*5+4+s.sign
      const moral=i===1&&j===0,ugarte=i===1&&j===count-1,reyna=i===3&&!j&&s.sign>0
      const tint=moral&&s.sign>0?0xe89573:ugarte?0xe4ae4c:reyna?0xffecce:undefined
      const h=moral?9.1:ugarte?5.6:reyna?10.2:heights[seed%heights.length]!
      const cut=moral&&s.sign>0?chamfer.cut:0
      front(s.x,z-cut/2,-s.sign,0,width-cut,h,seed,true,0,tint??[0xe7dac5,0xf7eada,0xd3bda6,0xead9ba][seed%4])
      // A recessed backing closes differences in neighbouring roof heights.
      m.box(s.x+s.sign*5,h/2-.1,z-cut/2,-s.sign,0,width-cut,h,8,tint??0xdecdb7,'ashlar')
      levels.push(roadY(z))
    }
    for(const dir of [-1,1]){
      const edge=dir===1?south:north
      if((dir===1&&!i)||(dir===-1&&north===end))continue
      if(convent)m.box(s.x-arm/2,3,edge-dir*.46,0,dir,arm,6.2,.92,0xc2ac8a,'ashlar')
      else{
        const gallery=i===1&&dir===1&&s.sign>0
        const cut=gallery?chamfer.cut:0
        front(s.x+s.sign*(arm+cut)/2,edge,0,dir,arm-cut,gallery?9.1:6.7,21+i+dir,true,gallery?0:-s.sign*dir,
          gallery?0xe89573:0xe2d0b5)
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
    }
    if(convent){
      const returns=m.mesh(wall),p=returns.geometry.getAttribute('position')
      for(let k=0;k<p.count;k++)p.setY(k,p.getY(k)+roadY(p.getZ(k)))
      add(returns)
      continue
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
    box(s.x-s.sign*(curb-bevel-.055),.107,(r.south+r.north)/2,1,0,length,.007,.11,0xd3a045)
  }
  const west=sides[0]!,x=west.x
  const enc=west.runs[2]!
  // Church flank and perimeter have different heights and a continuous dark socle.
  for(const [a,b,h] of [[enc.south,-315.8,6.4],[-315.8,-355.2,12.7],[-355.2,-374,11.2],
    [-374,-398,7.4],[-398,-439,6.6],[-439,enc.north,5.9]] as const){
    const z=(a+b)/2,w=a-b
    // Cut through the visitor bay. The exterior grille remains the play limit.
    const visitor=a===enc.south
    const spans=visitor?[[a,portal+1.8],[portal-1.8,b]]:[[a,b]]
    for(const [hi,lo] of spans as [number,number][]){
      const length=hi-lo,mid=(hi+lo)/2
      box(x-.63,h/2,mid,1,0,length,h,1.26,stoneTint,'ashlar')
      box(x-.64,.48,mid,1,0,length,.96,1.34,0x827969,'plinth')
      // Individually tinted, staggered courses at pedestrian height.
      for(let row=0;row<6;row++){
        const y=.96+(row+.5)*.405
        for(let j=0;j*.87<length+.435;j++){
          const first=j*.87-(row%2)*.435,last=Math.min(length,first+.87)
          const start=Math.max(0,first),width=last-start
          if(width<.025)continue
          const tone=[0xb4a693,0xb8ac99,0xbdae9c,0xb2a18b,0xafa08c][(row*17+j*13+row*j)%5]!
          box(x+.003,y,hi-start-width/2,1,0,width-.011,.397,.018,tone)
        }
      }
    }
    if(visitor){
      for(let j=0;j<42;j++){
        const u=3.6*((j+.5)/42-.5),head=2.7+Math.sqrt(3.24-u*u)
        box(x-.63,(head+h)/2,portal+u,1,0,3.6/42,h-head,1.26,stoneTint,'ashlar')
      }
    }
    box(x-.55,h-.15,z,1,0,w+.02,.3,1.5,cap,'ashlar')
    if(h<9)box(x+.07,h-1.37,z,1,0,w,.14,.22,0xac9578,'ashlar')
    if(h>9)box(x-6,h/2,z,1,0,w,h-.25,10,stoneTint,'ashlar')
  }
  for(const z of [-316,-328,-345,-355,-373,-395,-440,-482]){
    const h=z> -374?10.6:5.5
    box(x+.1,h/2,z,1,0,1.1,h,.34,0xb29a7d,'ashlar')
    box(x+.1,h,z,1,0,1.22,.21,.43,cap,'ashlar')
  }
  // Curved archivolts and individually cut timber leaves.
  function arch(z:number,y:number,r:number,base:number,wood:boolean){
    const v=x+.07
    for(let j=0;j<24;j++){
      const u=r*((j+.5)/12-1),h=y-base+Math.sqrt(r*r-u*u)
      box(v,base+h/2,z+u,1,0,r/12-.003,h,.08,wood?0x563e30:0x292929)
      if(wood&&j%3===1)for(const t of [.48,1.8,2.6])box(v+.05,t,z+u,1,0,.058,.058,.045,iron)
    }
    part(new TorusGeometry(r+.11,.145,8,36,Math.PI).rotateY(Math.PI/2),v+.08,y+.09,z,cap)
    for(const d of [-1,1]){
      box(v+.07,(y+base)/2,z+d*(r+.11),1,0,.3,y-base,.34,cap,'ashlar')
      box(v+.085,y,z+d*(r+.11),1,0,.48,.18,.46,cap,'ashlar')
    }
  }
  // Double archivolt, projecting keystone and recessed vermilion vestibule.
  for(const [r,t] of [[1.88,.125],[2.06,.056],[2.17,.04]] as const)
    part(new TorusGeometry(r,t,8,44,Math.PI).rotateY(Math.PI/2),x+.11,2.79,portal,cap)
  for(const sign of [-1,1]){
    box(x+.08,1.4,portal+sign*1.9,1,0,.28,2.8,.29,cap,'ashlar')
    for(const h of [.31,2.64,2.78])box(x+.11,h,portal+sign*1.92,1,0,.52,.125,.39,cap,'ashlar')
    box(x-3,2.72,portal+sign*1.92,1,0,.27,5.6,5.4,0x963e30)
    box(x-5.42,1.56,portal+sign*1.14,1,0,.21,3.14,.24,0x963e30)
    box(x-5.36,3.12,portal+sign*1.14,1,0,.42,.15,.32,cap)
  }
  box(x-3,.031,portal,1,0,3.62,.14,6,0x827462)
  box(x-5.76,2.8,portal,1,0,4,5.8,.28,0x963e30)
  box(x-5.55,1.58,portal,1,0,2.16,3.16,.11,0x30231f)
  for(let i=-10;i<=10;i++){
    const u=i*.17,h=2.68+Math.sqrt(3.24-u*u)
    box(x-.08,h/2,portal+u,1,0,.034,h,.04,iron)
  }
  for(const h of [.27,1.17,2.68])box(x-.05,h,portal,1,0,3.62,.056,.048,iron)
  for(let i=0;i<5;i++)box(x+.18,4.76+i*.135,portal,1,0,.24+i*.1,.132,.33,cap,'ashlar')
  arch(-337,3.7,1.39,0,true)
  arch(-337,9.1,.72,7.5,false)
  for(const z of [portal,-337]){
    box(x+.1,5.5,z,1,0,5.3,.23,.5,cap,'ashlar')
    box(x+.1,5.78,z,1,0,5,.28,.36,stoneTint,'ashlar')
  }
  arch(portal,6.8,.47,5.94,false)
  box(x+.25,5.94,portal,1,0,1.29,.16,.52,cap)
  box(x+.23,6.64,portal,1,0,.077,.93,.095,0xc6a46e)
  box(x+.23,6.81,portal,1,0,.57,.075,.095,0xc6a46e)
  part(new TorusGeometry(2.48,.17,8,36,Math.PI).rotateY(Math.PI/2),x+.14,5.69,portal,stoneTint)
  // Fill the curved crest to the underside of its moulding.
  for(let j=0;j<32;j++){
    const u=5*((j+.5)/32-.5),h=Math.sqrt(6.25-u*u)
    box(x-.53,5.7+h/2,portal+u,1,0,5/32,h,1.04,stoneTint,'ashlar')
  }
  for(const dz of [-1,1]){
    for(const [z,r,h] of [[portal,2.25,5.4],[-337,2.05,5.35]] as const){
      box(x+.13,h/2,z+dz*r,1,0,.34,h,.35,stoneTint,'pier')
      for(const y of [.36,h-.18])box(x+.16,y,z+dz*r,1,0,.5,.35,.43,cap,'ashlar')
    }
  }
  for(const z of [-337]){
    box(x+.123,1.35,z,1,0,.045,2.7,.03,iron)
    for(const dz of [-.19,.19])box(x+.153,1.42,z+dz,1,0,.078,.21,.06,iron)
  }
  // Campanario with open belfry, stepped cornices, cap and iron cross.
  const tx=x-3.2,tz=-320
  box(tx,7,tz,1,0,6.5,14,6.5,stoneTint,'ashlar')
  for(const h of [13.3,14,18.6,19])box(tx,h,tz,1,0,7.1,.34,7.1,cap,'ashlar')
  for(const u of [-2.25,2.25])for(const v of [-2.25,2.25])
    box(tx+u,16.3,tz+v,1,0,1.55,4.4,1.55,stoneTint,'ashlar')
  for(let side=0;side<4;side++){
    const yaw=side*Math.PI/2
    part(new TorusGeometry(1.5,.16,8,28,Math.PI).rotateY(yaw),
      tx+Math.sin(yaw)*3,16.72,tz+Math.cos(yaw)*3,cap)
  }
  part(new CylinderGeometry(.47,.92,1.55,16),tx,16.1,tz,0x554335)
  for(const [cx,cz,h,r] of [[tx,tz,19,3], [x-6.1,-366,14,5.7]] as const){
    if(cx!==tx)part(new CylinderGeometry(r,r,3.1,16),cx,h-1.55,cz,stoneTint)
    part(new SphereGeometry(r,32,14,0,Math.PI*2,0,Math.PI/2).scale(1,.74,1),cx,h,cz,cap)
    box(cx,h+r*.74+.7,cz,1,0,.096,1.8,.096,iron)
    box(cx,h+r*.74+1,cz,1,0,.94,.09,.09,iron)
  }
  // Recessed end elevations beyond the safety rails.
  for(const s of sides)if(s.sign<0)for(const c of s.gaps)
    box(s.limit+s.sign*5,4,c.z,1,0,2*half+12,8,2,0xddceb8,'ashlar')
  box(-57,4,end-12,0,1,46,8,2,stoneTint,'ashlar')
  for(const p of planters){
    for(let j=0;j<6;j++)box(p.x,.056+j*.11,p.z,1,0,1.55,.098,1.1,0x853e2b)
    box(p.x,.66,p.z,1,0,1.45,.04,1,0x30231f)
  }
  plantTrees(group,planters.map(({x,z},i)=>({x,z,y:roadY(z)+.67,size:.32+i%3*.035,yaw:i*2})))
  for(const {x,z,sign} of lamps){
    part(new CylinderGeometry(.05,.083,5.1,8),x,2.61,z,0x54575a)
    part(new BoxGeometry(1.16,.078,.078),x-sign*.55,5.14,z,0x54575a)
    part(new BoxGeometry(.68,.13,.32),x-sign*1.2,5.14,z,0x404044)
    part(new BoxGeometry(.59,.055,.26),x-sign*1.2,5.05,z,0xffedc5)
  }
  const mesh=m.mesh(wall),pos=mesh.geometry.getAttribute('position')
  for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+roadY(pos.getZ(i)))
  add(mesh)
  add(new Mesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true})))
  return {group,lights:lamps.map(l=>({x:l.x-l.sign*1.2,z:l.z}))}
}
