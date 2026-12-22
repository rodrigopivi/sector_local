import * as T from 'three/webgpu'
import {uniform,materialColor,materialRoughness,positionWorld,normalWorldGeometry} from 'three/tsl'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {weathered} from '../../../src/stone.ts'

const loader=new KTX2Loader().setTranscoderPath('/basis/').setWorkerLimit(1)
const params=new URLSearchParams(location.search)
const size=Number(params.get('size')),format=params.get('format')
const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:params.get('api')==='gl'})
renderer.setSize(960,600)
renderer.toneMapping=T.ACESFilmicToneMapping
document.body.append(renderer.domElement)
await renderer.init()
loader.detectSupport(renderer)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1.6,.02,30)
const materials={},rain=uniform(0)
const names=['sillar','timber','iron']
const channels=['color','normal','orm']
const stats={api:renderer.backend.isWebGPUBackend?'gpu':'gl',size,format,maps:[],bytes:0,gpu:0}
const sources=await Promise.all(names.flatMap(name=>channels.map(async kind=>{
  const key=name+'-'+kind
  const data=await (await fetch('/maps/'+size+'-'+key+'.'+format)).arrayBuffer()
  stats.bytes+=data.byteLength
  return {data,key,kind}
})))
const start=performance.now()
for(const {key,kind,data} of sources){
  const time=performance.now()
  let map
  const levels=Math.log2(size)+1
  if(format==='ktx2'){
    map=await new Promise((ok,fail)=>loader.parse(data,ok,fail))
    if(map.mipmaps.length!==levels||map.mipmaps.at(-1).width!==1)throw Error('Incomplete mip chain')
    if((map.colorSpace===T.SRGBColorSpace)!==(kind==='color'))throw Error('Transfer mismatch '+key)
    stats.gpu+=map.mipmaps.reduce((sum,m)=>sum+m.data.byteLength,0)
  }else{
    map=new T.Texture(await createImageBitmap(new Blob([data]),{colorSpaceConversion:'none'}))
    map.needsUpdate=true
    for(let n=size;n>=1;n/=2)stats.gpu+=4*n*n
  }
  stats.maps.push({key,levels,format:map.format,ms:performance.now()-time})
  map.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace
  map.flipY=false
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  materials[key]=map
}
stats.decode=performance.now()-start
// Shelter is a local test overhang. The church and game rain state are never modified.
const outside=positionWorld.x.abs().smoothstep(.59,.61).max(positionWorld.z.smoothstep(.405,.43))
const wet=outside.mul(normalWorldGeometry.y.smoothstep(-.95,-.3)).mul(rain)
for(const name of names){
  const orm=materials[name+'-orm']
  const properties={map:materials[name+'-color'],normalMap:materials[name+'-normal'],
    roughnessMap:orm,metalnessMap:orm,metalness:1,roughness:1}
  const mat=name==='sillar'?weathered(new T.MeshStandardMaterial(properties)):new T.MeshStandardNodeMaterial(properties)
  mat.colorNode=(mat.colorNode??materialColor).mul(wet.mul(-.28).add(1))
  mat.roughnessNode=(mat.roughnessNode??materialRoughness).mul(wet.mul(-.7).add(1))
  materials[name]=mat
}
stats.shared=new Set(names.map(n=>materials[n])).size
const spans={sillar:[1.58,.82],timber:[.72,1.44],iron:[.32,.32]}
function piece(name,x,y,z,w,h,d,offset=0){
  const geometry=new T.BoxGeometry(w,h,d)
  const uv=geometry.attributes.uv,pos=geometry.attributes.position,n=geometry.attributes.normal
  const [u,v]=spans[name]
  for(let i=0;i<uv.count;i++){
    const horizontal=Math.abs(n.getX(i))>.5?-pos.getZ(i)*n.getX(i):pos.getX(i)+x
    const vertical=Math.abs(n.getY(i))>.5?-pos.getZ(i)*n.getY(i):pos.getY(i)+y
    // The sill and lintel use the uncarved second course.
    if(name==='sillar'&&Math.abs(n.getY(i))>.5)
      uv.setXY(i,(horizontal+offset)/u,.75+vertical/(2.4*d))
    else uv.setXY(i,(horizontal+offset)/u,vertical/v)
  }
  const mesh=new T.Mesh(geometry,materials[name])
  mesh.position.set(x,y,z)
  scene.add(mesh)
}
for(let i=0;i<8;i++)piece('timber',(i-3.5)*.15,1.2,-.04,.147,2.4,.08,.018*i)
for(const side of [-1,1]){
  for(const y of [.105,1.10,2.285]){
    piece('iron',side*.38,y,.018,.43,.067,.036)
    for(let i=-1;i<=1;i++){
      const rivet=new T.Mesh(new T.SphereGeometry(.014,12,8),materials.iron)
      rivet.position.set(side*.38+i*.16,y,.037)
      scene.add(rivet)
    }
  }
  for(const y of [.60,1.75]){
    piece('timber',side*.3,y,.02,.47,.82,.05)
    for(const x of [-.215,.215])piece('timber',side*.3+x,y,.064,.04,.79,.044)
    for(const dy of [-.37,.37])piece('timber',side*.3,y+dy,.064,.42,.05,.044)
  }
  piece('iron',side*.1,1.23,.050,.11,.17,.081)
  const ring=new T.Mesh(new T.TorusGeometry(.047,.011,10,32),materials.iron)
  ring.position.set(side*.1,1.19,.119)
  scene.add(ring)
  // Adjacent pieces retain continuous world-phase grout on the outer face.
  for(const y of [.82,2.46])piece('sillar',side*1.43,y,0,1.66,1.64,.54,.18)
  piece('sillar',side*.73,1.23,.31,.26,2.46,.12,.18)
  for(const y of [.17,2.28])piece('sillar',side*.73,y,.325,.35,.18,.19,.18)
}
piece('sillar',0,2.86,0,1.2,.92,.54,.18)
piece('sillar',0,2.42,.19,1.88,.12,.48,.18)
for(let i=0;i<6;i++)piece('sillar',0,-.08,-.28+i*.34,4.6,.16,.338,.18)
// Broad reflected studio patch so the dark iron reads under grazing light.
const pixels=new Uint8Array(128*64*4)
for(let y=0;y<64;y++)for(let x=0;x<128;x++){
  const k=4*(y*128+x)
  const t=14+52*y/64+160*Math.exp(-(((x-39)/12)**2+((y-36)/6)**2))
  pixels.set([t*.96,t*.98,t,255],k)
}
const reflection=new T.DataTexture(pixels,128,64)
reflection.mapping=T.EquirectangularReflectionMapping
reflection.needsUpdate=true
materials.iron.envMap=reflection
materials.iron.envMapIntensity=1.25
const sky=new T.HemisphereLight(0xfff8ed,0x928678,1)
const rim=new T.DirectionalLight(0xc4ddff,1.1)
rim.position.set(-1,0,1.4)
scene.add(rim)
const sun=new T.DirectionalLight(0xffdaad,3)
const lamp=new T.PointLight(0xffb16a,0)
lamp.position.set(-.25,2.35,.87)
scene.add(sky,sun,lamp)
scene.background=new T.Color(0x394056)
window.pose=async(night,far,damp=night)=>{
  sky.color.set(night?0x96b6ef:0xfff8ed)
  sky.intensity=night?.47:1.16
  lamp.intensity=night?3.4:0
  rim.intensity=night?.29:.52
  sun.color.set(night?0x9bbbf6:0xffd6a2)
  sun.intensity=night?.56:3.1
  sun.position.set(-4,2,2.1)
  rain.value=damp?1:0
  camera.position.set(...(far?[2.25,1.56,3.8]:[1.31,1.47,1.49]))
  camera.lookAt(...(far?[0,1.32,.15]:[-.36,1.21,.21]))
  const times=[]
  for(let i=0;i<24;i++){
    await new Promise(requestAnimationFrame)
    const start=performance.now()
    renderer.render(scene,camera)
    if(i>=6)times.push(performance.now()-start)
  }
  times.sort((a,b)=>a-b)
  return {submitMs:times[9],calls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles}
}
// Force the RGBA fallback after timing the hardware path. Compare the
// transcoded mips against PNG level zero without a rendering color transform.
window.checkMaps=async()=>{
  const fallback=new KTX2Loader().setTranscoderPath('/basis/').setWorkerLimit(1)
  fallback.workerConfig={}
  const ctx=Object.assign(document.createElement('canvas'),{width:size,height:size}).getContext('2d',{willReadFrequently:true})
  const rows={}
  for(const {key,kind} of sources){
    const b=await (await fetch('/maps/'+size+'-'+key+'.ktx2')).arrayBuffer()
    const tex=await new Promise((ok,fail)=>fallback.parse(b,ok,fail))
    const png=await (await fetch('/maps/'+size+'-'+key+'.png')).blob()
    const image=await createImageBitmap(png,{colorSpaceConversion:'none'})
    ctx.drawImage(image,0,0)
    image.close()
    const original=ctx.getImageData(0,0,size,size).data
    let err=0
    const mip=tex.mipmaps[0].data
    for(let i=0;i<original.length;i++)if(i%4!==3)err+=(mip[i]-original[i])**2
    const rmse=Math.sqrt(err/(size*size*3))
    const last=Array.from(tex.mipmaps.at(-1).data.slice(0,3))
    if(!Number.isFinite(rmse)||rmse>16||kind==='normal'&&last[2]<220)throw Error(key+' mip error '+rmse+' '+last)
    rows[key]={rmse,last}
    tex.dispose()
  }
  fallback.dispose()
  return rows
}
window.probes=()=>[[-.34,1.53,.045],[-1.05,1.29,.27]].map(xyz=>{
  const v=new T.Vector3(...xyz).project(camera)
  return [Math.round(480*(v.x+1)),Math.round(300*(1-v.y))]
})
window.stats=stats
