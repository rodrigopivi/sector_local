import {
  CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, type MeshStandardMaterial, MeshStandardNodeMaterial, Object3D, PlaneGeometry,
  SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry,
} from 'three/webgpu'
import { materialEmissive, normalWorld, uniform, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { alignHorn } from './fountainModel'

// Figure local origin at the feet. Sculpted from the silhouettes in 415 and 419.
export function tuturutu(material:MeshStandardMaterial) {
  const figure=new Group()
  const pieces:BufferGeometry[]=[]
  const up=new Vector3(0,1,0)
  type Point=[number,number,number]
  function oval([x,y,z]:Point,w:number,h:number,d:number,tilt=0) {
    pieces.push(new SphereGeometry(1,16,12).scale(w,h,d).rotateZ(tilt).translate(x,y,z))
  }
  function limb(start:Point,end:Point,r0:number,r1:number) {
    const dir=new Vector3(...end).sub(new Vector3(...start))
    const cylinder=new CylinderGeometry(r1,r0,dir.length(),14)
    const center=dir.clone().multiplyScalar(.5).add(new Vector3(...start))
    cylinder.applyQuaternion(figure.quaternion.clone().setFromUnitVectors(up,dir.normalize()))
    pieces.push(cylinder.translate(center.x,center.y,center.z))
  }
  function ring(y:number,r:number,thickness:number) {
    pieces.push(new TorusGeometry(r,thickness,7,32).rotateX(Math.PI/2).translate(0,y,0))
  }
  for(const s of [-1,1]) {
    const ankle:Point=[s*.139,.08,s*.038]
    const knee:Point=[s*.114,.397,.041]
    oval([ankle[0],.048,ankle[2]+.051],.065,.051,.123)
    limb(ankle,knee,.043,.068)
    oval([s*.132,.245,.006],.071,.126,.071)
    limb([s*.136,.097,s*.036],[s*.136,.119,s*.034],.057,.06)
    limb([s*.121,.301,.024],[s*.121,.331,.024],.075,.085)
    oval([s*.114,.393,.101],.06,.065,.023)
    oval(knee,.073,.084,.078)
    limb(knee,[s*.074,.716,0],.068,.101)
    limb([s*.122,.328,.024],[s*.12,.356,.024],.084,.079)
  }
  // The tunic flares over both thighs. Folds separate from the belt in
  // opposite directions and finish in a heavier, uneven rolled border.
  const skirt=new PlaneGeometry(1,1,128,24)
  const cloth=skirt.getAttribute('position')
  for(let i=0;i<cloth.count;i++){
    const t=.5-cloth.getY(i),a=(cloth.getX(i)+.5)*Math.PI*2
    const fan=a-.39*t*Math.sin(a)-.14*t
    const fold=13*fan+1.07*Math.sin(3*fan)+.49*Math.sin(5*fan)
    const gather=(.014+.01*t)*(.74+.26*Math.sin(4*a))*Math.sin(fold)
    const roll=t>.94 ? .015 : Math.abs(t-.84)<.02 ? .006 : 0
    const r=.141+.117*t**.86+gather+roll
    const hem=.021*Math.sin(3*a+.8)+.009*Math.sin(fold)+.013*Math.cos(5*a)
    cloth.setXYZ(i,r*Math.sin(a),.823-.277*t+t*hem,.021+r*.86*Math.cos(a))
  }
  skirt.computeVertexNormals()
  pieces.push(skirt)
  // Cast breastplate with a narrow waist, raised central ridge and collar.
  const cuirass=new LatheGeometry([[.13,.794],[.149,.85],[.171,.969],[.181,1.036],
    [.161,1.092],[.096,1.137],[.078,1.15]].map(([r,y])=>new Vector2(r,y)),48)
  const shell=cuirass.getAttribute('position')
  for(let i=0;i<shell.count;i++){
    const x=shell.getX(i),z=shell.getZ(i)
    const ridge=z>0 ? .009*Math.exp(-Math.abs(x)*42):0
    shell.setZ(i,z*.75+ridge)
  }
  cuirass.computeVertexNormals()
  pieces.push(cuirass)
  for(const y of [.799,.83])ring(y,.137,.013)
  oval([0,.817,.137],.037,.032,.011)
  for(const side of [-1,1]){
    for(let k=0;k<6;k++){
      const a=.33+.39*k
      oval([side*.143*Math.sin(a),.816,.143*Math.cos(a)],.009,.01,.009)
    }
    for(let j=0;j<3;j++){
      const x=side*(.15+j*.037)
      oval([x,.573+.018*j,.187-.026*j],.022,.044,.02,-side*.48)
    }
  }
  ring(1.132,.093,.013)
  ring(1.148,.087,.009)
  for(const side of [-1,1]){
    limb([side*.127,1.107,.063],[side*.023,1.017,.132],.019,.012)
    // Overlapping shoulder lappets follow the upper arm.
    for(let k=-3;k<=3;k++){
      const a=k*.59
      oval([side*(.203+.082*Math.cos(a)),1.045+.024*Math.cos(a),.082*Math.sin(a)+.02],
        .024,.076,.031,-side*(.3+.19*Math.cos(a)))
    }
  }
  pieces.push(new TorusGeometry(.035,.007,6,26).translate(0,1.012,.142))
  oval([0,1.012,.136],.034,.034,.015)
  limb([0,1.096,0],[0,1.205,0],.075,.066)
  oval([0,1.264,.018],.098,.133,.104)
  oval([0,1.226,.058],.076,.087,.066)
  oval([0,1.256,.122],.015,.033,.027)
  oval([0,1.178,.102],.04,.027,.02)
  oval([0,1.206,.119],.035,.013,.012)
  for(const s of [-1,1]){
    oval([s*.097,1.25,.014],.019,.037,.024)
    oval([s*.041,1.286,.111],.034,.009,.012,s*.1)
    oval([s*.039,1.269,.111],.021,.007,.008)
    oval([s*.05,1.243,.092],.032,.028,.021)
    for(let j=0;j<7;j++){
      const a=j*.26+.18
      oval([s*.091*Math.cos(a),1.252+.018*Math.sin(j*5),-.089*Math.sin(a)],.027,.069,.034,s*.16)
    }
    oval([s*.2,1.048,0],.08,.094,.093)
  }
  // Right hand supports the horn while the other rests at the hip.
  limb([-.201,1.05,0],[-.31,.961,.146],.078,.058)
  oval([-.31,.961,.146],.063,.058,.06)
  limb([-.31,.961,.146],[-.03,1.147,.359],.052,.039)
  oval([-.018,1.161,.363],.055,.048,.052)
  limb([-.121,1.086,.288],[-.09,1.107,.313],.062,.057)
  for(let k=0;k<4;k++)oval([.016,1.171,.332+k*.022],.025,.03,.013,-.36)
  limb([.198,1.059,0],[.315,.901,.018],.082,.059)
  oval([.315,.901,.018],.063,.064,.06)
  limb([.315,.901,.018],[.176,.812,.074],.055,.034)
  limb([.227,.845,.055],[.205,.83,.065],.056,.05)
  oval([.156,.808,.085],.052,.034,.033)
  for(let k=0;k<4;k++)oval([.124,.785+k*.014,.105],.038,.009,.013,.26)
  oval([0,1.342,0],.119,.088,.13)
  ring(1.325,.12,.016)
  ring(1.348,.117,.008)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    pieces.push(new SphereGeometry(1,9,8).scale(.01,.011,.056)
      .rotateX(.48).translate(0,1.406,.063).rotateY(a))
  }
  limb([0,1.392,0],[0,1.47,0],.061,.083)
  oval([0,1.5,0],.033,.047,.033)
  // Open bell with a rolled rim and an inner wall. Axis passes through the mouth.
  const profile=[[.014,0],[.023,.024],[.014,.041],[.017,.081],[.021,.157],[.029,.162],
    [.028,.177],[.021,.181],[.024,.277],[.036,.281],[.035,.294],[.026,.298],
    [.034,.39],[.045,.428],[.058,.456],[.08,.484],
    [.089,.49],[.09,.506],[.081,.509],[.069,.486],[.047,.455],[.026,.402],[.015,.29],[0,.28]]
  pieces.push(new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),32)
    .rotateX(Math.PI/2+.136).translate(0,1.205,.115))
  const {map,normalMap,aoMap,roughnessMap,metalnessMap,metalness,envMap,emissiveMap}=material
  const statueMat=new MeshStandardNodeMaterial({map,normalMap,aoMap,roughnessMap,metalnessMap,metalness,envMap,emissiveMap})
  // Raking blue light from the basin picks out the folds without lighting the plaza.
  const uplight=uniform(0)
  const facing=normalWorld.dot(vec3(-.69,-.52,.5).normalize()).max(0)
  statueMat.emissiveNode=materialEmissive.mul(facing.mul(1.15).add(.46))
    .add(vec3(.028,.16,.39).mul(facing.pow(3)).mul(uplight))
  statueMat.color.set(0x9faab1)
  statueMat.roughness=.95
  statueMat.side=DoubleSide
  // Use a shared half-metre repeat across parts, avoiding independent stretched UVs.
  const carved=mergeGeometries(pieces)
  const pos=carved.getAttribute('position'),uv=carved.getAttribute('uv')
  for(let i=0;i<pos.count;i++){
    uv.setXY(i,2*(pos.getX(i)+pos.getZ(i)*.63),2*(pos.getY(i)+pos.getZ(i)*.36))
  }
  const mesh=new Mesh(carved,statueMat)
  mesh.castShadow=mesh.receiveShadow=true
  figure.add(mesh)
  const marker=new Object3D()
  marker.name='Tuturutu sightline (provisional)'
  function setYaw(yaw:number) {
    alignHorn(figure,marker,yaw)
  }
  return {figure,marker,setYaw,statueMat,uplight}
}
