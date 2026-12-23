// ENV_69 • The visible part of the first Jerusalén opening.
//
// The fronts stand on mapped lines. Everything drawn on them is invented with
// the GEO_07 rules until the REF_15 photographs exist: no door, colour, floor
// count or sign here is evidence.
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,type Material,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coursedStone,facadeWriter,streetBatch,windowGlass} from '../streetFacade'
import {shopSigns} from '../santaCatalina/shops'
import {district} from '../sanFrancisco/contracts'
import {design,drawDesign,part} from '../northPilot/build'
import {openedNorth,openedZela} from './mode'
import {cycle,fromRoad,height,inside,kerbs,outline,start,street,ugarteStart,wallAt,walls,zelaStart,type BlockNumber,type XZ} from './layout'

/** Fronts shorter than this are the returns between two houses. */
const shortest=3.4
type Wall=Parameters<typeof part>[0]
const middle=(w:{a:XZ,b:XZ,nx:number,nz:number,length:number}):Wall=>
  ({x:(w.a.x+w.b.x)/2,z:(w.a.z+w.b.z)/2,nx:w.nx,nz:w.nz,width:w.length})
type House=ReturnType<typeof design>&{id:string,street:typeof walls[number]['street'],wall:Wall,left:boolean,right:boolean}
export const houses:House[]=[]
for(const [i,w] of walls.entries()){
  if(w.length<shortest)continue
  const n=Math.max(1,Math.round(w.length/10.5)),size=w.length/n
  for(let k=0;k<n;k++){
    const wall=part(middle(w),k*size,(k+1)*size),id=`jerusalen.${w.street}.${w.side}.${i}.${k}`
    // One house in three stays low, so the skyline steps as it does elsewhere.
    houses.push({id,street:w.street,wall,left:k===0,right:k===n-1,...design(id,size,42,(i*2+k)%3?2:1,houses.slice(-2),(i*2+k)%3?2:1)})
  }
}

type Batch=ReturnType<typeof streetBatch>
type Parts=Record<'stone'|'glass'|'signs',BufferGeometry[]>
const nothing=undefined as unknown as Material

export function jerusalenBuildings(source:MeshStandardMaterial){
  const group=new Group(),lights:XZ[]=[]
  group.name='Calle Jerusalén'
  const stone=source.clone()
  stone.vertexColors=true
  const material=coursedStone(stone),glass=windowGlass()
  let lettering:Material|undefined
  // Draw at level zero, then lift to the street. One house, one doorstep.
  function add(parts:Parts,level:number,draw:(m:Batch,g:Batch,s:ReturnType<typeof shopSigns>)=>void){
    const m=streetBatch(true),g=streetBatch(false,true),s=shopSigns()
    draw(m,g,s)
    const sign=s.build(()=>0)
    lettering??=sign?.material as Material|undefined
    for(const [kind,geometry] of [['stone',m.mesh(nothing).geometry],['glass',g.mesh(nothing).geometry],['signs',sign?.geometry]] as const){
      if(geometry?.getAttribute('position').count)parts[kind].push(geometry.translate(0,level,0))
    }
  }
  // One set of buffers for each street lets the frustum reject the one behind the player.
  const sections=openedNorth?['Jerusalén','Moral','Jerusalén norte','Ugarte este',...(openedZela?['Jerusalén a Zela','Zela este']:[])]:['Jerusalén','Moral']
  const section=(s:typeof walls[number]['street'])=>openedZela&&(s==='jerusalen-3'||s==='jerusalen-4'||s==='melgar')?4:s==='zela'?5:s==='moral'?1:s==='ugarte'?3:openedNorth&&s!=='jerusalen'&&s!=='san-jose'?2:0
  for(const [index,title] of sections.entries()){
    const first=index===0
    const parts:Parts={stone:[],glass:[],signs:[]}
    for(const [i,h] of houses.filter(h=>section(h.street)===index).entries()){
      const {x,z,nx,nz,width}=h.wall
      const at=(u:number)=>{
        const px=x+nz*u+nx*.1,pz=z-nx*u+nz*.1
        return inside(px,pz)?height(px,pz):street(pz)
      }
      // The sill is 12 cm above the base of the wall, 6 cm above the sidewalk.
      const base=at(h.door)-.06
      add(parts,base,(m,g,s)=>{
        drawDesign(m,g,s,h.wall,h)
        // Hold the mass back at the ends of a front, clear of the windows round the corner.
        const l=h.left?1.6:0,e=h.right?1.6:0,shift=(l-e)/2
        m.box(x-4*nx+nz*shift,h.height/2-.15,z-4*nz-nx*shift,nx,nz,width-l-e,h.height,6,h.wash,'ashlar')
        const low=Math.min(at(-width/2),at(width/2))-base-.3
        if(low<0)m.box(x-.41*nx,low/2,z-.41*nz,nx,nz,width,-low,1.18,0x998b7a)
        if(i%2)return
        const u=width/2-.6
        const lamp=(v:number,y:number,w:number,tall:number,d:number,tint=0x292929)=>
          m.box(x+u*nz+v*nx,y,z-u*nx+v*nz,nx,nz,w,tall,d,tint)
        lamp(.15,3.78,.12,.52,.21);lamp(.58,3.96,.058,.055,1);lamp(1,3.79,.045,.32,.045)
        lamp(1,3.58,.44,.105,.44);lamp(1,3.65,.29,.08,.29);lamp(1,3.31,.28,.45,.28,0xffdda2);lamp(1,3.06,.36,.08,.36)
        for(const e of [-.15,.15])m.box(x+(u+e)*nz+nx,3.3,z-(u+e)*nx+nz,nx,nz,.033,.44,.33,0x292929)
        lights.push({x:x+u*nz+nx,z:z-u*nx+nz})
      })
    }
    add(parts,0,m=>{
      // Plain returns where one front stands forward of the next.
      for(const w of walls)if(w.length<shortest&&section(w.street)===index){
        const {x,z,nx,nz,width}=middle(w),y=street(z)
        m.box(x-.75*nx,y+2.4,z-.75*nz,nx,nz,width+.02,5.4,1.5,0xd9ccb5,'ashlar')
      }
      if(!first)return
      for(let z=start.z-1;z>-174;z-=1.5)for(const side of [-1,1])
        m.box(cycle.x(z)+side*cycle.width/2,street(z)+.004,z,0,1,.075,.024,.88,0xede2c3)
    })
    // Beyond the two rails the streets go on, so neither view ends in the open.
    for(const [x,z,nx,nz,width,seed] of beyond[index]??[])add(parts,street(z)-.05,(m,g)=>
      facadeWriter(m,g,true)(x,z,nx,nz,width,7+seed%3,seed,false))
    for(const [kind,use] of [['stone',material],['glass',glass],['signs',lettering]] as const){
      if(!parts[kind].length||!use)continue
      const mesh=new Mesh(mergeGeometries(parts[kind]),use)
      mesh.name=`${title} ${kind}`
      mesh.receiveShadow=true
      mesh.castShadow=kind!=='signs'
      group.add(mesh)
    }
  }
  return {group,lights}
}
type End=readonly [number,number,number,number,number,number]
const sanJose:readonly End[]=[[225,-177.59,0,-1,34,5],[225,-188.07,0,1,34,10],[242,-182.8,-1,0,14,15]]
const beyond:Readonly<Record<number,readonly End[]>>=openedNorth?{0:sanJose,2:[
  ...(openedZela?[]:[[185.6,-341,1,0,34,3],[194.57,-341,-1,0,34,8],[190,-358,0,1,14,13]] as const),
  [225,-300.24,0,-1,34,6],[225,-311.59,0,1,34,11],[242,-306,-1,0,14,16],
],4:openedZela?[
  [188.5,-462,1,0,34,3],[198.12,-462,-1,0,34,8],[193.3,-479,0,1,14,13],
  [225,-422.1,0,-1,34,6],[225,-435.57,0,1,34,11],[242,-428.8,-1,0,16,16],
]:[]}:{0:[[184.57,-219,1,0,34,3],[189.99,-219,-1,0,34,8],[187.3,-236,0,1,12,13],...sanJose]}

function surface(){
  const pos:number[]=[],indices:number[]=[]
  /** Rows of columns with the same count. Rows run along the street. */
  function strip(rows:readonly (readonly [number,number][])[],lift=0){
    const n=rows[0]!.length,first=pos.length/3
    for(const row of rows)for(const [x,z] of row)pos.push(x,height(x,z)+lift,z)
    for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
      const a=first+(j-1)*n+i-1,b=a+1,c=a+n,d=c+1
      const up=(pos[3*b+2]!-pos[3*a+2]!)*(pos[3*c]!-pos[3*a]!)-(pos[3*b]!-pos[3*a]!)*(pos[3*c+2]!-pos[3*a+2]!)
      indices.push(...(up>0?[a,b,c,b,d,c]:[a,c,b,b,c,d]))
    }
  }
  function geometry(){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new Float32BufferAttribute(pos.flatMap((_,i)=>i%3?[]:[(pos[i]!+150)/2,(150-pos[i+2]!)/2]),2))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return {strip,geometry,quad(points:readonly [number,number][],lift=0){strip([[points[0]!,points[1]!],[points[2]!,points[3]!]],lift)}}
}
/** Where the two straight sidewalks end and the crossing begins. */
const mouth={x:180.5,z:-174}
/** The straight part of Jerusalén between Moral and Ugarte. */
const gap={near:-196,far:-296}
/** The same between Ugarte and Zela. */
const gap2={near:-325,far:-417}
const {curbRun}=district.profile
const span=(from:number,to:number,step:number)=>{
  const n=Math.ceil(Math.abs(to-from)/step)
  return Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
}
/** Sidewalks and road. The original cobbles already cover Moral up to X 150. */
export function jerusalenPaving(){
  const walks=surface(),road=surface()
  const breaks=(axis:0|1,from:number,to:number,step:number)=>
    [...new Set([...span(from,to,step),...outline.map(p=>p[axis]).filter(t=>t>Math.min(from,to)&&t<Math.max(from,to))])].sort((a,b)=>a-b)
  const zs=breaks(1,start.z,mouth.z,2),xs=breaks(0,start.x,mouth.x,2)
  for(const side of ['west','east'] as const){
    const s=side==='west'?-1:1
    walks.strip(zs.map(z=>{
      const k=kerbs[side](z),w=wallAt(side,z)
      return [[k,z],[k+s*curbRun,z],[w,z],[w+s*.5,z]]
    }))
  }
  for(const side of ['far','plaza'] as const){
    const s=side==='far'?-1:1
    walks.strip(xs.map(x=>{
      const k=(side==='far'?kerbs.north:kerbs.south)(x),w=wallAt(side,x)
      return [[x,k],[x,k+s*curbRun],[x,w],[x,w+s*.5]]
    }))
  }
  // Mercaderes' flat apron lies below the first metres. Stay just above it.
  road.strip(zs.map(z=>[[kerbs.west(z),z],[kerbs.east(z),z]]),.004)
  road.strip(xs.filter(x=>x>=150).concat(150).sort((a,b)=>a-b).map(x=>[[x,kerbs.north(x)],[x,kerbs.south(x)]]))
  // The crossing and both closed arms. Refine only where a kerb passes.
  function cell(x:number,z:number,size:number){
    const mid=fromRoad(x+size/2,z+size/2)
    if(size>.13&&Math.abs(mid)<size*.75+curbRun){
      for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]] as const)cell(x+i*size/2,z+j*size/2,size/2)
      return
    }
    const near=[[0,0],[1,0],[0,1],[1,1],[.5,.5]].some(([i,j])=>inside(x+i!*size,z+j!*size))
    if(!near)return
    ;(mid>0?walks:road).quad([[x,z],[x+size,z],[x,z+size],[x+size,z+size]])
  }
  for(let x=mouth.x;x<208.4;x++)for(let z=openedNorth?gap.near:-203;z<mouth.z;z++)cell(x,z,1)
  /** The same again for a later block: two straight streets. */
  function block(number:BlockNumber,zs:number[],xs:number[],far:(x:number)=>number,plaza:(x:number)=>number){
    for(const side of ['west','east'] as const){
      const s=side==='west'?-1:1
      walks.strip(zs.map(z=>{
        const k=kerbs[side](z),w=wallAt(side,z,number)
        return [[k,z],[k+s*curbRun,z],[w,z],[w+s*.5,z]]
      }))
    }
    for(const side of ['far','plaza'] as const){
      const s=side==='far'?-1:1
      walks.strip(xs.map(x=>{
        const k=(side==='far'?far:plaza)(x),w=wallAt(side,x,number)
        return [[x,k],[x,k+s*curbRun],[x,w],[x,w+s*.5]]
      }))
    }
    road.strip(zs.map(z=>[[kerbs.west(z),z],[kerbs.east(z),z]]))
    road.strip(xs.filter(x=>x>=150).concat(150).sort((a,b)=>a-b).map(x=>[[x,far(x)],[x,plaza(x)]]))
  }
  if(openedNorth){
    // ENV_72. Each block ends in one crossing.
    block(1,breaks(1,gap.near,gap.far,2),breaks(0,ugarteStart,mouth.x+2,2),kerbs.north2,kerbs.south2)
    for(let x=mouth.x+2;x<208.4;x++)for(let z=-325;z<gap.far;z++)cell(x,z,1)
  }
  if(openedZela){
    // ENV_73. Jerusalén stands 5 m further east at Zela.
    block(2,breaks(1,gap2.near,gap2.far,2),breaks(0,zelaStart,mouth.x+5,2),kerbs.north3,kerbs.south3)
    for(let x=mouth.x+5;x<208.4;x++)for(let z=-446;z<gap2.far;z++)cell(x,z,1)
  }
  // Ground under the views past the rails.
  const flat=(l:number,r:number,f:number,n:number)=>road.quad([[l,f],[r,f],[l,n],[r,n]],-.012)
  if(openedZela){flat(187,200,-483,-444);flat(207,246,-437,-420);flat(207,246,-313,-298)}
  else if(openedNorth){flat(184,196,-362,-323);flat(207,246,-313,-298)}
  else flat(183,192,-240,-201)
  flat(207,246,-190,-175)
  return {walks:walks.geometry(),road:road.geometry()}
}
