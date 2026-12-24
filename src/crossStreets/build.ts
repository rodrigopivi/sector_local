import {shopSigns} from '../santaCatalina/shops'
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu'
import {coursedStone,facadeWriter,streetBatch,windowGlass} from '../streetFacade'
import {district} from '../sanFrancisco/contracts'
import {links,gradeEnd,base} from './layout'
import type {NorthPilot} from '../northPilot/build'

// Keep the middle open for the shared wet cobbles. Sample the same grade,
// ramp and kerb breakpoints as the feet, even on the tapered Zela approach.
export function crossWalks(){
  const pos:number[]=[],indices:number[]=[]
  for(const link of links)for(const {side,cuts:lots} of link.sides){
    const {start}=link
    const cuts=[start,start+1.8,...lots,gradeEnd].sort((a,b)=>a-b)
    const fixed=[0,.2,.4,.6,.8],n=fixed.length+2
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1]!,b=cuts[i]!,steps=Math.ceil((b-a)/(i===1?.1:.5))
      for(let j=0;j<=steps;j++){
        const x=a+(b-a)*j/steps
        const walk=link.widthAt(x,side)
        for(const d of [...fixed,walk-district.profile.curbRun,walk]){
          const z=link.edge(x,side)-side*d,k=pos.length/3
          pos.push(x,link.height(x,z),z)
          if(!j||!d)continue
          for(const tri of [[k-n-1,k-1,k],[k-n-1,k,k-n]]){
            if(tri.some(t=>pos[3*t+1]!>base(pos[3*t]!,pos[3*t+2]!)+.00001))
              indices.push(...(side>0?tri:tri.reverse()))
          }
        }
      }
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const washes=[0xe6dac8,0xd69a6e,0xe9dfd0,0xfff9eb,0xb8c4b7,0xeac57d,0xeadaca]
const heights=[5.3,9.6,5.7,8.2,5.45,10.25,5.1]
export function crossBuildings(source:MeshStandardMaterial,pilot?:NorthPilot){
  const signs=shopSigns()
  const group=new Group(),lights:{x:number,z:number}[]=[]
  group.name='Moral · Ugarte · Zela'
  const stone=source.clone()
  stone.vertexColors=true
  const wall=coursedStone(stone),glass=windowGlass()
  for(const [index,l] of links.entries()){
    const masonry=streetBatch(true),panes=streetBatch(false,true)
    const front=facadeWriter(masonry,panes,true,signs)
    for(const f of l.faces){
      const {nx,nz,x,z,length:w,lot:j}=f
      const seed=index*19+j*3+f.side*5+11
      const h=heights[seed%heights.length]!,tint=washes[(seed+index)%washes.length]!
      if(!pilot?.take(`${l.id}/${f.side}/${j}`,{x,z,nx,nz,width:w},(px,y,pz)=>y+base(px,pz)+.064,(m,g,s,p)=>{
        facadeWriter(m,g,true,s)(p.x,p.z,nx,nz,p.width,h,seed,true,0,tint,p.width===w?f.frontage:undefined)
        m.box(p.x-4*nx,h/2-.15,p.z-4*nz,nx,nz,p.width-.02,h,6,tint,'ashlar')
      // Keep the skyline of Ugarte and Zela. Moral was approved as it is.
      },l.id==='moral'||h<6?1:2)){
        front(x,z,nx,nz,w,h,seed,true,0,tint,f.frontage)
        masonry.box(x-4*nx,h/2-.15,z-4*nz,nx,nz,w-.02,h,6,tint,'ashlar') // Out of the plane of the wall behind the windows (ENV_90).
      }
      // Projecting iron brackets, a tapered shade and a glazed lantern.
      if(j%2===index%2){
        const px=x+nz*(w/2-.6),pz=z-nx*(w/2-.6)
        const fixture=(v:number,y:number,width:number,height:number,depth:number,c=0x292929)=>
          masonry.box(px+nx*v,y,pz+nz*v,nx,nz,width,height,depth,c)
        fixture(.15,3.78,.12,.52,.21)
        fixture(.58,3.96,.058,.055,1)
        fixture(1,3.79,.045,.32,.045)
        fixture(1,3.58,.44,.105,.44)
        fixture(1,3.65,.29,.08,.29)
        fixture(1,3.31,.28,.45,.28,0xffdda2)
        fixture(1,3.06,.36,.08,.36)
        for(const side of [-1,1])masonry.box(px+nx+nz*side*.15,3.3,pz+nz-nx*side*.15,nx,nz,.033,.44,.33,0x292929)
        lights.push({x:px+nx,z:pz+nz})
      }
    }
    for(const mesh of [masonry.mesh(wall),panes.mesh(glass)]){
      const p=mesh.geometry.getAttribute('position')
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i)
        p.setY(i,p.getY(i)+base(x,z)+.064)
      }
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
  }
  const lettering=signs.build((x,z)=>base(x,z)+.064)
  if(lettering)group.add(lettering)
  return {group,lights}
}
