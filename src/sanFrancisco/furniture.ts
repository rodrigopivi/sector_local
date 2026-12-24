import {BoxGeometry,Color,CylinderGeometry,Group,InstancedMesh,MeshStandardMaterial,Object3D,
  type BufferGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart,type Planting} from '../broadleaf'
import {gates} from '../passageLayout'
import type {DistrictBuilder,Solid} from './contracts'

type Spot=Planting & {pitch?:number}
const iron=0x374046,steel=0x72777a
const sides=[-1,1]
const box=(w:number,h:number,d:number)=>new BoxGeometry(w,h,d)

export const buildFurniture:DistrictBuilder=({layout,plantTrees})=>{
  const group=new Group(),solids:Solid[]=[],cameraBlockers:Solid[]=[],lights:Spot[]=[],trees:Spot[]=[],boxes:Spot[]=[],poles:Spot[]=[]
  group.name='Mobiliario de San Francisco'
  const matte=new MeshStandardMaterial({vertexColors:true,roughness:.83})
  const parts:BufferGeometry[]=[]
  function part(g:BufferGeometry,x:number,y:number,z:number,c:number){
    parts.push(tintedPart(g,x,y,z,c))
  }
  function repeat(name:string,spots:Spot[],material=matte){
    if(!spots.length){parts.length=0;return}
    // WebGL 2 guarantees 16 KiB per uniform block. Each matrix takes 64 bytes.
    const geometry=mergeGeometries(parts)
    for(let start=0;start<spots.length;start+=240){
      const chunk=spots.slice(start,start+240)
      const mesh=new InstancedMesh(geometry,material,chunk.length)
      mesh.name=name
      const pose=new Object3D()
      chunk.forEach(({x,y,z,yaw=0,pitch=0},i)=>{
        pose.position.set(x,y,z)
        pose.rotation.set(pitch,yaw,0,'YXZ')
        pose.updateMatrix()
        mesh.setMatrixAt(i,pose.matrix)
        mesh.setColorAt(i,new Color().setScalar(.86+.14*Math.cos(i*2.4)))
      })
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    parts.length=0
  }
  const {planters,curbRun}=layout.profile
  const width=Math.min(1,planters.width*.85),depth=1.42
  const gutter:Spot[]=[],paint:Spot[]=[],stripes:Spot[]=[]
  const [eyeX,,eyeZ]=layout.cameras[0]!.position
  const portal=layout.church.portal
  const viewX=(z:number)=>eyeX+(portal.x-eyeX)*(z-eyeZ)/(portal.z-eyeZ)
  for(const zone of layout.planters){
    const left=zone.side==='left',side=left?1:-1
    const curb=(z:number)=>layout.section(z).edges[left?1:2]
    const direction=(z:number)=>Math.atan2(curb(z+.5)-curb(z-.5),1)
    const slope=(z:number)=>Math.atan(layout.section(z-.5).street-layout.section(z+.5).street)
    // The long row is on the left. Short groups opposite frame the crossings.
    let index=0
    for(let z=zone.from-(left?1.3:3.8);z>zone.to+1;z-=5.1+.48*Math.sin(++index*4)){
      if(!left && index>1 && z>zone.to+7)continue
      const x=curb(z)+side*(planters.offset+planters.width/2)
      const y=layout.section(z).street,yaw=direction(z),n=boxes.length
      boxes.push({x,y,z,yaw,pitch:slope(z)})
      solids.push({x,z,width,depth,yaw,top:y+.71})
      const low=Math.abs(x-viewX(z))<1.02
      const shrub=low || n%4===2
      const size=low ? .096+.00024*(eyeZ-z) : shrub ? .18 : .265+.065*Math.sin(3.8*n)
      cameraBlockers.push({x,z,width,depth,yaw,top:y+.6+size*9})
      trees.push({x,y:y+.6,z,size,yaw:n*2.4})
      if(shrub)for(const s of sides)trees.push({x,y:y+.6,z:z+s*.37,size:low ? .086 : .134,yaw:n+s})
    }
    if(left)for(let z=zone.from-3;z>zone.to+2;z-=23){
      const x=curb(z)-curbRun-.21,y=layout.height(x,z)!
      if(Math.abs(x-viewX(z))<.22)continue
      poles.push({x,y,z})
      const pole={x,z,width:.28,depth:.28,top:y+5.7,yaw:0}
      solids.push(pole)
      cameraBlockers.push(pole)
      lights.push({x:x+1.62,y:y+5.56,z})
    }
    for(let z=zone.from+1;z>zone.to-1;z-=1){
      const yaw=direction(z),pitch=slope(z),x=curb(z)
      if(left)gutter.push({x:x+.121,y:layout.section(z).street+.006,z,yaw,pitch})
      if(Math.sin(z*31)>.91)continue
      const edge=x-side*(curbRun+.055)
      paint.push({x:edge,y:layout.height(edge,z)!+.005,z,yaw,pitch})
    }
  }
  // Each crossing runs across the cross street at a corner, in line with a
  // San Francisco sidewalk from curb to curb. Wider walks carry two bands.
  for(const c of layout.crossings){
    for(let z=c.road.z0+.45;z<c.road.z1-.15;z+=.76){
      const [a,b,e,f]=layout.section(z).edges,y=layout.section(z).street+.008
      for(const [from,to] of [[a,b],[e,f]] as const){
        const bands=Math.max(1,Math.round((to-from)/1.9))
        for(let k=0;k<bands;k++)stripes.push({x:from+(to-from)*(k+.5)/bands,y,z})
      }
    }
  }
  // Six stained boards around a dark liner, metal corner pins and an inset soil bed.
  part(box(width-.055,.61,depth-.055),0,.323,0,0x35251f)
  for(const s of sides){
    for(let j=0;j<6;j++){
      const y=.073+j*.115,c=[0xa74433,0x91352b,0xb64c39,0xa43a2f][j%4]!
      part(box(width,.102,.032),0,y,s*(depth-.032)/2,c)
      part(box(.032,.102,depth-.066),s*(width-.032)/2,y,0,c)
      for(const t of sides){
        part(box(.018,.018,.006),t*(width/2-.053),y,s*depth/2,steel)
        part(box(.006,.018,.018),s*width/2,y,t*(depth/2-.065),steel)
      }
    }
    // The cap stands 3 mm out, so it does not share the face of the boards (ENV_89).
    part(box(width+.006,.026,.075),0,.697,s*(depth-.069)/2,0x793226)
    part(box(.075,.026,depth-.145),s*(width-.069)/2,.697,0,0x793226)
  }
  repeat('Jardineras',boxes)
  plantTrees?.(group,trees)
  part(new CylinderGeometry(.038,.065,5.25,10),0,2.625,0,steel)
  part(new CylinderGeometry(.103,.14,.46,10),0,.23,0,iron)
  part(box(1.62,.061,.061).rotateZ(.25),.77,5.43,0,steel)
  part(box(.49,.095,.23),1.62,5.65,0,iron)
  repeat('Postes',poles)
  // A cantilevered lantern on the northern hinge leaves both gate leaves free.
  const hinge=gates.find(g=>g.hinge.x>0 && g.hinge.z< -121)!.hinge
  part(box(.84,.046,.046),.41,3.27,0,iron)
  part(box(.76,.032,.032).rotateZ(.51),.4,3.08,0,iron)
  part(new CylinderGeometry(.05,.28,.19,4).rotateY(Math.PI/4),.81,3.16,0,iron)
  part(new CylinderGeometry(.234,.176,.41,4).rotateY(Math.PI/4),.81,2.856,0,0xffd795)
  part(box(.31,.055,.31),.81,2.63,0,iron)
  for(const s of sides)for(const t of sides)part(box(.021,.43,.021),.15*s+.81,2.85,.15*t,iron)
  repeat('Farol del pasaje',[{...hinge,y:0}])
  lights.push({x:hinge.x+.81,y:2.85,z:hinge.z})
  part(box(.39,.028,.16),0,0,0,0xffebbf)
  repeat('Difusores',lights.slice(0,-1),new MeshStandardMaterial({vertexColors:true,emissive:0xffcf89,emissiveIntensity:.38}))
  // Thin, broken paint and drain covers have no raised collision surfaces.
  part(box(.19,.006,.99),0,0,0,0x252629)
  for(let i=0;i<16;i++)part(box(.176,.005,.024),0,.005,(i-7.5)/16,0x626264)
  repeat('Drenaje',gutter)
  for(let i=0;i<5;i++)part(box(.098,.004,.19-.008*i),0,0,i*.2-.4,i===2?0xbf9350:0xe4ac4c)
  repeat('Sardinel',paint)
  for(let i=0;i<12;i++)part(box(.1402,.005,.36),i*.14-.77,0,0,i%4?0xe1ded1:0xd2cfc2)
  repeat('Cruces',stripes)
  return {group,solids,lights,cameraBlockers}
}
