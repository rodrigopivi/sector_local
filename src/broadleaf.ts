import {BufferGeometry,Color,CylinderGeometry,Float32BufferAttribute,Group,InstancedMesh,
  Material,Object3D,PlaneGeometry,Vector3} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function tintedPart(source:BufferGeometry,x:number,y:number,z:number,tint:number){
  const g=source.index?source.toNonIndexed():source
  g.translate(x,y,z)
  const rgb=new Float32Array(g.getAttribute('position').count*3)
  const color=new Color(tint)
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  return g
}

export type Planting={x:number,y:number,z:number,yaw?:number,size?:number}
export type Broadleaf=ReturnType<typeof broadleaf>

// Build the three surfaces once per scene. Each grove gets independent
// instance transforms and bounds, but shares the plaza's geometry and maps.
export function broadleaf(trunk:Material,leaves:Material,matte:Material){
  const batches=new Map<Material,BufferGeometry[]>()
  function part(source:BufferGeometry,x:number,y:number,z:number,tint:number,m=matte){
    if(!batches.has(m))batches.set(m,[])
    batches.get(m)!.push(tintedPart(source,x,y,z,tint))
  }
  // Branches and irregular leafy clusters in the wider planting beds.
  part(new CylinderGeometry(.14,.28,4.5,10),0,2.25,0,0x806553,trunk)
  for(let i=0;i<13;i++){
    const a=i*2.4,r=1.88-.106*i+.44*Math.sin(i*17),y=4.71+.21*i+.38*Math.cos(i*3)
    const end=new Vector3(r*Math.cos(a),y-2.4,r*Math.sin(a))
    const limb=new CylinderGeometry(.05,.13,end.length(),7)
    const pose=new Object3D()
    pose.quaternion.setFromUnitVectors(new Vector3(0,1,0),end.clone().normalize())
    part(limb.applyQuaternion(pose.quaternion),end.x*.5,2.4+end.y*.5,end.z*.5,0x674831)
    for(let j=0;j<5;j++){
      const theta=j*2.4+i
      const sheet=new PlaneGeometry(2.81+.46*Math.sin(i+j),3.16+.55*Math.cos(i-j),3,3)
      const vertices=sheet.getAttribute('position')
      for(let k=0;k<vertices.count;k++)vertices.setZ(k,.33*Math.sin(k*8+i))
      sheet.computeVertexNormals()
      sheet.rotateX((j-2)*.58).rotateY(theta)
      part(sheet,end.x+.34*Math.cos(theta),y+.24*Math.sin(i*7+j),end.z+.34*Math.sin(theta),
        i>7?0x9fac5e:0x778b46,leaves)
    }
  }
  const layers=Array.from(batches,([material,parts])=>{
    material.vertexColors=true
    return {material,geometry:mergeGeometries(parts)}
  })
  return (root:Group,spots:Planting[])=>{
    if(!spots.length)return
    const pose=new Object3D()
    for(const {material,geometry} of layers){
      const mesh=new InstancedMesh(geometry,material,spots.length)
      mesh.name='Broadleaf'
      spots.forEach(({x,y,z,yaw=0,size=1},i)=>{
        const phase=Math.sin(x*2.27+z*3.73)
        pose.position.set(x,y,z)
        pose.rotation.y=yaw
        pose.scale.set(size,size*(1+.115*phase),size)
        if(material!==matte)mesh.setColorAt(i,new Color().setRGB(.94+.13*phase,.95+.08*phase,.91-.08*phase))
        pose.updateMatrix()
        mesh.setMatrixAt(i,pose.matrix)
      })
      mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
    }
  }
}
