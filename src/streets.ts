import {westGrade} from './elevations'
import {openedMoran} from './moran/mode'
import {mercedCorner,openedAgustin,openedBolognesi} from './bolivar/mode'
import { approaches, lane, setback } from './passageLayout'
import { cathedralBlock } from './passage'
import {Group, type Material, type MeshStandardMaterial} from 'three/webgpu'
import {weathered} from './stone'
import {streetBatch as batch, coursedStone, windowGlass, facadeWriter} from './streetFacade'
export type {StreetBatch} from './streetFacade'

// Metres, provisional. Keep the cross streets open past the ends of the portals.
// Each tuple gives the inner corner and the height of its first parapet.
const corners = [[approaches[0].x,approaches[0].z,9.3],[approaches[1].x,approaches[1].z,12.2],[-56,mercedCorner,8.6],[66,58,10.4]] as const
/** With walkIn, the middle door of the house from X 2 to 19 is a hole for the cafe (ENV_60). */
export function streets(source:MeshStandardMaterial,walkIn=false){
  const root=new Group()
  const stone=source.clone()
  stone.vertexColors=true
  const wall=coursedStone(stone)
  const glazing=batch(false,true)
  // Split by quadrant for frustum culling. The far terraces share a fifth mesh.
  let masonry:ReturnType<typeof batch>
  function flush(material:Material){
    const mesh=masonry.mesh(material)
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  let front:ReturnType<typeof facadeWriter>
  corners.forEach(([x,z,h],i)=>{
    masonry=batch(true)
    front=facadeWriter(masonry,glazing)
    const sx=Math.sign(x),sz=Math.sign(z)
    if(openedMoran&&i===3){
      // La Compañía stands here (ENV_74). Keep only the far west side of Álvarez Thomas.
      const inner=x-10*sx,end=z+sz*28
      front(inner-7*sx,end,0,-sz,14,11.8-i*.65,i+5,true)
      // It ends where the first house of the street begins (ENV_90).
      front(inner,end+9*sz,sx,0,18,11.8-i*.65,i+7,true)
      flush(wall)
      return
    }
    // Two elevations meet at the corner. Step their neighbours back independently.
    for(const [offset,span,inset,height] of [[0,15,0,h],[15,12,.8,7.8],[27,18,.35,10.6]] as const){
      const mid=offset+span/2
      if(i!==1 && !(openedAgustin&&i===0) && !(openedBolognesi&&i===2) || offset===0)front(x+sx*mid,z+sz*inset,0,-sz,span,height,i*2+offset,true,offset===0?sx*sz:0)
      if(z<0 && offset===27)continue
      const width=z<0 && offset===15?z-15-setback:span
      front(x+sx*inset,z+sz*(offset+width/2),-sx,0,width,height,i*2+offset+2,true,offset===0?-sx*sz:0)
    }
    if(z<0){
      const {outer}=approaches[i]!
      // Turn the outer building line back at the setback. Keep both
      // junctions clear all the way to the northern street closures.
      front(outer,setback-8, -sx,0,16,10.6,i*2+29,true)
      front(outer,setback-21,-sx,0,10,8.5+i,i+1,true)
      flush(wall)
      return
    }
    // The street narrows beyond the landmark. Turn both sides back into
    // the next block so the far elevation is visible through a smaller gap.
    const inner=x-10*sx, outer=x-2*sx
    const end=z+sz*28
    front(inner-7*sx,end,0,-sz,14,11.8-i*.65,i+5,true)
    front(inner,end+10*sz,sx,0,20,11.8-i*.65,i+7,true)
    front(outer+5*sx,end-9*sz,0,-sz,10,8.5+i,i+3,true)
    front(outer,end+sz*4,-sx,0,26,8.5+i,i+1,true)
    flush(wall)
  })
  masonry=batch(true)
  front=facadeWriter(masonry,glazing)
  cathedralBlock(masonry)
  for(const [a,b,h,seed] of [[-50,-34,6.1,2],[-34,-15,5.35,7],[-15,2,7.8,5],
    [2,19,5.6,3],[19,35,6.45,9],[35,48,8.8,6],[48,58,7.4,1]] as const)
    front((a+b)/2,lane.shops,0,1,b-a,h,seed,true,0,undefined,undefined,undefined,walkIn&&a===2)
  flush(wall)
  root.children.at(-1)!.name='Pasaje de la Catedral'
  masonry=batch()
  front=facadeWriter(masonry,glazing)
  // Continue beyond the sightlines with a second rank of lower roofs.
  for(const sign of [-1,1]){
    // Split some 24 m runs into two narrower properties. Keep the setback
    // smaller than the wall depth so the returns always overlap.
    function terrace(x:number,z:number,nx:number,nz:number,h:number,seed:number){
      // The cafe reaches back to Z −134.7, through the two rows behind it.
      const back=walkIn && nz>0 && z=== -130
      if(seed%3===0){
        if(back && x===24)z-=6
        front(x,z,nx,nz,24,h,seed,false)
        return
      }
      const step=seed%2 ? .76 : .42
      const next=seed%4===1 ? 5.05 : h>9 ? h-1.62 : h+2.14
      front(x-4.8*nz,z+4.8*nx,nx,nz,14.4,h,seed,false)
      if(back && x===0)z-=6
      front(x+7.2*nz-step*nx,z-7.2*nx-step*nz,nx,nz,9.6,next,seed+2,false)
    }
    for(let i=-5;i<=5;i++){
      const seed=i+5+(sign+1)*4
      const depth=130,h=6.9+seed*7%5
      // Open the north backdrop for both northbound streets.
      if(sign>0 || Math.abs(i)!==2 && Math.abs(i)!==3)terrace(i*24,sign*depth,0,-sign,h,seed)
      // Frame the continuation beyond Colón, clear of all four blocks.
      // General Morán runs through two of them on this side.
      // San Agustín and the houses behind it take the place of these (ENV_84).
      if(openedAgustin && sign<0 && (i<=0 || openedBolognesi))continue
      if(!(openedMoran && sign>0 && (i===2 || i===3)))terrace(sign>0 && (i===-3 || i===-2)?634:sign*depth,i*24,-sign,0,h,seed+3)
    }
  }
  flush(weathered(stone))
  root.add(glazing.mesh(windowGlass()))
  // Extend the buried courses below the descending west end. Keep
  // lintels and the upper storeys level.
  for(const child of root.children){
    if(!('geometry' in child))continue
    const pos=(child as import('three/webgpu').Mesh).geometry.getAttribute('position')
    for(let i=0;i<pos.count;i++)if(pos.getY(i)<.14)
      pos.setY(i,pos.getY(i)+westGrade(pos.getX(i),pos.getZ(i)))
  }
  return root
}
