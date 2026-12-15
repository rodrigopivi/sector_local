import {
  BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, PlaneGeometry,
  MeshStandardMaterial, type Material,
} from 'three/webgpu'
import { weathered } from './stone'

// Metres, provisional. Keep the cross streets open past the ends of the portals.
// Each tuple gives the inner corner and the height of its first parapet.
const corners = [[-57,-74,9.3],[66,-72,12.2],[-56,57,8.6],[66,58,10.4]] as const
const washes=[0xeee4d4,0xd6b18a,0xfff9eb,0xbcb8aa,0xe0c3a5,0xe4ddd0]
const trim=0xfff6e5, iron=0x292929
const unit=new BoxGeometry()
const pane=new PlaneGeometry()
type Infill='pier'|'head'|'sill'
const joinery=[0x563e30,0x36504b,0x67402c,0x40494c]

// Bake in street coordinates. Use world-scale UVs even on the narrow reveals.
// Only the outward face is needed for glazing and thin joinery.
function batch(){
  const xyz:number[]=[], rgb:number[]=[], normals:number[]=[], uv:number[]=[], indices:number[]=[]
  const color=new Color()
  function box(x:number,y:number,z:number,nx:number,nz:number,w:number,h:number,d:number,tint:number,infill?:Infill){
    let start=xyz.length/3
    color.setHex(tint)
    const geometry=d?unit:pane
    const {position,normal}=geometry.attributes
    // Both primitives use four vertices and six indices per flat face.
    // Infill backs and buried horizontal joins are hidden by adjoining stone.
    for(let face=0;face<position!.count;face+=4){
      const ny=normal!.getY(face)
      if(infill && (normal!.getZ(face)<0 || (ny && (infill==='pier' ||
        (ny>0 && infill==='head') || (ny<0 && infill==='sill')))))continue
      for(let i=face;i<face+4;i++){
        const u=position!.getX(i)*w, v=position!.getZ(i)*d
        const a=normal!.getX(i), b=normal!.getZ(i)
        const X=x+u*nz+v*nx,Y=y+position!.getY(i)*h,Z=z-u*nx+v*nz
        xyz.push(X,Y,Z)
        normals.push(a*nz+b*nx,normal!.getY(i),-a*nx+b*nz)
        // Dim the inside of each reveal and the strip just below a cornice.
        const shade=!infill ? 1 : v<0 ? .42 : infill==='head' && Y>y ? .68 : 1
        rgb.push(color.r*shade,color.g*shade,color.b*shade)
        uv.push((a?v:b?u:X)/3+x*.23,(a||b?Y:Z)/3+z*.13)
      }
      const offset=face/4*6
      for(let i=offset;i<offset+6;i++)indices.push(start+geometry.index!.getX(i)-face)
      start+=4
    }
  }
  function mesh(material:Material){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3))
    g.setAttribute('normal',new Float32BufferAttribute(normals,3))
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    return new Mesh(g,material)
  }
  return {box,mesh}
}

export function streets(source:MeshStandardMaterial){
  const root=new Group()
  const stone=source.clone()
  stone.vertexColors=true
  const wall=weathered(stone)
  const lights=batch()
  // Split by quadrant for frustum culling. The far terraces share a fifth mesh.
  let masonry=batch()
  function flush(){
    const mesh=masonry.mesh(wall)
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
    masonry=batch()
  }
  function front(x:number,z:number,nx:number,nz:number,width:number,h:number,seed:number,near:boolean){
    function piece(u:number,y:number,v:number,w:number,height:number,d:number,color:number,lit=false,infill?:Infill){
      const target=lit?lights:masonry
      target.box(x+nz*u+nx*v,y,z-nx*u+nz*v,nx,nz,w,height,d,color,infill)
    }
    const tint=!near && seed%4===1 ? 0xc5bc94 : washes[seed%washes.length]!
    const count=Math.round(width/(near?3.65:4.65)), span=width/count
    const floors=h>11?3:2, rise=h/floors
    piece(0,h/2,-.85,width,h,1.028,tint)
    piece(0,h-.32,.04,width+.21,.27,.54,trim)
    piece(0,h,.03,width+.32,.12,.78,trim)
    piece(0,.31,.02,width,.62,.18,0x897d70)
    for(let level=0;level<floors;level++){
      const base=level*rise
      if(level)piece(0,base,.05,width,.17,.34,trim)
      const sill=level ? .68:.12, head=rise-.78
      const middle=base+(head+sill)/2
      const w=level?1.28+(seed%3)*.18:2.08
      piece(0,base+head+.39,-.16,width,.78,.36,tint,false,'head')
      piece(0,base+sill/2,-.16,width,sill,.36,tint,false,'sill')
      for(let i=0;i<=count;i++){
        const u=(i-count/2)*span
        const edge=i===0||i===count
        const pier=(span-w)/(edge?2:1)
        piece(u+(i===0?1:i===count?-1:0)*pier/2,middle,-.16,pier,head-sill,.36,tint,false,'pier')
        if(i===count)break
        const c=u+span/2, lit=(seed+level*3+i*7)%5===0
        const frame=joinery[(seed+level)%joinery.length]!
        const transom=base+head-.53
        // Recess glazing behind the wood. Ground-floor light comes through
        // the fanlight only, leaving the paired door panels opaque.
        piece(c,middle,-.329,w,head-sill,0,level?0x263134:0x30231f)
        if(lit)piece(c,level?middle:transom+.265,-.318,w-.13,level?head-sill-.12:.48,0,0x725338,true)
        piece(c,middle,-.28,.093,head-sill,0,frame)
        piece(c,transom,-.27,w,.105,0,frame)
        const balcony=near && level===1 && (seed+i)%3!==1
        if(!level){
          for(const sign of [-1,1]){
            piece(c+sign*w*.25,(base+sill+transom)/2,-.295,w*.425,transom-base-sill-.24,0,frame)
          }
          piece(c,base+1.03,-.26,w,.115,0,iron)
        }else{
          if(!balcony)piece(c,base+sill-.045,.115,w+.35,.135,near ? .37 : 0,trim)
          if((seed+i)%3===1)piece(c,middle,-.25,w,.074,0,frame)
        }
        if(!near){
          piece(c,base+head+.09,.06,w+.43,.18,0,trim)
          for(const sign of [-1,1])piece(c+sign*(w+.12)/2,middle,.045,.12,head-sill,0,trim)
          continue
        }
        piece(c,base+head+.1,.08,w+.52,.2,.27,trim)
        for(const sign of [-1,1])piece(c+sign*(w+.16)/2,middle,.05,.16,head-sill,.17,trim)
        if(balcony){
          const y=base+sill
          piece(c,y,.32,w+.57,.17,.89,0xb0a698)
          piece(c,y+1,.75,w+.5,.085,.08,iron)
          for(let k=-5;k<=5;k++)piece(c+k*(w+.42)/10,y+.53,.75,.053,.96,0,iron)
        }
      }
    }
  }
  corners.forEach(([x,z,h],i)=>{
    const sx=Math.sign(x),sz=Math.sign(z)
    // Two elevations meet at the corner. Step their neighbours back independently.
    for(const [offset,span,setback,height] of [[0,15,0,h],[15,12,.8,7.8],[27,18,.35,10.6]] as const){
      const mid=offset+span/2
      front(x+sx*mid,z+sz*setback,0,-sz,span,height,i*2+offset,true)
      front(x+sx*setback,z+sz*mid,-sx,0,span,height,i*2+offset+2,true)
    }
    // The street narrows beyond the landmark. Turn both sides back into
    // the next block so the far elevation is visible through a smaller gap.
    const inner=x-10*sx, outer=x-2*sx
    const end=z+sz*28
    front(inner-7*sx,end,0,-sz,14,11.8-i*.65,i+5,true)
    front(inner,end+10*sz,sx,0,20,11.8-i*.65,i+7,true)
    front(outer+5*sx,end-9*sz,0,-sz,10,8.5+i,i+3,true)
    front(outer,end+sz*4,-sx,0,26,8.5+i,i+1,true)
    flush()
  })
  // Continue beyond the sightlines with a second rank of lower roofs.
  for(const sign of [-1,1]){
    for(let i=-5;i<=5;i++){
      const seed=i+5+(sign+1)*4
      const depth=130,h=6.9+seed*7%5
      front(i*24,sign*depth,0,-sign,24,h,seed,false)
      front(sign*depth,i*24,-sign,0,24,h,seed+3,false)
    }
  }
  flush()
  root.add(lights.mesh(new MeshStandardMaterial({vertexColors:true,emissive:0xa96025})))
  return root
}
