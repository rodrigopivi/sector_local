// ENV_62. What every interior is made with: a builder for small coloured
// shapes, the lamplit material, and the shade furniture and feet leave on a floor.
import {
  BoxGeometry,BufferGeometry,Color,DataTexture,Float32BufferAttribute,LatheGeometry,LinearFilter,
  MeshStandardNodeMaterial,RedFormat,Vector2,Vector3,type Mesh,type Object3D,
} from 'three/webgpu'
import {positionWorld,uniform} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {daylight,lamplight} from './shelter'

export function kit(){
  const parts:BufferGeometry[]=[]
  // Every shape here is indexed, and stays so: a third of the memory.
  function add(g:BufferGeometry,x:number,y:number,z:number,tint:number,shade=1){
    const c=new Color(tint).multiplyScalar(shade),n=g.getAttribute('position').count
    g.deleteAttribute('uv')
    const rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++)c.toArray(rgb,i*3)
    parts.push(g.setAttribute('color',new Float32BufferAttribute(rgb,3)).translate(x,y,z))
  }
  return {add,
    /** A box from its edges. */
    box:(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,tint:number,shade=1)=>
      add(new BoxGeometry(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,tint,shade),
    /** A turned shape from [radius, height] pairs. */
    turn:(x:number,y:number,z:number,line:readonly (readonly [number,number])[],tint:number,sides=12,shade=1)=>
      add(new LatheGeometry(line.map(([r,h])=>new Vector2(r,h)),sides),x,y,z,tint,shade),
    merge:()=>mergeGeometries(parts)}
}
export type Kit=ReturnType<typeof kit>

export function lit(roughness:number,options:ConstructorParameters<typeof MeshStandardNodeMaterial>[0]={}){
  const m=new MeshStandardNodeMaterial({vertexColors:true,roughness,...options})
  m.emissiveNode=lamplight();m.aoNode=daylight
  return m
}

type Box=readonly number[]
/**
 * How much light reaches each spot of a floor, 8 cm apart: a few rays to
 * the lamps and around, stopped by the furniture. It grounds tables and
 * chairs without shadow maps. Boxes are x0, x1, y0, y1, z0, z1 above the floor.
 */
export function bakeFloor({x0:west,x1:east,z0:north,z1:south,floor}:{x0:number,x1:number,z0:number,z1:number,floor:number},
  lamps:readonly {x:number,y:number,z:number}[],boxes:readonly Box[]){
  const cell=.08,w=Math.ceil((east-west)/cell),h=Math.ceil((south-north)/cell),data=new Uint8Array(w*h)
  const around=Array.from({length:14},(_,i)=>{const y=1-(i+.5)/16,r=Math.sqrt(1-y*y),a=i*2.39996;return [r*Math.cos(a),y,r*Math.sin(a)] as const})
  // Millions of slab checks at startup. Walk the six bounds in place
  // instead of allocating three axis tuples for every ray and box.
  function blocked(x:number,z:number,dx:number,dy:number,dz:number,far:number){
    boxesLoop:for(const box of boxes){
      let a=0,b=far
      for(let k=0;k<6;k+=2){
        const o=k===0?x:k===2 ? .005 : z,d=k===0?dx:k===2?dy:dz
        const lo=box[k]!,hi=box[k+1]!
        if(Math.abs(d)<1e-6){
          if(o<lo||o>hi)continue boxesLoop
          continue
        }
        const p=(lo-o)/d,q=(hi-o)/d
        a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))
        if(a>=b)continue boxesLoop
      }
      return true
    }
    return false
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=west+(i+.5)*cell,z=north+(j+.5)*cell
    let lit=0,all=0
    for(const l of lamps){
      const dx=l.x-x,dy=l.y-floor,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz,share=dy/Math.sqrt(d2)/(d2+.75)
      if(d2>20)continue
      all+=share*4
      for(const [ox,oz] of [[-.11,-.05],[.05,-.11],[.11,.05],[-.05,.11]] as const)if(!blocked(x,z,dx+ox,dy,dz+oz,1))lit+=share
    }
    let open=0
    for(const [dx,dy,dz] of around)if(!blocked(x,z,dx,dy,dz,1.6))open++
    data[j*w+i]=Math.round(255*(.14+.52*lit/Math.max(all,1e-6)+.34*open/around.length))
  }
  const map=new DataTexture(data,w,h,RedFormat)
  map.magFilter=map.minFilter=LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
  return map
}

/** The player's own shadow under so many lamps is a soft spot at the feet. */
export function footShadow(floor:Mesh<any,any>,scene:Object3D,level:number){
  const feet=uniform(new Vector3()),off=positionWorld.xz.sub(feet.xz)
  let walker:Object3D|undefined
  floor.onBeforeRender=()=>{
    if(walker?.parent!==scene)walker=scene.children.find(o=>o.name==='Caminante')
    if(walker)feet.value.copy(walker.position)
    else feet.value.set(0,0,0)
  }
  return off.dot(off).add(feet.y.sub(level).max(0).mul(.4)).smoothstep(.004,.13).mul(.5).add(.5)
}
