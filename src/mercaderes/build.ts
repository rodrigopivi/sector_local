import {BufferGeometry,Float32BufferAttribute,Group,type MeshStandardMaterial} from 'three/webgpu'
import {coursedStone,facadeWriter,streetBatch,windowGlass} from '../streetFacade'
import {shopSigns} from '../santaCatalina/shops'
import {cornerWrap,streetLevel} from '../passageLayout'
import {clearWidth,seam} from './layout'
import {market,runs,marketRoute} from './route'

// Fill the cut in terraces.cobbles and extend the view past the rail.
// Outside the street, the apron ends beneath the building backs.
export function marketPaving(){
  const positions:number[]=[],indices:number[]=[]
  const xs=Array.from({length:25},(_,i)=>seam.x+market.blendRun*i/24)
  xs.push(market.taperStart,market.taperEnd,150,marketRoute.face,635)
  const zs=[seam.north,-70.32,-70.1,seam.south]
  for(const x of xs)for(const z of zs){
    const y=x===seam.x?cornerWrap(x,z):market.floor(x,z)
    const k=positions.length/3,n=zs.length
    positions.push(x,y??streetLevel,z)
    if(k>=n && k%n)indices.push(k-n-1,k-n,k,k-n-1,k,k-1)
  }
  // Outside the old ground plane, cover the arms and the visible
  // continuation behind each limit without duplicating the centre slabs.
  for(const [lo,hi] of [[-139,seam.north],[seam.south,12]] as const){
    const k=positions.length/3
    for(const x of [150,635])positions.push(x,streetLevel,lo,x,streetLevel,hi)
    indices.push(k,k+1,k+3,k,k+3,k+2)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Provisional lots. Vary height, bay spacing and shop depth while keeping
// continuous timber galleries distinct from the stucco balcony houses.
const north=[
  [10.8,14,0xf4e6ce],[7.9,5,0xe0b374],
  [5.6,7,0xe9ddcb],[9.4,10,0xf4ead8],
  [12.2,8,0xeec16c],[8.3,17,0xf4eade],[6.1,4,0xdbad90]
] as const
const south=[
  [12.7,2,0xe6a081],[10.2,7,0xe8d4bc],
  [8.5,13,0xf5e6cc],[5.6,11,0xe0cfae],
  [9.2,16,0xc1cfcb],[11.6,19,0xe1b796],[8.8,22,0xf7ebd6]
] as const

export function marketBuildings(source:MeshStandardMaterial){
  const group=new Group(),lights:{x:number,z:number}[]=[]
  group.name='Calle Mercaderes'
  const signs=shopSigns()
  const stone=source.clone()
  stone.vertexColors=true
  const material=coursedStone(stone),glass=windowGlass()
  // Separate buffers let the frustum reject whole blocks on the return.
  for(const [index,j] of market.crossings.entries()){
    const masonry=streetBatch(true),panes=streetBatch(false,true)
    const front=facadeWriter(masonry,panes,true,signs)
    const counts={north:0,south:0}
    for(const {a,b,nx,nz,side,block} of runs){
      if(block!==index+1)continue
      // The corner mass and the end of Flores already enclose the entrance.
      const start=Math.max(a.x,side==='north'?86.6:89.7)
      const end=b.x
      const length=(end-start)/Math.abs(nz)
      // Recessed gratings along the clear walking strips. Leave the
      // sloped return free and keep all metal within the ground tolerance.
      const drainStart=Math.max(a.x,seam.x+market.blendRun)
      const drainLength=(b.x-drainStart)/Math.abs(nz)
      const dx=(drainStart+b.x)/2
      const dz=a.z-(dx-a.x)*nx/nz
      masonry.box(dx+nx*clearWidth,-.016,dz+nz*clearWidth,nx,nz,drainLength,.04,.13,0x504b42)
      const slots=Math.floor(drainLength/3)
      for(let k=0;k<slots;k++){
        const u=(k+.5-slots/2)*drainLength/slots
        for(let j=-4;j<=4;j++){
          const t=u+j*.04
          masonry.box(dx+nx*clearWidth+nz*t,-.007,dz+nz*clearWidth-nx*t,nx,nz,.023,.028,.106,0x21201b)
        }
      }
      const count=index===0?(b.x===j.x0?3:2):Math.max(1,Math.round(length/15))
      const lots=side==='north'?north:south
      const step=length/count
      for(let i=0;i<count;i++){
        const [h,seed,color]=lots[(counts[side]++ + index*2)%lots.length]!
        const x=start+(i+.5)*step*Math.abs(nz),z=a.z-(x-a.x)*nx/nz
        front(x,z,nx,nz,step,h,seed+index*7,true,0,color)
        masonry.box(x-nx*4,h/2-.2,z-nz*4,nx,nz,step,h,6,color,'ashlar')
        // Wrought iron lamp at the leading edge of the property.
        const u=step*.5-.72
        const lamp=(v:number,y:number,w:number,height:number,d:number,tint=0x292929)=>
          masonry.box(x+u*nz+v*nx,y,z-u*nx+v*nz,nx,nz,w,height,d,tint)
        lamp(.18,3.57,.16,.57,.25)
        lamp(.69,3.82,.065,.07,1.1)
        lamp(1.14,3.67,.045,.27,.045)
        lamp(1.14,3.52,.43,.09,.43)
        lamp(1.14,3.59,.28,.075,.28)
        lamp(1.14,3.27,.28,.42,.28,0xffdda2)
        lamp(1.14,3.02,.36,.08,.36)
        for(const s of [-1,1])masonry.box(x+(u+s*.15)*nz+nx*1.14,3.27,z-(u+s*.15)*nx+nz*1.14,nx,nz,.03,.45,.32,0x292929)
        lights.push({x:x+u*nz+1.14*nx,z:z-u*nx+1.14*nz})
      }
    }
    // Turn each corner into its cross street. The more distant bays
    // frame views past the barriers, including both sides of Colón.
    for(const sign of [-1,1]){
      const side=sign===1?'north':'south'
      for(const x of [j.x0,j.x1]){
        const nx=x===j.x0?1:-1
        const start=market.section(j.terminal?Math.min(x,j.x):x)[side],end=sign===1?j.z0:j.z1
        const [height,seed,color]=(sign===1?north:south)[(index*2+(nx===1?3:1))%7]!
        front(x,(start+end)/2,nx,0,Math.abs(end-start),height,seed+index,true,0,color)
        front(x,end-sign*17,nx,0,34,7.6,index+13,false)
      }
      if(j.terminal)front(j.x1+31,market.section(j.x)[side],0,sign,62,9.6,sign+9,false)
    }
    // Flush inlaid stone bands mark the road edges and the cycle lane.
    const mark=(x:number,z:number,w:number,d:number,color:number)=>
      masonry.box(x,-.009,z,0,1,w,.024,d,color)
    for(const x of [j.x0+clearWidth,j.x1-clearWidth]){
      for(const z of [j.z0+6,j.z1-6])mark(x,z,.09,12,0xc5a064)
    }
    if(j.cycle)for(const sign of [-1,1]){
      const x=j.cycle.x+sign*j.cycle.width/2
      for(let z=j.z0+.75;z<j.z1;z+=1.5)mark(x,z,.075,.88,0xede2c3)
    }
    // Keep the three unverified south passages sealed behind iron gates.
    for(const c of market.corridors){
      if(c.x<market.lots[index*2]!.x0 || c.x>j.x0)continue
      masonry.box(c.x,1.48,c.z-.22,0,-1,2.65,2.98,.055,0x382d27)
      for(let i=-8;i<=8;i++)masonry.box(c.x+i*.155,1.48,c.z-.265,0,-1,.035,2.94,.04,0x151719)
      for(const y of [.13,.93,2.8])masonry.box(c.x,y,c.z-.29,0,-1,2.64,.07,.05,0x191b1b)
    }
    for(const mesh of [masonry.mesh(material),panes.mesh(glass)]){
      mesh.castShadow=mesh.receiveShadow=true
      mesh.geometry.translate(0,streetLevel,0)
      group.add(mesh)
    }
  }
  const lettering=signs.build(()=>streetLevel)
  if(lettering)group.add(lettering)
  return {group,lights}
}
