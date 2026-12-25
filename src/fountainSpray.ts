import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, DynamicDrawUsage,
  Group, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  PlaneGeometry, RepeatWrapping, LinearMipmapLinearFilter, Sphere, Vector3,
} from 'three/webgpu'
import { roof } from './blocks'
import { veilPoint, dropPosition, splashPosition, splashDuration, type Stream } from './fountainModel'

// A porous center, fine bubbles and a pair of incomplete crests. The texture
// covers a world-space disk, so rings remain horizontal from any viewpoint.
function foamTexture(){
  const n=128,data=new Uint8Array(n*n*4)
  let seed=411
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=seed/4294967296
    const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1
    const a=Math.atan2(y,x)
    const r=Math.hypot(x,y)+.027*Math.sin(9*a)+.016*Math.sin(15*a)
    const ring=(d:number)=>Math.max(0,1-Math.abs(r-d)*31)
    const alpha=Math.max(0,1-r*1.75)*(.07+noise*noise*.88)
      +(ring(.62)*.38+ring(.89)*.29)*(.42+.36*Math.cos(a*3))
    data.set([216,246,238,Math.min(255,alpha*255)],i*4)
  }
  const map=new DataTexture(data,n,n)
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  return map
}

// A single batched sheet for all lips. V is time of flight in seconds,
// so highlights accelerate down the same arcs as the individual droplets.
function fallingWater(jets:Stream[]){
  const w=64,h=256,rgba=new Uint8ClampedArray(w*h*4)
  for(let row=0;row<h;row++){
    const a=row*2*Math.PI/h
    for(let col=0;col<w;col++){
      const u=(col+.5)/w*2-1
      const x=u+.12*Math.sin(7*a+u*5)+.08*Math.cos(a*13-u*3)
      const streak=.5+.5*Math.sin(x*22+a*2+Math.cos(8*a+x*4))
      const beads=.5+.5*Math.cos(17*a+x*12+Math.sin(29*a-13*u))
      const light=.2+.8*beads
      const alpha=Math.max(0,1-u*u)*(.09+streak**3*.63)*light
      rgba.set([124+120*light,178+76*light,218+37*light,alpha*255],4*(row*w+col))
    }
  }
  const map=new DataTexture(new Uint8Array(rgba.buffer),w,h)
  map.wrapT=RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.needsUpdate=true
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const s of jets){
    for(let i=0;i<=16;i++){
      const t=i/16,base=xyz.length/3
      for(const side of [-1,1]){
        xyz.push(...veilPoint(s,t,side))
        uv.push((side+1)/2,s.phase+t*s.duration)
      }
      if(i)indices.push(base-2,base-1,base,base,base-1,base+1)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3))
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new MeshBasicMaterial({map,transparent:true,side:DoubleSide,depthWrite:false})
  material.forceSinglePass=true
  const mesh=new Mesh(geometry,material)
  mesh.renderOrder=1
  return mesh
}

/** Metres from the fountain, at the centre of the city. From farther streets the houses hide it, but not from above the roofs. */
const far=150

export function fountainSpray(jets:Stream[]){
  const root=new Group()
  const drops=28,splashes=7,total=jets.length*(drops+splashes)
  // One indexed mesh for all three tiers. Six points form each tapered drop.
  const geo=new BufferGeometry()
  const pos=new BufferAttribute(new Float32Array(total*18),3).setUsage(DynamicDrawUsage)
  const colors=new BufferAttribute(new Float32Array(total*24),4)
  const indices:number[]=[]
  for(let i=0;i<total;i++){
    const v=6*i
    for(let k=0;k<4;k++){
      const a=v+2+k,b=v+2+(k+1)%4
      indices.push(v,a,b,v+1,b,a)
    }
    const glint=.32+.52*(.5+.5*Math.sin(i*11.3))
    for(let k=0;k<6;k++)colors.setXYZW(v+k,.73,.94,1,k<2?.05:glint)
  }
  geo.setIndex(indices)
  geo.setAttribute('position',pos)
  // The unlit node pass still requests normals. Give the six vertices
  // of each drop their local axis, independent of the animated elongation.
  const normals=new Float32Array(total*18)
  for(let i=0;i<total;i++)normals.set([0,1,0,0,-1,0,1,0,0,0,0,1,-1,0,0,0,0,-1],18*i)
  geo.setAttribute('normal',new BufferAttribute(normals,3))
  geo.setAttribute('color',colors)
  geo.boundingSphere=new Sphere(new Vector3(0,3,0),4.3)
  const spray=new MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:DoubleSide})
  spray.forceSinglePass=true
  const surface=new MeshBasicMaterial({map:foamTexture(),transparent:true,depthWrite:false})
  const ripples=new InstancedMesh(new PlaneGeometry(2,2).rotateX(-Math.PI/2),surface,jets.length)
  ripples.instanceMatrix.setUsage(DynamicDrawUsage)
  ripples.boundingSphere=geo.boundingSphere.clone()
  const mist=new Mesh(geo,spray)
  mist.renderOrder=2
  ripples.renderOrder=1
  const veil=fallingWater(jets)
  root.add(mist,ripples,veil)
  const center=new Vector3(),matrix=new Matrix4()
  function place(seconds:number){
    veil.material.map!.offset.y=-(seconds%1)
    let v=0
    for(let j=0;j<jets.length;j++){
      const s=jets[j]!
      const age=(seconds*2.7+s.phase)%1
      const radius=s.spread*(.38+.61*age)
      matrix.makeRotationY(s.phase*19+seconds*.76).scale(center.set(radius,1,radius*(.81+.18*Math.cos(j*7))))
      matrix.setPosition(s.land*s.x,s.receiver+.004,s.land*s.z)
      ripples.setMatrixAt(j,matrix)
      for(let k=0;k<drops+splashes;k++){
        const seed=j*37+k
        const splash=k>=drops
        const t=splash?(seconds/splashDuration(s,seed)+s.phase+k*.618)%1:
          (1+seconds/s.duration+s.phase+(k+.32*Math.sin(17*seed))/drops)%1
        if(splash)splashPosition(s,t,seed,center)
        else dropPosition(s,t,seed,center)
        const {x,y,z}=center
        const width=s.width*(splash ? .73 : 1.13-.27*t)*(.89+.23*Math.sin(seed*13.72))
        const dt=splash?0:Math.min(t,1-t,(.86-.55*t+.22*Math.cos(seed*4.2))/drops)
        const dy=splash?width*1.45:2*(s.height-s.receiver)*t*dt
        const dr=s.travel*dt
        pos.setXYZ(v++,x-s.x*dr,y+dy,z-s.z*dr)
        pos.setXYZ(v++,x+s.x*dr,y-dy,z+s.z*dr)
        pos.setXYZ(v++,x+width,y,z)
        pos.setXYZ(v++,x,y,z+width)
        pos.setXYZ(v++,x-width,y,z)
        pos.setXYZ(v++,x,y,z-width)
      }
    }
    pos.needsUpdate=ripples.instanceMatrix.needsUpdate=true
  }
  const dusk=new Color(0x78baff),day=new Color(0xffffff)
  function tint(strength:number){
    spray.color.copy(dusk).lerp(day,strength)
    veil.material.color.copy(spray.color)
    surface.color.copy(spray.color)
    spray.opacity=.63+.37*strength
    surface.opacity=.74+.26*strength
  }
  // CORE_52. The place of every drop follows from the time alone, so it waits until
  // a camera draws the spray: the player's, or the mirror of the wet ground.
  let now=0,placed=NaN
  const animate=(seconds:number)=>{now=seconds}
  for(const mesh of [mist,ripples,veil])mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    if(now===placed)return
    center.setFromMatrixPosition(camera.matrixWorld)
    if(Math.abs(center.y)<roof && center.length()>far)return
    place(placed=now)
  }
  place(0)
  return {root,animate,tint}
}
