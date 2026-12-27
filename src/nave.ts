// DCC_29. All four finishes come from the same Blender scene.
// Only the local light and surface response are calculated by the game.
import {BufferAttribute,BufferGeometry,Color,DoubleSide,Group,Mesh,MeshBasicMaterial} from 'three/webgpu'
import parts from './cathedralModel/nave.json'
import {naveMaterials} from './naveMaterials'

const pi=Math.PI
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))

/** Blender linked meshes share one record per shape. Expand directly into
 * indexed batches so each copy can receive different light at each corner. */
function finish(batch:number){
  const shapes=parts.filter(p=>p.batch===batch).map(p=>({
    ...p, points:new DataView(bytes(p.corners).buffer),indices:new DataView(bytes(p.index).buffer),
  }))
  let vertices=0,count=0
  for(const {points,indices,places} of shapes){
    vertices+=points.byteLength/15*(places.length/3)
    count+=indices.byteLength/2*(places.length/3)
  }
  const position=new Float32Array(vertices*3),normal=new Float32Array(vertices*3)
  const rgb=new Float32Array(vertices*3),uv=new Float32Array(vertices*2)
  const index=vertices>65535?new Uint32Array(count):new Uint16Array(count)
  let i=0,j=0
  for(const {points,indices,places,rgb:hex,shine} of shapes){
    const color=new Color(hex)
    for(let k=0;k<places.length;k+=3){
      for(let t=0;t<indices.byteLength;t+=2)index[j++]=i+indices.getUint16(t,true)
      const x=places[k]!,y=places[k+1]!,z=places[k+2]!
      // Each corner is three signed 32-bit coordinates in tenths of a
      // millimetre followed by the three signed bytes of the unit normal.
      for(let t=0;t<points.byteLength;t+=15,i++){
        const u=(points.getInt32(t,true)+x)/10000
        const v=(points.getInt32(t+4,true)+y)/10000
        const w=(points.getInt32(t+8,true)+z)/10000
        const nx=points.getInt8(t+12)/127,ny=points.getInt8(t+13)/127,nz=points.getInt8(t+14)/127
        position[i*3]=u
        position[i*3+1]=v
        position[i*3+2]=w
        normal[i*3]=nx
        normal[i*3+1]=ny
        normal[i*3+2]=nz
        uv[i*2]=(u+.67*w)*.39
        uv[i*2+1]=(v-.41*w+.13*u)*.39
        const bay=Math.cos(u*pi/4)
        const pool=Math.exp(-.19*((v-10)**2+(Math.abs(w)-5)**2))*(1-bay)
        const lamp=Math.exp(-.12*((v-15)**2+w*w))*(1+bay)
        const door=Math.exp(-.06*((w-12)**2+Math.min(u*u,(Math.abs(u)-38)**2)))
        const light=.159+.057*bay+.103*ny+.061*nz+.056*nx
          +pool*.36+lamp*.31+door*.56+.24*Math.max(0,(Math.abs(u)-26)/18)
        const carving=.71+.29*Math.abs(nx*.63+ny*.52+nz*.57)
        // Bake the overhang of the capital and the deep sanctuary mouldings
        // into the existing colours. Keep the pendant bulbs self-lit.
        let visibility=1
        if(v>7 && v<10.2 && Math.abs(Math.abs(w)-5)<1.5 && bay<-.38){
          const lip=Math.exp(-3.2*Math.abs(9.66-v))+.58*Math.exp(-4*Math.abs(9.04-v))
          visibility*=1-.54*lip
          if(ny<0)visibility*=1+.46*ny
        }
        let bounce=0
        if(u>30 && Math.abs(w)<5.5){
          // The apse ribs and the canopy screen the back wall from the aisle.
          if(u>40.3 && v<10){
            const behind=Math.max(0,Math.min(1,(3.1-Math.abs(w))*.85))
            visibility*=1-.56*behind*Math.min(1,(10-v)*.6)
          }
          if(v<5.5 && Math.abs(w)>3.6)visibility*=.64
          const side=Math.abs(w)-3.1
          bounce=.47*Math.exp(-.14*((u-37.4)**2+(v-5.1)**2+side*side))
            *Math.max(0,.52-.48*nx-.32*Math.sign(w)*nz)
        }
        const relief=Math.max(.19,.77-.35*nx+.25*ny+.29*nz)
        const k=(Math.max(.067,light+bounce)*carving*relief
          +shine*.49*Math.pow(Math.max(0,.86*nz+.51*Math.abs(nx)),18))*visibility
        if(hex===0xffdd65||hex===0xfffbd1||hex===0xfff8df||hex===0xffffff||hex===0xfffdee){
          rgb[i*3]=3.1
          rgb[i*3+1]=2.78
          rgb[i*3+2]=2.22
          continue
        }
        rgb[i*3]=color.r*k
        rgb[i*3+1]=color.g*k
        rgb[i*3+2]=color.b*k
      }
    }
  }
  return new BufferGeometry().setIndex(new BufferAttribute(index,1))
    .setAttribute('position',new BufferAttribute(position,3))
    .setAttribute('normal',new BufferAttribute(normal,3))
    .setAttribute('color',new BufferAttribute(rgb,3))
    .setAttribute('uv',new BufferAttribute(uv,2))
}

export function buildNave(){
  const nave=new Group()
  nave.name='Nave'
  nave.position.z=-12
  const plaster=new MeshBasicMaterial({vertexColors:true,side:DoubleSide})
  const {wood,floor,pipe,plaster:map}=naveMaterials(plaster.color)
  plaster.map=map
  const seal=new Group()
  seal.name='Organ seal'
  seal.position.set(-39.19,3.24,0)
  seal.rotation.y=pi/2
  nave.add(seal,new Mesh(finish(0),plaster),new Mesh(finish(1),wood),
    new Mesh(finish(2),floor),new Mesh(finish(3),pipe))
  return nave
}
