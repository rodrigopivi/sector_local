import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three/webgpu'

// Fictional names. Keep the lettering local, legible and independent of web fonts.
const trades=[
  ['LIBRERÍA','El Sillar','#294944',0x294944],
  ['TEXTILES','La Vicuña','#843c32',0x843c32],
  ['CAFÉ','Portal de Misti','#503528',0x503528],
  ['LIBROS','La Merced','#34455b',0x34455b],
  ['TEJIDOS','Pampa Alta','#964c31',0x964c31],
  ['CAFÉ','La Campiña','#465038',0x465038],
] as const
let material:MeshStandardMaterial|undefined
function enamel(){
  if(material)return material
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=1024
  const g=canvas.getContext('2d')!
  for(const [i,[trade,name,background]] of trades.entries()){
    g.save()
    g.translate(0,128*i)
    g.fillStyle=background
    g.fillRect(0,0,1024,128)
    g.strokeStyle='#dfb777'
    g.lineWidth=3
    g.strokeRect(9,9,1006,110)
    g.textAlign='center'
    g.fillStyle='#f4dbad'
    g.font='bold 39px Georgia,serif'
    g.fillText(trade,181,78)
    g.font='italic bold 78px Georgia,serif'
    g.fillStyle='#fff1d0'
    g.fillText(name,646,89,568)
    for(const u of [331,961]){
      g.beginPath()
      g.moveTo(u,31)
      g.lineTo(u+14,64)
      g.lineTo(u,97)
      g.lineTo(u-14,64)
      g.closePath()
      g.stroke()
    }
    g.restore()
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  material=new MeshStandardMaterial({map,roughness:.72,emissiveMap:map,emissive:0x29231d})
  return material
}

// One mesh per district. The four corners receive the same grade as their frame.
export function shopSigns(){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  function add(x:number,y:number,z:number,nx:number,nz:number,width:number,index:number){
    const i=xyz.length/3
    for(const v of [-1,1])for(const u of [-1,1]){
      xyz.push(x+u*nz*width/2,y+v*.175,z-u*nx*width/2)
      uv.push(.5+u*.499,1-(index+.5-v*.49)/8)
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
    return trades[index]![3]
  }
  function build(level:(x:number,z:number)=>number){
    if(!xyz.length || typeof document==='undefined')return
    for(let i=0;i<xyz.length;i+=3)xyz[i+1]=xyz[i+1]!+level(xyz[i]!,xyz[i+2]!)
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    g.computeVertexNormals()
    const mesh=new Mesh(g,enamel())
    mesh.name='Rótulos'
    mesh.receiveShadow=true
    return mesh
  }
  return {add,build}
}
