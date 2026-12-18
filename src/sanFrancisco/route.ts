import {streetBatch,coursedStone,windowGlass,facadeWriter} from '../streetFacade'
import {BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, SphereGeometry, type Material} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {district, routeBase, churchLevel, gardenLevel, precinct, frontageCount, walls, props, gardenRail, rails, groves, marker, type DistrictBuilder} from './contracts'
import {streetLevel} from '../passageLayout'

// Indexed strips follow the moving curbs. Subdivide at every ramp and
// intersection, leaving the original wet cobbles visible at zero rise.
export function routeWalks(){
  const pos:number[]=[],indices:number[]=[]
  const {crossings,profile,section}=district
  function strip(near:number,far:number,step:number,columns:(z:number)=>number[]){
    const rows=Math.ceil((near-far)/step)
    for(let j=0;j<=rows;j++){
      const z=j===rows?far:near-(near-far)*j/rows
      const xs=columns(z)
      for(const [i,x] of xs.entries()){
        const b=pos.length/3,a=b-xs.length
        pos.push(x,routeBase(x,z)??streetLevel,z)
        if(!i||!j)continue
        for(const tri of [[a-1,a,b],[a-1,b,b-1]]){
          if(tri.some(k=>pos[k*3+1]!>section(pos[k*3+2]!).street+.00001))indices.push(...tri)
        }
      }
    }
  }
  const start=profile.blendStart,end=precinct.south
  const cuts=[end+profile.cross.Zela.walk-profile.curbRun,end+profile.cross.Zela.walk,start,start-profile.ramp,start-profile.blendLength,...crossings.flatMap(c=>
    [c.zone.z1+2,c.zone.z1,c.z,c.zone.z0+.8,c.zone.z0,c.zone.z0-2])].filter(z=>z>=end).sort((a,b)=>b-a)
  for(let i=1;i<cuts.length;i++){
    const near=cuts[i-1]!,far=cuts[i]!,mid=(near+far)/2
    const junction=crossings.find(c=>mid<=c.zone.z1&&mid>=c.zone.z0)
    const rounded=crossings.some(c=>mid<=c.zone.z1+2&&mid>=c.zone.z0-2)
    for(const left of [true,false]){
      const side=left?-1:1
      strip(near,far,rounded ? .1 : mid>start-profile.blendLength ? .5 : 2,z=>{
        const [w,l,r,e]=section(z).edges
        const curb=left?l:r,wall=left?w:e
        const limit=junction?junction.closures[left?0:1]!.at:wall
        const width=Math.abs(limit-curb)
        const xs=[curb,curb+side*profile.curbRun]
        if(rounded)for(let d=.3;d<Math.min(4,width);d+=.1)xs.push(curb+side*d)
        xs.push(limit)
        return left?xs.reverse():xs
      })
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Replace these study masses with the four detailed builders in ENV_38.
// Batch masonry and accents separately, using metre-scale stone UVs.
export const routePreview:DistrictBuilder=({layout,stone,plantTrees})=>{
  const group=new Group()
  group.name='Calle San Francisco'
  const ashlar:BufferGeometry[]=[],details:BufferGeometry[]=[]
  const lime=0xfff4dc,brick=0xa45c3f,iron=0x302c2a,wood=0x784632
  function add(g:BufferGeometry,color:number,masonry=false){
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv')
    const rgb=new Float32Array(p.count*3),c=new Color(color)
    for(let i=0;i<p.count;i++){
      c.toArray(rgb,i*3)
      if(masonry)uv.setXY(i,(p.getX(i)*n.getZ(i)-p.getZ(i)*n.getX(i))/3,p.getY(i)/3)
    }
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    ;(masonry?ashlar:details).push(g.index?g.toNonIndexed():g)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,yaw=0,masonry=false){
    add(new BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z),color,masonry)
  }
  for(const b of walls.slice(frontageCount)){
    if(b.depth===.15||b===gardenRail)continue
    const {x,z,width:w,depth:d,yaw,top:h}=b
    box(x,h/2-.02,z,w,h+.04,d,lime,yaw,true)
    box(x,h,z,w+.24,.24,d+.12,0xcdbaa1,yaw)
    box(x,.23,z,w+.07,.5,d+.035,0x69605a,yaw)
  }
  // The layout samples the wall every few metres. Combine consecutive
  // collinear samples into houses, retaining bends and short final returns.
  const source=stone.clone()
  source.vertexColors=true
  const wall=coursedStone(source),glass=windowGlass()
  for(const leg of new Set(layout.frontages.map(f=>f.leg))){
    const masonry=streetBatch(true),panes=streetBatch(false,true)
    const front=facadeWriter(masonry,panes,true)
    for(const [i,f] of layout.frontages.entries()){
      if(f.leg!==leg)continue
      const sign=f.side==='left'?1:-1
      const line=f.line
      for(let j=0;j<line.length-1;){
        const a=line[j]!
        let k=j+1
        while(k<line.length-1){
          const b=line[k]!,c=line[k+1]!
          const deviation=Math.abs(b.x-a.x-(c.x-a.x)*(b.z-a.z)/(c.z-a.z))
          if(c.z<b.z-2 && (deviation>.005 || a.z-b.z>=10+5*((i+j)%3)))break
          k++
        }
        const b=line[k]!,length=Math.hypot(a.x-b.x,a.z-b.z)
        const nx=sign*(a.z-b.z)/length,nz=-sign*(a.x-b.x)/length
        front((a.x+b.x)/2,(a.z+b.z)/2,nx,nz,length,f.roof-.12,i*17+j,true)
        j=k
      }
    }
    const block=masonry.mesh(wall)
    block.name=leg
    block.castShadow=block.receiveShadow=true
    const windows=panes.mesh(glass)
    for(const mesh of [block,windows]){
      const p=mesh.geometry.getAttribute('position')
      for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+layout.section(p.getZ(i)).street-streetLevel)
      group.add(mesh)
    }
  }
  // Close the return from the passage shop to the first new frontage.
  box(57.6,3.4,-126,.8,6.84,2,lime,0,true)
  for(const c of layout.crossings)for(const end of c.closures){
    const s=end.at<c.zone.x0?-1:1
    box(end.at+s*6,4,c.z,1,8.1,16,lime,0,true)
  }
  const {east,south,divide,front}=precinct
  const startChurch=[ashlar.length,details.length]
  const {tower,portal}=layout.church
  const x=portal.x,z=front
  // A single west bell tower, recessed arch, oculus and warm central portal.
  box((east+divide)/2,7,z-6.5,east-divide,14,11.5,lime,0,true)
  box(x,14.3,z-1.05,11,.8,2,lime,0,true)
  add(new CylinderGeometry(3.3,3.3,1.5,32).rotateX(Math.PI/2).translate(x,13.3,z-.81),lime,true)
  add(new CylinderGeometry(.59,.59,.3,24).rotateX(Math.PI/2).translate(x,13.45,z+.13),iron)
  for(const s of [-1,1]){
    box(x+s*3.5,10.5,z+.06,2.1,3.3,.22,brick)
    box(x+s*3.5,10.5,z+.2,1.72,2.92,.14,iron)
    for(const h of [8.88,12.16])box(x+s*3.5,h,z+.19,2.58,.18,.48,brick)
    for(let j=-3;j<=3;j++)box(x+s*3.5+j*.22,10.5,z+.29,.04,2.95,.05,0x655a50)
    for(const d of [2.24,4.6])box(x+d*s,3.42,z+.25,.48,6.88,.62,brick)
    box(x+s*3.4,2.48,z+.13,1.45,3.82,.34,wood)
    add(new BoxGeometry(5.4,.23,.4).rotateZ(-s*.51).translate(x+s*2.35,7.79,z+.18),brick)
  }
  box(x,6.48,z+.23,10.3,.38,.74,brick)
  box(x,2,z+.14,4,4.05,.35,wood)
  add(new CylinderGeometry(2,2,.36,24).rotateX(Math.PI/2).translate(x,4,z+.12),wood)
  for(let j=0;j<19;j++){
    const angle=(j+.5)*Math.PI/19
    add(new BoxGeometry(.42,.37,.4).rotateZ(angle).translate(x+2.16*Math.cos(angle),4+2.16*Math.sin(angle),z+.24),brick)
  }
  box(x,2.95,z+.34,.05,5.91,.04,iron)
  for(let j=-4;j<=4;j++)for(let k=1;k<7;k++)box(x+j*.42,.7*k,z+.34,.064,.064,.06,iron)
  const top=tower.height
  for(const s of [-1,1])box(tower.x+s*2.25,(14+top-3)/2,tower.z,2,top-17,6.5,lime,0,true)
  for(const y of [14,top-3])box(tower.x,y,tower.z,7,.55,7,0xcebea7)
  add(new CylinderGeometry(.48,.94,1.32,16).translate(tower.x,top-5,tower.z),0x594c36)
  box(tower.x,top-4,tower.z,.16,2,.16,iron)
  add(new SphereGeometry(2.5,16,8).scale(1,.65,1).translate(tower.x,top-3,tower.z+1),0xc1b098)
  box(tower.x,top-.85,tower.z+1,.105,1.7,.105,iron)
  box(tower.x,top-.48,tower.z+1,.86,.11,.11,iron)
  for(const [a,b] of rails){
    for(const h of [.28,1.4])box((a+b)/2,h,south,b-a,.07,.08,iron)
    for(let k=a;k<=b;k+=.22)box(k,.825,south,.038,1.65,.038,iron)
  }
  for(const y of [.28,1.4])box(divide,y,gardenRail.z,.08,.07,gardenRail.depth,iron)
  for(let i=0;i<=35;i++)box(divide,.825,gardenRail.z-3.5+i*.2,.038,1.65,.038,iron)
  for(const [i,batch] of [ashlar,details].entries())
    for(const g of batch.slice(startChurch[i]))g.translate(0,churchLevel,0)
  // Garden massing and unobstructed central promenade.
  for(const p of groves)box(p.x,gardenLevel+.004,p.z,8,.035,9,0x60744a)
  plantTrees?.(group,groves.map(({x,z},i)=>({x,y:gardenLevel+.0215,z,yaw:i*2.4,size:.95+.05*(i%3)})))
  box(marker.x,gardenLevel+1,marker.z,1.8,2,1.8,0x64554c)
  add(new CylinderGeometry(.33,.55,2,10).translate(marker.x,gardenLevel+3,marker.z),0x4a4537)
  function batch(parts:BufferGeometry[],material:Material){
    const mesh=new Mesh(mergeGeometries(parts),material)
    mesh.receiveShadow=mesh.castShadow=true
    group.add(mesh)
  }
  const surface=stone.clone()
  surface.vertexColors=true
  batch(ashlar,surface)
  batch(details,new MeshStandardMaterial({vertexColors:true,roughness:.88}))
  return {group,solids:[...walls,...props]}
}
