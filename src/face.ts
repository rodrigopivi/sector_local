import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute,
  Mesh, MeshStandardMaterial, SRGBColorSpace, TextureLoader, TubeGeometry,
  Vector3, type Bone,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import complexion from './face.jpg'

// Millimetres in head space. Profiles give height, half-width, front and
// rear depth. The chin curves back under the jaw, clear of the collar.
const profile:[number,number,number,number][]=[
  [6,0,79,-79],[10,24,97,-43],[16,36,102,-14],[24,47,103,11],
  [34,56,100,33],[49,64,98,51],[68,70,97,73],[91,76,96,91],
  [108,77,94,99],[119,76,95,101],[134,76,99,103],[150,77,99,100],
  [173,76,96,96],[192,73,87,89],[211,59,69,73],[231,30,36,42],[237,0,0,0],
]
const bell=(d:number,w:number)=>Math.exp(-((d/w)**2)) // Gaussian falloff

function sculpt(){
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
  const slices=96,rows=100
  for(let j=0;j<=rows;j++){
    const y=6+231*j/rows
    const k=profile.findIndex(row=>row[0]>=y)
    const a=profile[Math.max(0,k-1)]!,b=profile[k]!
    const t=k?(y-a[0])/(b[0]-a[0]):0
    const at=(i:number)=>a[i]!*(1-t)+b[i]!*t
    const width=at(1),front=at(2),rear=at(3)
    for(let i=0;i<=slices;i++){
      // More samples along the nose and lips than at the back of the skull.
      const u=i*2/slices-1,angle=Math.PI*u*(.5+.5*Math.abs(u))
      const c=Math.cos(angle),x=width*Math.sin(angle),d=Math.abs(x)
      let z=(rear-front)/2-(rear+front)/2*c
      if(c>0){
        const feature=(offset:number,h:number,w:number,r:number)=>bell(d-offset,w)*bell(y-h,r)
        // Orbital rim, recessed sockets, rounded lids and cheek pads.
        z-=5*feature(32,132,26,9)-6*feature(32,116,21,12)
          +3*feature(32,116,12,6)+8*feature(43,94,22,17)
        // Nasal root, bridge, tip, wings and the crease below each nostril.
        z-=14*feature(0,105,10,26)+17*feature(0,85,12,12)
          +8*feature(13,80,7,7)-3*feature(11,76,4,3)
        z-=6*feature(0,59,29,20)+4*feature(7,56,14,4)+5*feature(0,47,18,4)
          -2*feature(0,51,19,2)+2*feature(0,24,23,9)
      }
      vertices.push(x*.001,y*.001,z*.001)
      // Orthographic projection aligned to pupils at 32 mm off centre.
      // Hold the outermost clear skin tone under the hair at the temples.
      const v=y>144?137+(y-144)*.48:y-7
      uv.push(.5-Math.max(-.396,Math.min(.396,x/174)),Math.max(.005,Math.min(.995,v/161)))
      const n=j*(slices+1)+i
      if(i && j)indices.push(n-slices-2,n-1,n,n-slices-2,n,n-slices-1)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function fitFace(head:Bone){
  const skin=new MeshStandardMaterial({color:0xd58d63,roughness:.67})
  if(typeof document!=='undefined'){
    new TextureLoader().load(complexion,map=>{
      map.colorSpace=SRGBColorSpace
      map.anisotropy=4
      skin.map=map
      skin.color.set(0xffffff)
      skin.needsUpdate=true
    })
  }
  const face=new Mesh(sculpt(),skin)
  face.name='Rostro'
  face.castShadow=face.receiveShadow=true
  head.add(face)

  // A pair of rounded acetate rims, nose bridge and hooked temples.
  const frame:BufferGeometry[]=[],glass:number[]=[],triangles:number[]=[]
  const point=(x:number,y:number,z:number)=>new Vector3(x*.001,y*.001,z*.001)
  const wire=(points:Vector3[],radius:number,closed=false)=>{
    frame.push(new TubeGeometry(new CatmullRomCurve3(points,closed),points.length*2,radius*.001,6,closed))
  }
  const curve=(x:number)=>-111+.0034*x*x
  const corner=(x:number)=>Math.sign(x)*Math.abs(x)**.68
  for(const s of [-1,1]){
    const outline:Vector3[]=[],start=glass.length/3
    glass.push(s*.036,.108,(curve(36)-2)*.001)
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20
      const y=corner(Math.sin(a)),x=36+26*corner(Math.cos(a))*(1+.055*y)
      const p=point(s*x,108+17*y+.045*(x-36),curve(x))
      outline.push(p)
      glass.push(p.x,p.y,p.z)
      triangles.push(start,start+i+1,start+(i+1)%40+1)
    }
    wire(outline,1.65,true)
    wire([point(s*61,117,curve(61)),point(s*68,117,-94),point(s*73,118,-64),
      point(s*79,119,-15),point(s*79,114,4),point(s*77,92,20)],2)
  }
  wire([point(-11,114,-111),point(0,117,-112),point(11,114,-111)],1.8)
  const rims=new Mesh(mergeGeometries(frame),new MeshStandardMaterial({color:0x211e1e,roughness:.32}))
  rims.name='Montura'
  rims.receiveShadow=true
  const lenses=new BufferGeometry()
  lenses.setAttribute('position',new Float32BufferAttribute(glass,3))
  lenses.setIndex(triangles)
  lenses.computeVertexNormals()
  const panes=new Mesh(lenses,new MeshStandardMaterial({
    color:0xbcd6df,roughness:.16,transparent:true,opacity:.07,depthWrite:false,side:DoubleSide,
  }))
  panes.material.forceSinglePass=true
  panes.name='Cristales'
  head.add(rims,panes)
}
