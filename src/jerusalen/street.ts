// ENV_74. What the opened streets share: houses along mapped lines and the
// paving between them. First written for Jerusalén (ENV_69).
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,type Material,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coursedStone,facadeWriter,streetBatch,windowGlass} from '../streetFacade'
import {houseParts,partNodes,sharedParts} from '../houseParts'
import {shopSigns} from '../santaCatalina/shops'
import {design,drawDesign,part} from '../northPilot/build'

type XZ={x:number,z:number}
type Line={readonly street:string,readonly side:string,readonly a:XZ,readonly b:XZ,readonly nx:number,readonly nz:number,readonly length:number}
/** Fronts shorter than this are the returns between two houses. */
const shortest=3.4
type Wall=Parameters<typeof part>[0]
const middle=(w:Line):Wall=>
  ({x:(w.a.x+w.b.x)/2,z:(w.a.z+w.b.z)/2,nx:w.nx,nz:w.nz,width:w.length})
export type House<S extends string=string>=ReturnType<typeof design>&{id:string,street:S,wall:Wall,left:boolean,right:boolean}
/** Lots along the walls. One house in three stays low, so the skyline steps as it does elsewhere. */
export function plot<W extends Line>(prefix:string,walls:readonly W[],tall:(w:W)=>number|undefined=()=>undefined,skip:(w:W)=>boolean=()=>false){
  const houses:House<W['street']>[]=[]
  for(const [i,w] of walls.entries()){
    if(w.length<shortest||skip(w))continue
    const n=Math.max(1,Math.round(w.length/10.5)),size=w.length/n
    for(let k=0;k<n;k++){
      const wall=part(middle(w),k*size,(k+1)*size),id=`${prefix}.${w.street}.${w.side}.${i}.${k}`,floors=tall(w)??((i*2+k)%3?2:1)
      houses.push({id,street:w.street,wall,left:k===0,right:k===n-1,...design(id,size,42,floors,houses.slice(-2),floors)})
    }
  }
  return houses
}

type Batch=ReturnType<typeof streetBatch>
type Parts=Record<'stone'|'glass'|'signs',BufferGeometry[]>
const nothing=undefined as unknown as Material

export type End=readonly [number,number,number,number,number,number]
/** One set of buffers for each street lets the frustum reject the one behind the player. */
export type Section<S extends string>={title:string,has:(street:S)=>boolean,ends?:readonly End[],extra?:(m:Batch)=>void}
export function drawStreets<S extends string,W extends Line&{street:S}=Line&{street:S}>(source:MeshStandardMaterial,name:string,houses:readonly House<S>[],walls:readonly W[],
  sections:readonly Section<S>[],/** Pavement, also asked just outside the outline. */level:(x:number,z:number)=>number,/** Road beside a wall. */street:(z:number,x:number)=>number,skip:(w:W)=>boolean=()=>false){
  const group=new Group(),lights:XZ[]=[],/** Foot of each front, for checks. */ feet:(Wall&{y:number})[]=[]
  group.name=name
  const stone=source.clone()
  stone.vertexColors=true
  const material=coursedStone(stone),glass=windowGlass()
  // CORE_40. The houses share one copy of their repeated parts.
  const share=sharedParts()
  let joinery:Material|undefined
  let lettering:Material|undefined
  // Draw at level zero, then lift to the street. One house, one doorstep.
  function add(parts:Parts,shared:ReturnType<typeof houseParts>|undefined,level:number,draw:(m:Batch,g:Batch,s:ReturnType<typeof shopSigns>)=>void){
    const m=streetBatch(true,false,shared),g=streetBatch(false,true),s=shopSigns()
    draw(m,g,s)
    shared?.lift(level)
    const sign=s.build(()=>0)
    lettering??=sign?.material as Material|undefined
    for(const [kind,geometry] of [['stone',m.mesh(nothing).geometry],['glass',g.mesh(nothing).geometry],['signs',sign?.geometry]] as const){
      if(geometry?.getAttribute('position').count)parts[kind].push(geometry.translate(0,level,0))
    }
  }
  for(const {title,has,ends,extra} of sections){
    const parts:Parts={stone:[],glass:[],signs:[]},shared=share?houseParts():undefined
    for(const [i,h] of houses.filter(h=>has(h.street)).entries()){
      const {x,z,nx,nz,width}=h.wall
      const at=(u:number)=>{
        return level(x+nz*u+nx*.1,z-nx*u+nz*.1)
      }
      // The sill is 12 cm above the base of the wall, 6 cm above the sidewalk.
      const base=at(h.door)-.06
      feet.push({...h.wall,y:base})
      add(parts,shared,base,(m,g,s)=>{
        drawDesign(m,g,s,h.wall,h)
        // Hold the mass back at the ends of a front, clear of the windows round the corner.
        const l=h.left?1.6:0,e=h.right?1.6:0,shift=(l-e)/2
        // The mass ends 1 cm short, out of the plane of the wall behind the windows (ENV_90).
        m.box(x-4*nx+nz*shift,h.height/2-.15,z-4*nz-nx*shift,nx,nz,width-l-e-.02,h.height,6,h.wash,'ashlar')
        const low=Math.min(at(-width/2),at(width/2))-base-.3
        if(low<0)m.box(x-.41*nx,low/2,z-.41*nz,nx,nz,width,-low,1.18,0x998b7a)
        if(i%2)return
        const u=width/2-.6
        // Where the boards of a gallery end at the height of the arm, it passes a little higher.
        const boards=h.height/h.plan.floors+.585,arm=!h.style&&Math.abs(boards-3.9325)<.012?3.985:3.96
        const lamp=(v:number,y:number,w:number,tall:number,d:number,tint=0x292929)=>
          m.box(x+u*nz+v*nx,y,z-u*nx+v*nz,nx,nz,w,tall,d,tint)
        lamp(.15,3.78,.12,.52,.21);lamp(.58,arm,.058,.055,1);lamp(1,3.79,.045,.32,.045)
        lamp(1,3.58,.44,.105,.44);lamp(1,3.65,.29,.08,.29);lamp(1,3.31,.28,.45,.28,0xffdda2);lamp(1,3.06,.36,.08,.36)
        for(const e of [-.15,.15])m.box(x+(u+e)*nz+nx,3.3,z-(u+e)*nx+nz,nx,nz,.033,.46,.33,0x292929)
        lights.push({x:x+u*nz+nx,z:z-u*nx+nz})
      })
    }
    add(parts,shared,0,m=>{
      // Plain returns where one front stands forward of the next.
      for(const w of walls)if(w.length<shortest&&has(w.street)&&!skip(w)){
        const {x,z,nx,nz,width}=middle(w),y=street(z,x)
        m.box(x-.75*nx,y+2.4,z-.75*nz,nx,nz,width+.02,5.4,1.5,0xd9ccb5,'ashlar')
      }
      extra?.(m)
    })
    // Beyond the two rails the streets go on, so neither view ends in the open.
    for(const [x,z,nx,nz,width,seed] of ends??[])add(parts,shared,street(z,x)-.05,(m,g)=>
      facadeWriter(m,g,true)(x,z,nx,nz,width,7+seed%3,seed,false))
    for(const [kind,use] of [['stone',material],['glass',glass],['signs',lettering]] as const){
      if(!parts[kind].length||!use)continue
      const mesh=new Mesh(mergeGeometries(parts[kind]),use)
      mesh.name=`${title} ${kind}`
      mesh.receiveShadow=true
      mesh.castShadow=kind!=='signs'
      group.add(mesh)
      if(kind!=='stone'||!shared?.count)continue
      // A child of the stone, so the rules of blocks.ts show and hide it too.
      const fittings=shared.mesh(joinery??=coursedStone(stone,partNodes()))
      fittings.name=`${title} parts`
      fittings.castShadow=fittings.receiveShadow=true
      mesh.add(fittings)
    }
  }
  group.userData.feet=feet
  return {group,lights}
}
export function surface(height:(x:number,z:number)=>number){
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
