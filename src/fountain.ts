import { poolGlints } from './fixtureLight'
import {
  CircleGeometry, DataTexture, DataUtils,
  EquirectangularReflectionMapping, ExtrudeGeometry, Group, HalfFloatType, LatheGeometry,
  LinearFilter, Mesh, MeshStandardMaterial, MeshStandardNodeMaterial,
  RepeatWrapping, Shape, ShapeGeometry, SphereGeometry, TorusGeometry,
  Vector2, type BufferGeometry,
} from 'three/webgpu'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import sky from '../assets/lighting/kiara_1_dawn_2k.hdr?url'
import plan from '../tasks/evidence/REF_01/plan.json'
import { surface } from './surface'
import { tuturutu } from './tuturutu'
import { fountainSpray } from './fountainSpray'
import { levels,streams,type Stream } from './fountainModel'

const tau=Math.PI*2

// Periodic slope field for small wind ripples. Texture coordinates are in metres.
function rippleMap(){
  const n=256, data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n)*tau/n, y=Math.floor(i/n)*tau/n
    let dx=0,dy=0
    for(let wave=1;wave<=21;wave++) {
      const kx=Math.round((wave+2)*Math.sin(wave*2.4))
      const ky=Math.round((wave+2)*Math.cos(wave*2.4))
      const slope=Math.sin(kx*x+ky*y+wave*9.1)/(wave+2)
      dx+=kx*slope
      dy+=ky*slope
    }
    data.set([128+dx*4,128+dy*6,250,255],i*4)
  }
  const texture=new DataTexture(data,n,n)
  texture.wrapS=texture.wrapT=RepeatWrapping
  texture.magFilter=texture.minFilter=LinearFilter
  texture.repeat.set(.125,.125)
  texture.needsUpdate=true
  return texture
}

// Three keeps the sky and two sets of blurred copies, 92 MB at full size and
// a quarter of that at half. Phones lose their graphics when memory runs short.
export function halved(env:DataTexture){
  const {width:w,height:h,data}=env.image as {width:number,height:number,data:Uint16Array}
  if(env.type!==HalfFloatType || w%2 || h%2)return env
  const out=new Uint16Array(w*h),value=DataUtils.fromHalfFloat
  for(let y=0;y<h/2;y++)for(let x=0;x<w/2;x++)for(let c=0;c<4;c++){
    const i=4*(2*y*w+2*x)+c
    out[4*(y*w/2+x)+c]=DataUtils.toHalfFloat((value(data[i]!)+value(data[i+4]!)+value(data[i+4*w]!)+value(data[i+4*w+4]!))/4)
  }
  env.image={width:w/2,height:h/2,data:out}
  env.needsUpdate=true
  return env
}

// Local linear sky gradient keeps the shared environment and water samplers
// on the same equirectangular path if the optional HDR cannot be decoded.
function fallbackSky(){
  const width=256,height=128,bytes=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++){
    const t=y/height
    const rgb=t<.5?[62,50,39]:[166-128*(t-.5),181-98*(t-.5),209-52*(t-.5)]
    for(let x=0;x<width;x++)bytes.set([...rgb,255],4*(y*width+x))
  }
  const sky=new DataTexture(bytes,width,height)
  sky.minFilter=sky.magFilter=LinearFilter
  sky.userData.fallback=true
  sky.needsUpdate=true
  return sky
}

export async function fountain(sillar:MeshStandardMaterial,yaw:number,detailed:boolean) {
  const [bronze,env]=await Promise.all([
    surface('bronze/','.png'),new HDRLoader().loadAsync(sky).then(env=>globalThis.matchMedia?.('(pointer: coarse)').matches?halved(env):env).catch(fallbackSky),
  ])
  env.mapping=EquirectangularReflectionMapping
  bronze.envMap=env
  bronze.envMapIntensity=.65
  bronze.color.set(0xb3a79a)
  bronze.roughness=.86
  bronze.emissiveMap=bronze.map
  const root=new Group()
  root.name='Pileta del Tuturutu'
  const ripple=rippleMap()
  const water=new MeshStandardNodeMaterial({color:0x285e54,metalness:.13,roughness:.21,
    normalMap:ripple,envMap:env,envMapIntensity:.43})
  if(detailed)water.emissiveNode=poolGlints()
  const rim=sillar.clone()
  rim.color.set(0xb8bab7)
  const wet=rim.clone()
  wet.color.set(0x7e8785)
  wet.roughness=.38
  wet.envMap=env
  const outline=plan.basinProxy[672501983].slice(0,-1).map(([x,z])=>new Vector2(x,-z!))
  // Ease the mapped polygon into four lobes while retaining its recessed corners.
  function contour(scale:number,hole=false){
    const points=outline.map(v=>v.clone().multiplyScalar(scale))
    if(hole)points.reverse()
    const shape=new Shape()
    points.forEach((p,i)=>{
      const before=points[(i+points.length-1)%points.length]!,after=points[(i+1)%points.length]!
      const round=(other:Vector2)=>p.clone().lerp(other,Math.min(.49,(Math.max(Math.abs(p.x),Math.abs(p.y))>6?.97:.21)/p.distanceTo(other)))
      const a=round(before),b=round(after)
      if(i===0)shape.moveTo(a.x,a.y)
      else shape.lineTo(a.x,a.y)
      shape.quadraticCurveTo(p.x,p.y,b.x,b.y)
    })
    shape.closePath()
    return shape
  }
  for(const [y,h,outer,inner,material] of [
    [.055,.114,1.012,.943,rim],[.19,.192,1,.948,rim],
    [.403,.074,1,.948,wet],[.498,.075,1.016,.938,wet],
  ] as const){
    const path=contour(outer)
    path.holes.push(contour(inner,true))
    const geo=new ExtrudeGeometry(path,{depth:h,curveSegments:5,bevelSegments:2,
      bevelSize:.014,bevelThickness:.011}).rotateX(-Math.PI/2)
    const {position,uv,normal}=geo.attributes
    for(let i=0;i<position!.count;i++){
      const x=position!.getX(i),y0=position!.getY(i)+y,z=position!.getZ(i)
      if(Math.abs(normal!.getY(i))>.65)uv!.setXY(i,x,-z)
      else uv!.setXY(i,Math.abs(normal!.getX(i))>.7?z:x,y0)
    }
    const mesh=new Mesh(geo,material)
    mesh.position.y=y
    mesh.receiveShadow=mesh.castShadow=true
    root.add(mesh)
  }
  const pool=new Mesh(new ShapeGeometry(contour(.965),5).rotateX(-Math.PI/2),water)
  pool.position.y=levels[0].height
  pool.receiveShadow=true
  root.add(pool)
  const casting:BufferGeometry[]=[]
  function lathe(points:[number,number][]) {
    casting.push(new LatheGeometry(points.map(([r,y])=>new Vector2(r,y)),64))
  }
  function bead(y:number,r:number,t:number) {
    casting.push(new TorusGeometry(r,t,7,64).rotateX(-Math.PI/2).translate(0,y,0))
  }
  lathe([[0,.32],[.93,.32],[.91,.58],[.7,.69],[.69,.82],[.51,.9],[.38,1.32],
    [.46,1.63],[.32,1.94],[.24,2.24],[.32,2.37],[.31,2.52],[.19,2.77],
    [.17,3.31],[.29,3.56],[.22,4.14],[.29,4.26],[.2,4.36],[.13,4.64],
    [.15,5.23],[.26,5.41],[.15,5.86],[.19,6],[.13,6.4],[.27,6.5],
    [.54,6.54],[.53,6.61],[.33,6.72],[.34,6.79],[.24,6.87],[0,6.87]])
  for(const [y,r] of [[.72,.71],[.85,.62],[1.5,.45],[2.49,.33],[3.44,.27],
    [4.23,.29],[5.31,.22],[6.38,.16],[6.78,.32]] as const)bead(y,r,.043)
  const jets:Stream[]=[]
  for(let index=1;index<levels.length;index++){
    const {height:y,radius:r}=levels[index]!
    jets.push(...streams(index))
    lathe([[.18,y-.52],[r*.47,y-.42],[r*.73,y-.34],[r*.93,y-.22],
      [r,y-.075],[r,y],[r-.068,y],[r-.12,y-.09],[.14,y-.1]])
    bead(y-.038,r,.038)
    bead(y-.224,r*.917,.016)
    bead(y-.19,r*.94,.034)
    const dish=new Mesh(new CircleGeometry(r-.065,64).rotateX(-Math.PI/2),water)
    dish.position.y=y
    const coords=dish.geometry.getAttribute('position'),uv=dish.geometry.getAttribute('uv')
    for(let k=0;k<coords.count;k++)uv.setXY(k,coords.getX(k)+y,-coords.getZ(k))
    root.add(dish)
    const count=[0,56,40,28][index]!
    for(let j=0;j<count;j++){
      const a=tau*j/count+.14*index, x=Math.sin(a),z=Math.cos(a)
      casting.push(new SphereGeometry(.061,7,5).scale(1,1.54,1).translate(x*r*.979,y-.129,z*r*.979))
      casting.push(new SphereGeometry(1,9,6).scale(.052,.064,r*.23)
        .rotateX(-.27/r).translate(0,y-.32,r*.702).rotateY(a))
    }
  }
  const body=mergeGeometries(casting)
  const pos=body.getAttribute('position'),uv=body.getAttribute('uv')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    uv.setXY(i,x+z*.4,pos.getY(i)+z*.77)
  }
  const metal=new Mesh(body,bronze)
  metal.castShadow=metal.receiveShadow=true
  root.add(metal)
  const statue=tuturutu(bronze)
  statue.figure.position.y=6.87
  statue.setYaw(yaw)
  root.add(statue.figure,statue.marker)

  const spray=fountainSpray(jets)
  root.add(spray.root)
  function animate(seconds:number) {
    ripple.offset.set(seconds*.039,seconds*.067)
    ripple.rotation=.13*Math.sin(seconds*.44)
    spray.animate(seconds)
  }
  function reflections(strength:number,dusk:number){
    bronze.envMapIntensity=.65*strength
    statue.statueMat.envMapIntensity=.78*strength
    water.envMapIntensity=.43*strength
    wet.envMapIntensity=.32*strength
    bronze.emissive.setRGB(.01*dusk,.22*dusk,.88*dusk)
    statue.uplight.value=dusk
    statue.statueMat.emissive.copy(bronze.emissive).multiplyScalar(1.6)
    water.emissive.setRGB(.001*dusk,.012*dusk,.045*dusk)
    spray.tint(strength)
  }
  return {root,animate,setYaw:statue.setYaw,env,reflections}
}
