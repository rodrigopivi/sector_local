// ENV_92. Baked colour and relief in plaza metres. Keep the walk surface at
// its mapped outline. Heights and planting clearances are visual estimates.
import {BufferGeometry,Float32BufferAttribute,Shape,ShapeGeometry,Uint8BufferAttribute,Vector2} from 'three/webgpu'
import {grassEdge,palms,roses,trees,type Spot} from './gardenLayout.ts'

const {sin,cos,abs,max,min}=Math
const clamp=(x:number)=>max(0,min(x,1))
const trunks=[...palms,...trees]
function bare(x:number,z:number,plants:Spot[],radius:number){
  let nearest=1
  for(const [u,v] of plants)nearest=min(nearest,((x-u)**2+(z-v)**2)/(radius*radius))
  return (1-nearest)**2
}

// All blades are part of the lawn mesh, with grass colour in RGB and
// flexibility in A. No extra draws, alpha sorting or per-frame scattering.
function patch(){
  const xyz:number[]=[],color:number[]=[],index:number[]=[]
  function point(x:number,y:number,z:number,soil:number,light=1,flex=0){
    const lush=.5+.24*sin(1.27*x+.47*z)+.16*cos(2.3*z-.61*x)+.1*sin(5*x+4*z)
    const bright=light*(.91+.08*cos(3*x-2*z)+.07*sin(8*z+5*x))
    const green=(a:number,b:number,dirt:number)=>Math.round(255*clamp(bright*((a+(b-a)*lush)*(1-soil)+soil*dirt)))
    color.push(green(.182,.046,.113),green(.226,.167,.061),green(.034,.028,.022),Math.round(255*flex))
    xyz.push(x,y,z)
    return xyz.length/3-1
  }
  function finish(){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3))
    g.setAttribute('sward',new Uint8BufferAttribute(color,4,true))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return {point,xyz,index,finish}
}

function ripple(x:number,z:number){
  return .009*sin(1.41*x+.93*z)+.006*cos(3.25*z-.76*x)+.004*sin(5.7*x+3.12*z)
}

export function fountainTurf(){
  const {point,xyz,index,finish}=patch()
  const steps=112,ring=steps*4
  // Extra samples near the kerb, progressively wider strips under the basin.
  const inset=[0,.11,.29,.63,1.17,1.96,3.1,4.6]
  for(const [row,d] of inset.entries()){
    for(let side=0;side<4;side++)for(let i=0;i<steps;i++){
      const {base,root}=grassEdge(side,i,steps)
      const scale=(9.6-d)/(9.6-.106)
      const x=row?root[0]!*scale:base[0]!,z=row?root[2]!*scale:base[2]!
      const soil=bare(x,z,roses,.88)
      const y=row ? .093+ripple(x,z)*min(1,d*3)-.014*soil:.055
      point(x,y,z,row?soil:.63,row?1:.76)
    }
    if(row)for(let i=0;i<ring;i++){
      const a=(row-1)*ring+i,b=(row-1)*ring+(i+1)%ring
      index.push(a,a+ring,b,b,a+ring,b+ring)
    }
  }
  const center=point(0,.093,0,0)
  for(let i=0;i<ring;i++)index.push(center-ring+i,center,center-ring+(i+1)%ring)

  // Sample actual triangle surfaces so tufts stay rooted even on slopes.
  const firstBlade=xyz.length/3
  let seed=92
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const faces=index.length
  for(let i=0;i<faces;i+=3){
    const a=index[i]!*3,b=index[i+1]!*3,c=index[i+2]!*3
    const depth=9.6-max(abs(xyz[a]!),abs(xyz[a+2]!))
    if(depth>3.15)continue
    const count=depth<.16 ? 3 : (depth<1.5 || random()<.51 ? 1 : 0)
    for(let j=0;j<count;j++){
      const u=Math.sqrt(random()),v=random()
      const sample=(k:number)=>xyz[a+k]!*(1-u)+u*((1-v)*xyz[b+k]!+v*xyz[c+k]!)
      const x=sample(0),y=sample(1),z=sample(2)
      if(max(abs(x),abs(z))<5.9||bare(x,z,roses,.6)>.32)continue
      const angle=random()*Math.PI*2
      const h=(.016+.037*random())*clamp((9.58-max(abs(x),abs(z)))*17)
      if(h<.012)continue
      const dx=.0048*cos(angle),dz=.0048*sin(angle)
      const left=point(x-dx,y-.004,z-dz,0,.55)
      const right=point(x+dx,y-.004,z+dz,0,.55)
      const blades=random()<.56?2:3
      for(let k=0;k<blades;k++){
        const lean=1.9+random()*2.6,spread=(k-1)*3.2+random()*2
        const tip=point(x+spread*dx-lean*dz,y+h*(.66+.56*random()),z+spread*dz+lean*dx,
          0,.91+.94*random(),h/.054)
        index.push(left,right,tip)
      }
    }
  }
  const g=finish()
  // Upward-biased blade normals keep the short grass lit like the turf.
  const n=g.getAttribute('normal')
  for(let i=firstBlade;i<n.count;i++)n.setXYZ(i,n.getX(i)*.24,.97,n.getZ(i)*.24)
  return g
}

export function raisedTurf(outline:number[][]){
  const {point,xyz,index,finish}=patch()
  const shape=new ShapeGeometry(new Shape(outline.map(([x,z])=>new Vector2(x,-z!))))
  const p=shape.getAttribute('position')
  function add(x:number,z:number,edge:boolean){
    const soil=bare(x,z,trunks,1.15)
    return point(x,edge?0:ripple(x,z)-.012*soil,z,edge ? .41:soil,edge ? .84:1)
  }
  for(let i=0;i<p.count;i++)add(p.getX(i),-p.getY(i),true)
  const midpoints=new Map<number,number>()
  function length(a:number,b:number){
    return (xyz[a*3]!-xyz[b*3]!)**2+(xyz[a*3+2]!-xyz[b*3+2]!)**2
  }
  // Bisect long edges only, sharing each midpoint with the adjacent triangle.
  const boundary=new Set<number>()
  const key=(a:number,b:number)=>min(a,b)*65536+max(a,b)
  for(let i=0;i<p.count;i++)boundary.add(key(i,(i+1)%p.count))
  function split(a:number,b:number,c:number){
    const ab=length(a,b),bc=length(b,c),ca=length(c,a)
    if(max(ab,bc,ca)<=2.1**2){index.push(a,b,c);return}
    if(bc>ab&&bc>=ca){split(b,c,a);return}
    if(ca>ab){split(c,a,b);return}
    const id=key(a,b)
    let m=midpoints.get(id)
    if(m===undefined){
      const edge=boundary.has(id)
      m=add((xyz[a*3]!+xyz[b*3]!)/2,(xyz[a*3+2]!+xyz[b*3+2]!)/2,edge)
      if(edge){boundary.add(key(a,m));boundary.add(key(m,b))}
      midpoints.set(id,m)
    }
    split(a,m,c)
    split(m,b,c)
  }
  const faces=shape.index!.array
  for(let i=0;i<faces.length;i+=3)split(faces[i]!,faces[i+1]!,faces[i+2]!)
  shape.dispose()
  return finish()
}
