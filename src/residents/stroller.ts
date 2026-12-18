import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh,
  Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, Vector3,
} from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Metres in the walker's frame, facing -Z. Keep the wheelbase independent
// of hip bob. Four wheels share a single instanced draw.
export const grip=.34
export function stroller(height:number,fabric:number){
  const parts:BufferGeometry[]=[]
  const steel=0x797872,black=0x24262b,trim=0xd9c8ae
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.78})
  function add(g:BufferGeometry,x:number,y:number,z:number,colour:number){
    const geom=g.index?g.toNonIndexed():g
    geom.deleteAttribute('uv')
    geom.translate(x,y,z)
    const c=new Color(colour),rgb=new Float32Array(geom.attributes.position!.count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    geom.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(geom)
  }
  type XYZ=[number,number,number]
  function bar(a:XYZ,b:XYZ,r:number,c=steel){
    const v=new Vector3(...b).sub(new Vector3(...a))
    const g=new CylinderGeometry(r,r,v.length(),10)
    g.applyQuaternion(new Object3D().quaternion.setFromUnitVectors(new Vector3(0,1,0),v.normalize()))
    add(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,c)
  }
  function batch(){
    const geometry=mergeGeometries(parts)
    parts.length=0
    return geometry
  }
  const y=height*.635
  for(const x of [-.219,.219]){
    bar([x,.116,-1.2],[x,y,-grip],.014)
    bar([x,.116,-.66],[x,.62,-1.15],.016,black)
    bar([x,.116,-.66],[x,.116,-1.2],.011)
    bar([x,.38,-.94],[x*1.09,.38,-.94],.035,black)
    bar([x,.58,-.68],[x,.58,-1.25],.013,trim)
    bar([x,.585,-.93],[x,.93,-.91],.009,trim)
  }
  bar([-.23,y,-grip],[.23,y,-grip],.022,black)
  add(new RoundedBoxGeometry(.37,.105,.43,2,.036),0,.24,-.92,black)
  add(new RoundedBoxGeometry(.44,.16,.68,3,.074),0,.51,-.96,fabric)
  // Quilted footmuff, folded blanket and a ribbed sun hood.
  add(new SphereGeometry(1,20,14).scale(.208,.103,.216),0,.576,-1.085,fabric)
  for(let i=0;i<4;i++)add(new SphereGeometry(1,16,10).scale(.192,.067,.061),0,.613+i*.009,-1.04+i*.054,trim)
  add(new SphereGeometry(1,16,12).scale(.14,.098,.125),0,.655,-.787,0xbbb2a0)
  add(new SphereGeometry(1,16,12).scale(.089,.087,.087),0,.713,-.804,0xf0d7b5)
  add(new SphereGeometry(.026,12,8),0,.792,-.79,trim)
  add(new SphereGeometry(1,24,16,0,Math.PI,0,Math.PI/2).scale(.235,.347,.334),0,.58,-.955,fabric)
  for(const z of [-.955,-.83,-.71]){
    const k=Math.sqrt(1-((z+.955)/.334)**2)
    add(new TorusGeometry(1,.025,6,24,Math.PI).scale(.235*k,.347*k,.23),0,.58,z,trim)
  }
  const frame=new Mesh(batch(),material)
  frame.name='Cochecito'
  frame.receiveShadow=true
  add(new TorusGeometry(.096,.02,10,24).rotateY(Math.PI/2),0,0,0,black)
  add(new TorusGeometry(.074,.007,6,24).rotateY(Math.PI/2),0,0,0,steel)
  bar([-.03,0,0],[.03,0,0],.023,steel)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/4
    add(new BoxGeometry(.016,.153,.009).rotateX(a),0,0,0,black)
  }
  const wheels=new InstancedMesh(batch(),material,4),wheel=new Object3D()
  frame.add(wheels)
  function update(p:{x:number,y:number,z:number,yaw:number,roll:number}){
    frame.position.set(p.x,p.y,p.z)
    frame.rotation.y=p.yaw
    wheel.rotation.x=-p.roll/.116
    for(let i=0;i<4;i++){
      wheel.position.set(i%2?.245:-.245,.116,i<2?-.66:-1.2)
      wheel.updateMatrix()
      wheels.setMatrixAt(i,wheel.matrix)
    }
    wheels.instanceMatrix.needsUpdate=true
  }
  return {frame,update,dispose(){
    frame.geometry.dispose();wheels.geometry.dispose();wheels.dispose();material.dispose()
  }}
}
