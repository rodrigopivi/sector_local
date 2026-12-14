import { turf, vegetation } from './vegetation'
import { slabPaving, slabSpan } from './stone'
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry,
  Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, Shape,
  ShapeGeometry, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry,
  Vector2, Vector3,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import plan from '../tasks/evidence/REF_01/plan.json'
import barkFile from '../assets/runtime/bark.jpg'
import grassFile from '../assets/runtime/grass.jpg'
import { palms,trees,benches,lamps,planters,posts,chains,links,roses,palmBend,palmSpread,grassEdge,type Spot } from './gardenLayout'

const tau=Math.PI*2
const iron=0x29403c, wood=0x985831, granite=0x877f70
const sides=[-1,1]
// Overlapping leaves with a ragged outer edge. A local seed keeps captures stable.
function leafCluster() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')!
  let state=48
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<2250;i++){
    const a=random()*tau,r=Math.sqrt(random())*(88+17*Math.sin(a*7)+random()*19)
    const y=Math.sin(a)*r
    const shade=Math.round(115+random()*110-y*.28)
    ctx.fillStyle='rgb('+shade+','+shade+','+shade+')'
    ctx.beginPath()
    ctx.ellipse(128+Math.cos(a)*r,128+y,3+random()*5,1.6+random()*2.6,random()*tau,0,tau)
    ctx.fill()
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return vegetation(map,.21)
}

export async function gardens(pavement:ReturnType<typeof slabPaving>){
  const root=new Group()
  root.name='Jardines'
  const loader=new TextureLoader()
  const [bark,grass]=await Promise.all([loader.loadAsync(barkFile),loader.loadAsync(grassFile)])
  for(const texture of [bark,grass]){
    texture.wrapS=texture.wrapT=RepeatWrapping
    texture.colorSpace=SRGBColorSpace
    texture.anisotropy=4
  }
  bark.repeat.set(1.2,4)
  const lawn=turf(grass)
  const trunk=new MeshStandardMaterial({map:bark,roughness:.96})
  const matte=new MeshStandardMaterial({roughness:.8})
  const leaves=leafCluster()
  const foliage=vegetation(null,.36)
  const glass=new MeshStandardMaterial({emissive:0xffcf88,emissiveIntensity:.62})
  function ground(points:number[][],height:number,repeat:number,mat:MeshStandardMaterial|typeof pavement){
    const shape=new Shape(points.map(([x,z])=>new Vector2(x,-z!)))
    const g=new ShapeGeometry(shape).rotateX(-Math.PI/2)
    const p=g.getAttribute('position'),uv=g.getAttribute('uv')
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/repeat,p.getZ(i)/repeat)
    const mesh=new Mesh(g,mat)
    mesh.receiveShadow=true
    mesh.position.y=height
    root.add(mesh)
  }
  ground(plan.plaza[23811932],.055,slabSpan,pavement)
  for(const points of Object.values(plan.lawns))ground(points,.23,2,lawn)
  // One continuous mesh from the turf to the pavement, including the
  // uneven fringe. Keep planar UVs across the slope and the top.
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  const segments=480,center=segments*4*3
  for(let side=0;side<4;side++){
    for(let i=0;i<segments;i++){
      const {base,root,tip}=grassEdge(side,i,segments)
      const j=xyz.length/3,k=(j+3)%center
      for(const point of [base,root,tip]){
        xyz.push(...point)
        uv.push(point[0]!/2,-point[2]!/2)
      }
      indices.push(j,j+1,k,k,j+1,k+1,j+1,k+1,j+2,center,k+1,j+1)
    }
  }
  xyz.push(0,.093,0)
  uv.push(0,0)
  const turfGeometry=new BufferGeometry()
  turfGeometry.setAttribute('position',new Float32BufferAttribute(xyz,3))
  turfGeometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  turfGeometry.setIndex(indices)
  turfGeometry.computeVertexNormals()
  const centerLawn=new Mesh(turfGeometry,lawn)
  centerLawn.receiveShadow=true
  root.add(centerLawn)

  // Merge each reusable prop by material. Keep instance buffers below WebGL 2 limits.
  type Surface=MeshStandardMaterial|typeof foliage
  const batches=new Map<Surface,BufferGeometry[]>()
  function part(source:BufferGeometry,x:number,y:number,z:number,tint:number,m:Surface=matte){
    const g=source.index?source.toNonIndexed():source
    g.translate(x,y,z)
    const rgb=new Float32Array(g.getAttribute('position').count*3)
    const color=new Color(tint)
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    if(!batches.has(m))batches.set(m,[])
    batches.get(m)!.push(g)
  }
  function repeat(spots:Spot[],base=.055,layer="Furniture"){
    const pose=new Object3D()
    for(const [mat,parts] of batches){
      mat.vertexColors=true
      const geometry=mergeGeometries(parts)
      for(let offset=0;offset<spots.length;offset+=240){
        const group=spots.slice(offset,offset+240)
        const mesh=new InstancedMesh(geometry,mat,group.length)
        mesh.name=layer
        group.forEach(([x,z,yaw=0,size=1],i)=>{
          pose.position.set(x,base,z)
          pose.rotation.y=yaw
          const phase=Math.sin(x*2.27+z*3.73)
          const plant=mat===trunk||mat===leaves||mat===foliage
          const crown=layer.startsWith('Palm')||layer==='Broadleaf'
          const [width,depth]=layer.startsWith('Palm')?palmSpread(x,z):[1,1]
          pose.scale.set(size*width,crown?size*(1+.115*phase):size,size*depth)
          if(plant)mesh.setColorAt(i,new Color().setRGB(.94+.13*phase,.95+.08*phase,.91-.08*phase))
          pose.updateMatrix()
          mesh.setMatrixAt(i,pose.matrix)
        })
        mesh.castShadow=mat!==glass
        mesh.receiveShadow=true
        root.add(mesh)
      }
    }
    batches.clear()
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    part(new BoxGeometry(w,h,d),x,y,z,color)
  }
  function lathe(profile:number[][],color:number){
    part(new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),16),0,0,0,color)
  }
  for(let i=0;i<5;i++){
    const tone=[wood,0x904d2c,0xad643a,0x874623,0x9c5429][i]!
    box(0,.48,-.22+i*.107,2.08,.062,.094,tone)
    box(0,.63+i*.103,-.26-i*.016,2.08,.089,.057,tone)
  }
  for(const sign of sides){
    const x=sign*.83
    for(const z of [-.19,.19]){
      box(x,.227,z,.075,.454,.075,iron)
      box(x,.021,z,.145,.042,.129,iron)
    }
    for(let i=0;i<5;i++)part(new SphereGeometry(.015,6,4),x,.63+i*.103,-.23-i*.016,0x59432d)
    part(new TorusGeometry(.092,.019,5,14).rotateY(Math.PI/2),x,.59,.057,iron)
    box(x,.236,0,.064,.055,.432,iron)
    box(x,.43,0,.09,.08,.56,iron)
    part(new TorusGeometry(.22,.032,6,16).rotateY(Math.PI/2),x,.52,0,iron)
    part(new BoxGeometry(.06,.68,.063).rotateX(-.16),x,.756,-.34,iron)
  }
  box(0,.317,-.18,1.73,.067,.061,iron)
  repeat(benches)

  lathe([[0,0],[.32,0],[.32,.19],[.24,.25],[.2,.72],[.12,.89],[.105,1.16],
    [.072,3.52],[.17,3.6],[.14,3.72],[.06,4.02]],iron)
  const patina=0x436459
  for(const [r,y,h] of [[.344,.065,.065],[.29,.23,.062],[.222,.7,.075],[.149,.94,.046],
    [.134,1.12,.077],[.107,1.38,.044],[.115,3.39,.06]] as const)
    part(new CylinderGeometry(r,r*1.04,h,16),0,y,0,patina)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    part(new CylinderGeometry(.018,.033,.47,5).rotateX(-.077).rotateY(a),
      .218*Math.sin(a),.47,.218*Math.cos(a),iron)
  }
  for(const sign of [-1,0,1]){
    const x=sign*.66,y=sign?3.95:4.47
    if(sign)part(new TorusGeometry(.33,.045,6,20,Math.PI).rotateZ(Math.PI),x/2,3.56,0,iron)
    if(sign)part(new TorusGeometry(.139,.023,5,16),x*.53,3.42,0,patina)
    part(new CylinderGeometry(.26,.28,.045,6),x,y+.304,0,patina)
    part(new CylinderGeometry(.019,.057,.19,8),x,y+.672,0,iron)
    part(new CylinderGeometry(.145,.066,.18,6),x,y-.39,0,iron)
    part(new CylinderGeometry(.244,.15,.61,6),x,y,0,0xffebc4,glass)
    part(new CylinderGeometry(.045,.31,.24,6),x,y+.416,0,iron)
    part(new SphereGeometry(.069,8,6),x,y+.57,0,iron)
    for(let i=0;i<6;i++){
      const a=i*tau/6
      part(new CylinderGeometry(.015,.015,.63,5).rotateX(.157).rotateY(a),
        x+.202*Math.sin(a),y,.202*Math.cos(a),iron)
    }
  }
  repeat(lamps)
  lathe([[0,0],[.23,0],[.23,.06],[.213,.085],[.171,.13],[.21,.21],[.215,.31],
    [.193,.405],[.143,.5],[.1,.59],[.105,.63],[.18,.66],[.18,.71],[.136,.75],[0,.76]],0x726c62)
  part(new CylinderGeometry(.18,.195,.038,16),0,.704,0,iron)
  part(new SphereGeometry(.144,16,10),0,.861,0,granite)
  repeat(posts)
  links.forEach(({x,y,tilt},j)=>{
    part(new TorusGeometry(.055,.012,5,12).scale(1.35,.78,1).rotateX(j%2?Math.PI/2:0)
      .rotateZ(tilt),x,y,0,iron)
  })
  repeat(chains)
  lathe([[0,0],[.35,0],[.35,.13],[.26,.18],[.51,.53],[.56,.58],[.56,.66],[0,.66]],granite)
  lathe([[.53,.5],[.575,.545],[.575,.61],[.55,.646]],0xa59a87)
  for(let i=0;i<22;i++){
    const a=i*2.4,r=.41*Math.sqrt(i/22)
    part(new PlaneGeometry(.38,.42).rotateX(.68).rotateY(a),r*Math.cos(a),.779,r*Math.sin(a),
      i%2?0x50682c:0x6b8437,leaves)
    part(new CylinderGeometry(.009,.013,.29,4),r*Math.cos(a),.8,r*Math.sin(a),0x557331)
    part(new IcosahedronGeometry(.049,1),r*Math.cos(a),.94,r*Math.sin(a),i%3?0xe4ae36:0xb33545)
  }
  repeat(planters)

  // Two crown forms with independent lean, leaf angle, old petiole scars
  // and dead fronds. The bent trunk and fronds share a local attachment point.
  for(const variant of [0,1]){
    const height=variant?9.3:10.4
    const bend=(y:number)=>palmBend(y,height,variant?-.59:.38)
    const stemRadius=(y:number)=>.305+.069*Math.exp(-y*2)+.022*Math.sin(y*1.84)
    const stem=new CylinderGeometry(1,1,height,14,40)
    const p=stem.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const y=Math.max(0,Math.min(height,p.getY(i)+height/2))
      const radius=stemRadius(y)
      p.setXYZ(i,bend(y)+radius*p.getX(i),y,radius*p.getZ(i))
    }
    stem.computeVertexNormals()
    part(stem,0,0,0,0xc2a283,trunk)
    for(let i=0;i<147;i++){
      const a=i*2.4,y=height-.35-i*.049
      const r=stemRadius(y)
      const scar=new CylinderGeometry(.088,.032,.23,4).rotateX(.38).rotateY(a)
      part(scar,bend(y)+r*Math.sin(a),y,r*Math.cos(a),i%3?0x82603c:0x644a2d)
    }
    const count=variant?45:51
    for(let i=0;i<count;i++){
      const angle=i*2.39996+.14*Math.sin(i*15+variant)
      const rank=i/count
      const pitch=1.44-rank*(variant?2.94:2.61)+.24*Math.sin(i*5)+.12*Math.cos(angle*2)
      const length=(variant?2.35:2.98)+.43*Math.sin(i*17+variant)
      const tint=[0x647537,0x7b863e,0x435e32,0x899952,0x566a2b][i%5]!
      const reach=Math.cos(pitch)*length,rise=Math.sin(pitch)*length
      const baseY=height-rank*1.25
      const stem=new CylinderGeometry(.026,.059,length*.54,5).rotateZ(pitch-Math.PI/2).rotateY(angle)
      part(stem,bend(baseY)+.27*reach*Math.cos(angle),baseY+.27*rise,-.27*reach*Math.sin(angle),0x94743f)
      for(let j=-8;j<=8;j++){
        const fan=j/8
        const blade=new PlaneGeometry(1,1,2,4)
        const v=blade.getAttribute('position')
        for(let k=0;k<v.count;k++){
          const t=v.getY(k)+.5,edge=v.getX(k)
          const d=.44+t*(.64-.18*fan*fan+.051*Math.sin(i+j))
          const width=.008+.148*Math.sin(t*3.08)
          const droop=t*t*(.63+.29*Math.cos(j*3+i)+rank*.54+.22*Math.sin(i*3))
          const curl=t*t*(.18*Math.sin(7*i)+.06*Math.sin(i+j*11))
          v.setXYZ(k,d*reach+.45*t*rank,baseY+rise*d-droop-.081*Math.abs(edge),t*fan*(variant?1.08:.88)+edge*width+curl)
        }
        blade.rotateY(angle)
        blade.computeVertexNormals()
        part(blade,bend(baseY),0,0,rank>.8+.075*Math.cos(i*3)?(i%2?0x85643e:0xa68b54):tint,foliage)
      }
    }
    repeat(palms.filter((_,i)=>i%2===variant),.23,'Palm '+variant)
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
  repeat(trees,.23,'Broadleaf')
  const shrubs:Spot[]=[]
  for(const points of Object.values(plan.lawns)){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1]! as [number,number]
      const [u,v]=points[i]! as [number,number]
      const length=Math.hypot(u-x,v-z)
      for(let j=.45;j<length-.2;j+=.87){
        const a=x+(u-x)*j/length,b=z+(v-z)*j/length
        // Use a winding-independent inside test for the two crescent beds.
        const dx=.5*(v-z)/length,dz=.5*(x-u)/length
        for(const s of sides){
          const px=a+s*dx,pz=b+s*dz
          let inside=false
          for(let k=1;k<points.length;k++){
            const [ax,az]=points[k-1]! as [number,number]
            const [bx,bz]=points[k]! as [number,number]
            if((az>pz)!==(bz>pz)&&px<ax+(pz-az)*(bx-ax)/(bz-az)) inside=!inside
          }
          if(inside && ![...trees,...palms].some(([x,z])=>Math.hypot(px-x,pz-z)<.72))
            shrubs.push([px,pz,j,.83+.17*Math.sin(px*4)])
        }
      }
    }
  }
  for(let i=0;i<6;i++){
    const a=i*2.4
    const sheet=new PlaneGeometry(1.12,.89).rotateX(i%2?-.86:.36).rotateY(a)
    part(sheet,.165*Math.sin(a),.33+.066*Math.cos(i),.165*Math.cos(a),
      i%2?0x98ab48:0x708338,leaves)
  }
  // Fine tufts underneath the clipped hedge soften the straight turf margin.
  for(let i=0;i<12;i++){
    const a=i*2.4,r=.26+.15*Math.sin(7*i)
    part(new PlaneGeometry(.085,.21).rotateX(.33).rotateY(a),r*Math.cos(a),.089,r*Math.sin(a),
      i%2?0x97a44c:0x65742e,leaves)
  }
  repeat(shrubs,.23,'Hedge')
  for(let i=0;i<13;i++){
    const a=i*2.4,r=.205
    const x=r*Math.cos(a),z=r*Math.sin(a)
    const sheet=new PlaneGeometry(.62,.67).rotateX((i%3-1)*.84).rotateY(a)
    part(sheet,x,.34+.09*Math.sin(7*i),z,i%3?0x45662c:0x70903a,leaves)
    if(i%3){
      const h=.47+.17*Math.sin(7*i)
      part(new CylinderGeometry(.006,.01,h,4),1.48*x,h*.5,1.48*z,0x567335)
      part(new IcosahedronGeometry(.041,1),1.48*x,h,1.48*z,i%2?0xf0be3e:0xf2db85)
    }
  }
  repeat(roses,.093,'Roses')
  // Optional inventory for the material route. Count the actual merged
  // geometry once per instance, independent of camera or shadow passes.
  if(new URLSearchParams(location.search).has('gardenAudit')){
    const layers:Record<string,{draws:number,triangles:number}>={}
    for(const mesh of root.children){
      if(!(mesh instanceof InstancedMesh))continue
      mesh.computeBoundingSphere()
      if(!Number.isFinite(mesh.boundingSphere!.radius))throw Error('Invalid geometry in '+mesh.name)
      const layer=layers[mesh.name]??={draws:0,triangles:0}
      layer.draws++
      layer.triangles+=mesh.count*(mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3
    }
    document.querySelector('canvas')!.dataset.garden=JSON.stringify(layers)
  }
  return root
}
