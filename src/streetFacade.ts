import type {OpeningPlan} from './generative/architecture/block'
import type {shopSigns} from './santaCatalina/shops'
import {
  BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Mesh, PlaneGeometry,
  MeshStandardMaterial, MeshStandardNodeMaterial, Uint8BufferAttribute, Uint16BufferAttribute, type Material, type Texture,
} from 'three/webgpu'
import { attribute, cameraPosition, context, diffuseColor, materialEmissive, uv, float, normalWorldGeometry, materialNormal, mix, normalViewGeometry, positionView, positionWorld, texture, vec2, vec3 } from 'three/tsl'
import { arcadeGrain } from './arcadeFinish'
import { fixtures } from './fixtureLight'
import { weathered } from './stone'
import { cube, ways, type Form, type PartNodes, type Parts } from './houseParts'

const washes=[0xeee4d4,0xd6b18a,0xfff9eb,0xbcb8aa,0xe0c3a5,0xe4ddd0]
const trim=0xfff6e5, iron=0x292929
const unit=new BoxGeometry()
const pane=new PlaneGeometry()
export type {Form} from './houseParts'
export type StreetBatch=ReturnType<typeof streetBatch>
type Infill='ashlar'|'pier'|'head'|'sill'|'plinth'|'surround'
// The fourth finish byte stores a ledge distance (0–39 or 255) on
// masonry. Reserve the middle range for joinery in the same draw.
const lantern=54
const reveal=64, timber=128, crossGrain=160, forged=192, strap=224
const joinery=[0x563e30,0x36504b,0x67402c,0x40494c]

// On joinery the unused mortar byte records proximity to a lit fanlight.
// All parts of a door share the same falloff in world metres.
function spill(y:number,lightY:number){
  return lightY ? Math.round(255*Math.max(0,Math.min(1,1+(y-lightY)/5))) : 0
}

// Bake in street coordinates. Use world-scale UVs even on the narrow reveals.
// Only the outward face is needed for glazing and thin joinery.
// With `shared`, repeated parts are placed there once each instead (CORE_40).
export function streetBatch(detailed=false,glazing=false,shared?:Parts){
  const finish:number[]=[]
  const xyz:number[]=[], rgba:number[]=[], normals:number[]=[], uv:number[]=[], indices:number[]=[]
  const color=new Color()
  function box(x:number,y:number,z:number,nx:number,nz:number,w:number,h:number,d:number,tint:number,infill?:Infill,jambs=0,lightY=0,slope=0){
    let start=xyz.length/3
    color.setHex(tint)
    const metal=tint===iron
    const wood=joinery.includes(tint) || tint===0x30231f
    // Plain boxes are the commonest part of all. Cut stone keeps its own, because
    // its shading follows the opening beside it, and so does wood under a lit fanlight.
    if(shared && d && !infill && !slope && !lightY)return shared.place(cube,x,y,z,nx,nz,w,h,d,color.r,color.g,color.b,
      tint===0xffdda2 ? lantern : metal ? forged : wood ? (w>h && tint!==0x30231f ? crossGrain : timber) : 255,ways.box)
    const geometry=d?unit:pane
    const {position,normal}=geometry.attributes
    // The finish byte of a course above an opening counts away from its top. In a tall one it ran
    // on through the numbers that mean lamp, wood and iron, which drew a white line at night. So
    // the front stops counting half a metre down, where the shading has long ended (DCC_26).
    const cut=detailed && infill==='head' && h>.76 ? .5/h : 0
    // Both primitives use four vertices and six indices per flat face.
    // Infill backs and buried horizontal joins are hidden by adjoining stone.
    for(let face=0;face<position!.count;face+=4){
      const ny=normal!.getY(face)
      if(infill && infill!=='ashlar' && normal!.getZ(face)<0)continue
      // Surround uprights butt into the sill and lintel. Their caps and
      // the end faces of continuous heads/sills are buried in the trim.
      if(ny && (infill==='pier' || (infill==='surround' && h>w)))continue
      if(normal!.getX(face) && (infill==='head' || infill==='sill'))continue
      if(ny>0 && infill==='head')continue
      if(ny<0 && (infill==='sill' || infill==='plinth'))continue
      const fronts=cut && normal!.getZ(face)>0 ? 2 : 1
      for(let part=0;part<fronts;part++){
      for(let i=face;i<face+4;i++){
        const u=position!.getX(i)*w, v=position!.getZ(i)*d
        // The lower edge of the upper strip, and the upper edge of the rest.
        const high=fronts===1 ? position!.getY(i) : (position!.getY(i)>0)===(part===0) ? part?-.5:.5 : .5-cut
        const a=normal!.getX(i), b=normal!.getZ(i)-ny*slope
        const X=x+u*nz+v*nx,Y=y+high*h+slope*v,Z=z-u*nx+v*nz
        xyz.push(X,Y,Z)
        const length=slope?Math.hypot(a,b,ny):1
        normals.push((a*nz+b*nx)/length,ny/length,(-a*nx+b*nz)/length)
        // Dim the inside of each reveal and the strip just below a cornice.
        let shade=1
        if(infill && infill!=='surround' && infill!=='ashlar'){
          const exposure=.5+.5*Math.sin(X*1.73+Z*2.31)
          if(infill==='plinth'){
            // A darker splash line fades unevenly up each block. Keep the
            // upper ledge lighter where it projects beyond the door trim.
            shade=Y<y ? .32+.23*exposure : .74+.23*exposure
          }else if(v<0)shade=.42
          else if(infill==='head')shade=1+(.28*exposure-.64)*(high+.5)
          else if(infill==='pier')shade=Y<1 ? .60+.26*exposure : .84+.16*exposure
          else if(infill==='sill' && Y>y)shade=.66+.24*exposure
        }
        if(detailed && tint===0xffdda2){
          finish.push(255,255,0,lantern)
        }else if(detailed && (wood || metal)){
          finish.push(255,255,spill(Y,lightY),metal ? forged : w>h && tint!==0x30231f ? crossGrain : timber)
        }else if(detailed && infill==='pier' && a && (jambs & (a<0 ? 4 : 8))){
          // Side faces see only the adjacent opening. Reuse the two
          // front contact distances for recess depth and vertical falloff.
          finish.push(v<0 ? 255 : 0,spill(Y,lightY),112,reveal)
        }else if(detailed){
          // Distances to both jambs and the course above in 2 cm steps.
          // 255 disables contact on open edges and non-masonry faces.
          const front=b>0 && infill==='pier'
          const left=front && (jambs&1) ? Math.round((w/2+u)*50) : 255
          const right=front && (jambs&2) ? Math.round((w/2-u)*50) : 255
          const top=b>0 && infill==='head' && !part ? Math.round((y+h/2-Y)*50) : 255
          // Joint strength also distinguishes the three cuts of stone.
          const strength=!infill || ny ? 0 : infill==='plinth' ? 255
            : infill==='surround' ? (h>w ? 190 : 0) : 112
          finish.push(Math.min(255,left),Math.min(255,right),strength,top)
        }
        // Opaque RGBA8 keeps a four-byte stride for both graphics backends.
        rgba.push(Math.round(color.r*shade*255),Math.round(color.g*shade*255),Math.round(color.b*shade*255),255)
        uv.push((a?v:b?u:X)/3+x*.23,(a||b?Y:Z)/3+z*.13)
      }
      const offset=face/4*6
      for(let i=offset;i<offset+6;i++)indices.push(start+geometry.index!.getX(i)-face)
      start+=4
      }
    }
  }
  /** What fills the corners above a round or low arch, between the crown and the springing line `rise` below it.
   * The curve is cut clean. y is the springing line, z the face of the wall. */
  function arch(x:number,y:number,z:number,nx:number,nz:number,w:number,rise:number,d:number,tint:number,stone:boolean,steps=20){
    color.setHex(tint)
    const r=(w*w/4+rise*rise)/2/rise,round=rise>=w/2-1e-3
    const at=(i:number)=>{
      // Even steps along the curve, so that the ends of a round arch stay smooth.
      const reach=round?Math.PI/2:Math.asin(w/2/r),a=reach*(2*i/steps-1),R=round?w/2:r
      return [R*Math.sin(a),Math.max(0,R*Math.cos(a)-(R-rise)),Math.sin(a),Math.cos(a)] as const
    }
    const add=(u:number,Y:number,v:number,a:number,c:number,b:number,shade:number,strength:number)=>{
      const X=x+u*nz+v*nx,Z=z-u*nx+v*nz
      xyz.push(X,y+Y,Z);normals.push(a*nz+b*nx,c,-a*nx+b*nz)
      rgba.push(Math.round(color.r*shade*255),Math.round(color.g*shade*255),Math.round(color.b*shade*255),255)
      uv.push((b?u:v)/3+x*.23,(y+Y)/3+z*.13)
      if(detailed)finish.push(255,255,strength,255)
    }
    for(let i=0;i<steps;i++){
      const p=at(i),q=at(i+1),front=xyz.length/3
      for(const [u,Y] of [[p[0],p[1]],[q[0],q[1]],[q[0],rise],[p[0],rise]] as const)add(u,Y,0,0,0,1,1,stone?112:0)
      indices.push(front,front+1,front+2,front,front+2,front+3)
      // The underside, dark towards the back like every reveal.
      for(const [e,v] of [[p,0],[p,-d],[q,-d],[q,0]] as const)add(e[0],e[1],v,-e[2],-e[3],0,v?.42:.9,0)
      indices.push(front+4,front+5,front+6,front+4,front+6,front+7)
    }
  }
  function windowPane(x:number,y:number,z:number,nx:number,nz:number,w:number,h:number,lit:boolean){
    const start=xyz.length/3
    const variation=Math.round(127+126*Math.sin(x*3+y+z*7))
    for(let i=0;i<4;i++){
      const u=i%2,v=i<2?1:0
      xyz.push(x+nz*(u-.5)*w,y+(v-.5)*h,z-nx*(u-.5)*w)
      normals.push(nx,0,nz)
      // Pane dimensions in 2 cm steps, tint and lamp state. All panes
      // are opaque. Normalized 16-bit UVs store both endpoints exactly.
      rgba.push(Math.round(w*50),Math.round(h*50),variation,lit?255:0)
      uv.push(u*65535,v*65535)
    }
    indices.push(start,start+2,start+1,start+2,start+3,start+1)
  }
  // A flat center and four sloping edges. The outer ring meets the backing
  // board, so no hidden rear face is needed. Local XY also locate the studs.
  function raised(x:number,y:number,z:number,nx:number,nz:number,w:number,h:number,tint:number,lightY:number){
    const first=xyz.length/3
    const metal=tint===iron, bevel=metal ? .014 : .046
    color.setHex(tint)
    for(const rim of [false,true]){
      const inset=rim ? 0 : bevel
      const depth=rim ? (metal ? -.037 : -.034) : 0
      for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]] as const){
        const u=sx*(w/2-inset),v=sy*(h/2-inset)
        xyz.push(x+nz*u+nx*depth,y+v,z-nx*u+nz*depth)
        const slope=rim ? (metal ? .64 : .48) : 0
        const front=Math.sqrt(1-2*slope*slope)
        normals.push(nx*front+nz*sx*slope,sy*slope,nz*front-nx*sx*slope)
        const shade=rim ? .55 : 1
        rgba.push(Math.round(color.r*shade*255),Math.round(color.g*shade*255),Math.round(color.b*shade*255),255)
        uv.push(u/3+x*.23,(y+v)/3+z*.13)
        finish.push(Math.round((.5+u/w)*255),Math.round((.5+v/h)*255),spill(y+v,lightY),metal ? strap : timber)
      }
    }
    indices.push(first,first+1,first+2,first,first+2,first+3)
    for(let i=0;i<4;i++){
      const a=first+i,b=first+(i+1)%4
      indices.push(a+4,b+4,b,a+4,b,a)
    }
  }
  // A folded lozenge in the wall plane. Use the same batch for carved
  // rosettes and for leaves so small details don't cost extra draws.
  function petal(x:number,y:number,z:number,nx:number,nz:number,angle:number,
    length:number,width:number,depth:number,tint:number){
    const start=xyz.length/3,cos=Math.cos(angle),sin=Math.sin(angle)
    color.setHex(tint)
    for(const [u,v,d] of [[0,0,0],[.46,-1,0],[1,0,0],[.46,1,0],[.46,0,1]] as const){
      const along=length*u,side=width*v
      const dx=cos*along-sin*side,dy=sin*along+cos*side
      xyz.push(x+nz*dx+nx*d*depth,y+dy,z-nx*dx+nz*d*depth)
      const tilt=v*.65,front=Math.sqrt(1-tilt*tilt)
      normals.push(nx*front-nz*sin*tilt,cos*tilt,nz*front+nx*sin*tilt)
      const shade=.51+.31*u+.32*d
      rgba.push(...[color.r,color.g,color.b].map(v=>Math.min(255,Math.round(255*v*shade))),255)
      uv.push(dx/3+x*.23,(y+dy)/3+z*.13)
      finish.push(255,255,0,255)
    }
    for(let j=0;j<4;j++)indices.push(start+j,start+(j+1)%4,start+4)
  }
  /** A modelled part in the same draw, stretched along the wall and upwards. */
  function form(part:Form,x:number,y:number,z:number,nx:number,nz:number,wide:number,tall:number,tint:number,kind:'upright'|'level'|'iron'|'plain'|'relief'='upright'){
    const first=xyz.length/3,{position:p,normal:n}=part
    color.setHex(tint)
    const cut={upright:timber,level:crossGrain,iron:forged,plain:255,relief:timber}[kind]
    if(shared)return shared.place(part,x,y,z,nx,nz,wide,tall,1,color.r,color.g,color.b,cut,kind==='relief'?ways.relief:ways.form)
    for(let i=0;i<p.length;i+=3){
      const u=p[i]!*wide,Y=y+p[i+1]!*tall,v=p[i+2]!
      const a=n[i]!/wide,c=n[i+1]!/tall,b=n[i+2]!,length=Math.hypot(a,b,c)
      const X=x+u*nz+v*nx,Z=z-u*nx+v*nz
      xyz.push(X,Y,Z)
      normals.push((a*nz+b*nx)/length,c/length,(-a*nx+b*nz)/length)
      // Shallow panels vanish in shade, where light comes from everywhere. Give
      // their edges the sky above and the street below, and the board its hollows.
      const shade=kind!=='relief'?part.shade?.[i/3]??1:b<.9*length?.72+.5*c/length:v<.004?.8:1.1
      rgba.push(...[color.r,color.g,color.b].map(q=>Math.min(255,Math.round(q*shade*255))),255)
      uv.push((Math.abs(a)>Math.abs(b)?v:u)/3+x*.23,(Math.abs(c)>.8*length?v:Y)/3+z*.13)
      if(detailed)finish.push(255,255,0,cut)
    }
    for(const i of part.index)indices.push(first+i)
  }
  function mesh(material:Material){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3))
    g.setAttribute('normal',new Float32BufferAttribute(normals,3))
    g.setAttribute(glazing?'paneInfo':'color',new Uint8BufferAttribute(rgba,4,true))
    g.setAttribute('uv',glazing?new Uint16BufferAttribute(uv,2,true):new Float32BufferAttribute(uv,2))
    if(detailed)g.setAttribute('stoneFinish',new Uint8BufferAttribute(finish,4,true))
    g.setIndex(indices)
    return new Mesh(g,material)
  }
  return {box,raised,windowPane,petal,form,arch,mesh}
}

// Keep courses continuous across separate piers, lintels and corner returns.
// The dimensions are provisional. Fade narrow seams before they alias.
// `parts` draws the shared parts of houseParts.ts with the same finish.
export function coursedStone(source:MeshStandardMaterial,parts?:PartNodes){
  const wall=weathered(source)
  const finish=parts?parts.finish:attribute('stoneFinish','vec4')
  const p=positionWorld
  const across=p.x.add(p.z)
  // Uprights have only bed joints. The low base is a single course.
  const base=finish.z.greaterThan(.9)
  const upright=finish.z.greaterThan(.6).and(finish.z.lessThan(.9))
  const row=base.select(0,p.y.div(.41))
  const column=across.div(.79).add(row.floor().mod(2).mul(.5))
  const grain=texture(arcadeGrain,vec2(across,p.y).mul(.24)).r
  const irregular=grain.sub(.5).mul(.009)
  const horizontal=base.select(1,row.sub(row.round()).abs().mul(.41))
  const vertical=upright.select(1,column.sub(column.round()).abs().mul(.79))
  const seam=horizontal.min(vertical).add(irregular).smoothstep(.001,.012).oneMinus()
  const fade=across.fwidth().max(p.y.fwidth()).smoothstep(.009,.055).oneMinus()
  const tone=texture(arcadeGrain,vec2(upright.select(0,column.floor()),row.floor()).add(.5).div(256)).level(float(0)).r
  // Retain coarse block variation past the distance at which joints alias.
  const stain=texture(arcadeGrain,vec2(across.mul(.079),p.y.mul(.023))).r
  const splash=p.y.smoothstep(.12,1.65).oneMinus().mul(stain.smoothstep(.34,.74))
  const wear=tone.mul(.26).add(.87).sub(seam.mul(.49)).sub(grain.smoothstep(.68,.9).mul(.19))
  const stone=wear.sub(1).mul(fade).mul(finish.z).add(1).sub(splash.mul(.24))
  const tag=finish.w.mul(255)
  const inside=tag.sub(reveal).abs().lessThan(1)
  const jamb=inside.select(0,finish.x.min(finish.y).mul(5.1).smoothstep(.16,.31).oneMinus())
  const ledge=finish.w.mul(5.1).smoothstep(.08,.34).oneMinus()
  const contact=jamb.mul(.32).add(ledge.mul(.31)).oneMinus()
  const fitted=tag.greaterThan(timber-1).and(tag.lessThan(strap+1))
  const metal=tag.greaterThan(forged-1).and(fitted)
  const cross=tag.sub(crossGrain).abs().lessThan(1)
  const along=cross.select(across,p.y), width=cross.select(p.y,across)
  const fibers=texture(arcadeGrain,vec2(width.mul(.52),along.mul(.022))).r
  const wood=vec3(1.12,1.04,.96).mul(fibers.mul(.74).add(.78))
  // Four fasteners on the door strap only. Fade them before they sparkle.
  const studX=finish.x.mul(4).fract().sub(.5)
  const radius=vec2(studX.mul(4),finish.y.sub(.5)).length()
  const stud=radius.smoothstep(.09,.19).oneMinus().mul(fade).mul(tag.sub(strap).abs().lessThan(1).select(1,0))
  const metalTone=vec3(.93,.98,1.04).mul(grain.mul(.52).add(.87)).add(stud.mul(4))
  const masonry=vec3(wall.colorNode!).mul(stone).mul(contact)
  // Sample stone maps outside divergent branches to preserve derivatives.
  const mask=fitted.select(1,0)
  wall.colorNode=mix(masonry,metal.select(metalTone,wood),mask)
  wall.normalNode=mix(parts?carved(source.normalMap!,parts.uv,wall.normalScale):materialNormal,normalViewGeometry,mask)
  wall.roughnessNode=mix(wall.roughnessNode!,metal.select(grain.mul(.19).add(.39),fibers.mul(.16).add(.56)),mask)
  wall.metalnessNode=metal.select(.54,0)
  // Warm indirect light stays inside the opening. A weaker street
  // bounce catches the top bevel of iron straps even on unlit doors.
  const falloff=inside.select(finish.y,fitted.select(finish.z,0))
  const pool=falloff.pow(3).mul(inside.select(finish.x.smoothstep(.16,.9).mul(.42),.78))
  // Use geometric normals here so the metal branch never samples the stone normal map.
  const edge=normalWorldGeometry.y.max(0).mul(.28).add(.045)
  const bounce=diffuseColor.rgb.mul(pool.add(fitted.select(.065,0)))
  wall.emissiveNode=bounce.add(metal.select(edge.mul(.16),0)).add(tag.sub(lantern).abs().lessThan(.5).select(3,0)).mul(vec3(1,.57,.26)).mul(fixtures)
  if(parts){
    // These parts have neither picture coordinates nor colours of their own.
    const getUV=()=>parts.uv
    wall.positionNode=parts.position
    wall.vertexColors=false
    wall.colorNode=vec3(context(wall.colorNode,{getUV})).mul(parts.colour)
    wall.roughnessNode=context(wall.roughnessNode,{getUV})
    if(source.aoMap)wall.aoNode=texture(source.aoMap,parts.uv).r
  }
  return wall
}
/** Three's own normal mapping reads the picture coordinates of the mesh. The same sums with others. */
function carved(map:Texture,st:PartNodes['uv'],{x,y}:{x:number,y:number}){
  const q0=positionView.dFdx(),q1=positionView.dFdy(),a=st.dFdx(),b=st.dFdy(),n=normalViewGeometry
  const p1=q1.cross(n),p0=n.cross(q0)
  const T=p1.mul(a.x).add(p0.mul(b.x)),B=p1.mul(a.y).add(p0.mul(b.y))
  const most=T.dot(T).max(B.dot(B)),scale=most.equal(0).select(0,most.inverseSqrt())
  const bump=texture(map,st).xyz.mul(2).sub(1)
  return T.mul(scale).mul(bump.x.mul(x)).add(B.mul(scale).mul(bump.y.mul(y))).add(n.mul(bump.z)).normalize()
}

// A shallow recess behind the pane. Project the sightline onto a warm
// backing and darken the returns where the ray leaves the opening.
export function windowGlass(){
  const glass=new MeshStandardNodeMaterial({color:0x32373a,emissive:0xa96025,roughness:.21})
  const info=attribute('paneInfo','vec4')
  const size=info.xy.mul(5.1)
  const eye=cameraPosition.sub(positionWorld).normalize()
  const n=normalWorldGeometry
  const facing=eye.dot(n).clamp(0,1)
  const tangent=vec2(eye.x.mul(n.z).sub(eye.z.mul(n.x)),eye.y)
  const depth=size.y.mul(.32).min(.62)
  const back=uv().sub(tangent.mul(depth.div(facing.max(.18))).div(size))
  const inset=back.min(back.oneMinus()).mul(size)
  const opening=inset.x.min(inset.y).smoothstep(-.14,.1)
  const center=vec2(info.z.mul(.52).add(.24),.68)
  const offset=back.sub(center).mul(vec2(1,1.2))
  const lamp=offset.dot(offset).mul(8).add(1).reciprocal()
  const rim=uv().min(uv().oneMinus()).mul(size)
  const edge=rim.x.min(rim.y).smoothstep(0,.085)
  const grain=texture(arcadeGrain,uv().mul(size).mul(.36)).r
  const warmth=opening.mul(lamp.mul(.83).add(.38)).add(.16)
    .mul(edge.mul(.65).add(.35)).mul(grain.mul(.14).add(.93))
  // The standard material supplies environment reflections. Reduce the
  // transmitted light at grazing angles as more sky reflects off the glass.
  const transmission=facing.oneMinus().pow(5).oneMinus()
  // Broad sky reflection for the vertical panes. The bright sky is
  // procedural and absent from the environment probe used by the material.
  const sky=eye.y.negate().smoothstep(-.12,.6)
  const reflection=vec3(.13,.23,.36).mul(sky).mul(fixtures.oneMinus())
    .mul(facing.oneMinus().mul(.72).add(.21))
  const interior=materialEmissive.mul(warmth).mul(transmission)
    .mul(fixtures.mul(4.35).add(.25)).mul(mix(vec3(1,.76,.62),vec3(.93,1.09,1.3),info.z))
  // In dark rooms the sky is the light source. Keep a faint cool
  // reflection at night, with the reveal and frame shading the edges.
  const exposure=edge.mul(.64).add(.36)
  const ambient=vec3(.038,.058,.087).mul(opening).mul(transmission)
    .mul(info.z.mul(.5).add(.5)).mul(fixtures.mul(-.92).add(1))
  const nightSky=vec3(.004,.008,.016).mul(sky).mul(fixtures)
  // The reflected sky grades toward a brighter horizon. A recessed
  // lintel shades the upper strip as the viewpoint moves along the street.
  const horizon=eye.y.negate().smoothstep(.16,.83).oneMinus()
  const gradient=horizon.mul(.67).add(.55).mul(opening.mul(.48).add(.52))
  const dark=reflection.mul(.53).add(nightSky).mul(gradient).add(ambient)
    .mul(exposure).mul(grain.mul(.1).add(.95))
  glass.emissiveNode=mix(dark,interior.add(reflection),info.w)
  return glass
}

// Centre of the wall at grade, unit normal facing out into the street.
// Flush ends let consecutive parcels share a roof line without overlapping caps.
// Leave room for the projecting pilasters and both jambs even on a short return.
export function entryWidth(span:number,height:number,secondary:boolean){
  return Math.min(span-1.06,Math.max(secondary?1.85:2.08,Math.min(2.56,height*(secondary?.59:.68))))
}

export function facadeWriter(masonry:StreetBatch,glazing:StreetBatch,flushEnds=false,signs?:ReturnType<typeof shopSigns>,surfaceLintels=false){
  return function front(x:number,z:number,nx:number,nz:number,width:number,h:number,seed:number,near:boolean,corner=0,wash?:number,original?:{z:number,width:number},plan?:OpeningPlan,walkIn=false){
    function piece(u:number,y:number,v:number,w:number,height:number,d:number,color:number,infill?:Infill,jambs=0,lightY=0){
      masonry.box(x+nz*u+nx*v,y,z-nx*u+nz*v,nx,nz,w,height,d,color,infill,jambs,lightY)
    }
    function blossom(u:number,y:number,v:number,size:number,color:number,count:number,angle:number){
      for(let j=0;j<count;j++){
        const a=angle+j*2*Math.PI/count
        masonry.petal(x+nz*u+nx*v,y,z-nx*u+nz*v,nx,nz,a,size,size*.33,size*.24,color)
      }
    }
    function windowBox(c:number,y:number,v:number,id:number){
      piece(c,y,v,1.18,.23,.23,0x92482e)
      piece(c,y+.102,v,1.22,.062,.27,0xb9643e)
      for(const side of [-1,1])piece(c+side*.35,y-.08,v-.1,.048,.1,.46,iron)
      for(let j=0;j<9;j++){
        const u=c+(j-4)*.135,a=id*1.7+j*2.4
        const top=y+.12+.062*Math.sin(a)
        blossom(u,top,v+.15,.22+.04*Math.sin(a),j%2?0x52692e:0x344f25,7,a)
        if(j%3===1)blossom(u,top-.16,v+.16,.16,0x3b632c,6,a)
        blossom(u+.055*Math.cos(a),top+.078,v+.21,.088,id%2?0xd43051:0xea5e41,6,a)
      }
    }
    // The two elevations meet at the first corner. Run one moulding
    // through and butt the other against its rear edge. Their horizontal
    // faces formerly occupied the same patch on both sides of the turn.
    function course(y:number,v:number,span:number,height:number,d:number,color:number,infill?:Infill){
      if(flushEnds)span=Math.min(span,width)
      if(!corner)return piece(0,y,v,span,height,d,color,infill)
      const overhang=(span-width)/2
      const joint=nx===0?v+d/2:v-d/2
      const change=joint-overhang
      piece(corner*change/2,y,v,span+change,height,d,color,infill)
    }
    const tint=wash??(!near && seed%4===1 ? 0xc5bc94 : washes[seed%washes.length]!)
    const count=plan?.bays??Math.round((original?.width??width)/(near?3.65:4.65)), span=width/count
    const floors=plan?.floors??(h<6?1:h>11?3:2), rise=h/floors
    // Keep the bevels seated on the backing and extend the reveals
    // to meet it. The old solid core was only 7 mm behind the joinery.
    const deep=wash!==undefined
    // ENV_60. A door that opens needs a hole through the backing and the sill.
    // Its leaves are drawn by the interior, under a fanlight that stays.
    const hole=walkIn?{c:(Math.floor(count/2)+.5)*span-width/2,w:1.84+(seed%3)*.12,head:rise-.78}:undefined
    const beside=hole?[[-width/2,hole.c-hole.w/2],[hole.c+hole.w/2,width/2]] as const:[]
    if(hole){
      for(const [a,b] of beside)piece((a+b)/2,h/2,-.87,b-a,h,.988,tint)
      piece(hole.c,(h+hole.head)/2,-.87,hole.w,h-hole.head,.988,tint)
    }else piece(0,h/2,deep?-1.16:-.87,width,h,deep?.39:.988,tint)
    if(deep){
      for(const sign of [-1,1])piece(sign*(width/2-.03),h/2,-.675,.06,h,.58,tint)
      piece(0,h-.1,-.67,width,.15,.59,tint)
    }
    // Plain stone parapets alternate with projecting two-course cornices.
    const plain=(corner && nx ? seed-2 : seed)%3===0 || floors===1
    if(!plain)course(h-.32,.04,width+.21,.27,.54,trim)
    course(h,.03,width+.32,plain ? .22 : .12,.78,plain?0xb7aa96:trim)
    if(!near && !plain && seed%2){
      for(const side of [-1,1]){
        const end=side*(width/2-.27)
        piece(end,h+.187,-.13,.5,.466,.57,tint)
        piece(end,h+.45,-.13,.65,.12,.72,trim)
      }
    }
    // REF_07. Deep window guards alternate with recessed double doors.
    const historic=wash!==undefined
    const gallery=historic && floors>1 && (plan?.gallery || wash===0xe89573 || seed%4===1)
    if(historic){
      if(seed%3!==1)for(let j=0;j<=count;j++){
        const u=(j-count/2)*span+(j===0?.23:j===count?-.23:0)
        piece(u,h/2,.082,.29,h,.165,trim,'surround')
        for(const y of [.35,rise-.48,h-.42]){
          piece(u,y,.135,.43,.19,.26,trim,'ashlar')
          piece(u,y+.13,.16,.5,.07,.31,trim)
        }
      }
      if(seed%2===0){
        piece(0,h-.58,.11,width,.12,.34,trim)
        const n=Math.floor(width/.38)
        for(let i=0;i<n;i++)piece((i+.5-n/2)*width/n,h-.22,.24,.16,.22,.18,trim)
      }
      if(gallery){
        const deck=rise+.68
        piece(0,deck,.516,width,.19,.988,0x563e30)
        piece(0,deck+1,.98,width,.09,.1,0x563e30)
        piece(0,deck+.19,.98,width,.06,.08,iron)
        piece(0,h+.19,.56,width,.15,1.26,0x30231f)
        for(let j=0;j<=count;j++){
          const u=(j-count/2)*(width-.2)/count
          piece(u,(h+deck)/2,.98,.12,h-deck,.12,0x563e30)
          piece(u,deck-.26,.43,.13,.34,.78,0x563e30)
        }
        const n=Math.floor(width/.155)
        for(let i=0;i<n;i++){
          // None beside a post, where both would show the same edge.
          const u=(i+.5-n/2)*width/n,post=(Math.round((u/(width-.2)+.5)*count)/count-.5)*(width-.2)
          if(Math.abs(u-post)>.09)piece(u,deck+.57,.98,.038,.86,.043,iron)
        }
      }
    }
    const plinthHeight=.49+.065*(seed%4)
    const plinthColor=[0xb6a999,0x9d9287,0xafa394][seed%3]!
    for(let level=0;level<floors;level++){
      const base=level*rise
      const finish=level&&wash===0xe89573?0xfff2da:tint
      if(level)course(base,.05,width,.17,.34,trim)
      const sill=level ? .68:.12, head=rise-.78
      const middle=base+(head+sill)/2
      const standardWidth=level?1.28+(seed%3)*.18:1.84+(seed%3)*.12
      const sideEntry=level===0 && count>1 ? (seed+2)%count : -1
      course(base+head+.39,-.18,width,.78,.4,finish,'head')
      if(hole && !level)for(const [a,b] of beside)piece((a+b)/2,sill/2,-.18,b-a,sill,.4,finish)
      else course(base+sill/2,-.18,width,sill,.4,finish,'sill')
      // Span the masonry between actual jambs so the smaller entry stays
      // centered under its window without leaving gaps at either end.
      const transom=base+head-.53
      const illuminated=(i:number)=>i>=0 && i<count && (seed+level*3+i*7)%5===0
      // Match the pier ends to the same joint as the head and sill.
      const joint=nx===0?.02:-.38
      let previousRight=-width/2-(corner<0?joint:0)
      for(let i=0;i<=count;i++){
        const c=(i+.5)*span-width/2
        const narrow=i===sideEntry
        const entrance=narrow||i===(plan?.entry??Math.floor(count/2))
        const shop=historic && !level && !entrance && seed%3!==0 && (i+seed)%2===0
        const w=historic&&!level
          ? entrance?entryWidth(span,head,narrow):Math.min(span-1.06,shop?2.55:standardWidth)
          : narrow?1.32:standardWidth
        const left=i===count ? width/2+(corner>0?joint:0) : c-w/2
        const axis=(previousRight+left)/2, pier=left-previousRight
        const lit=illuminated(i)
        const edges=(i>0?1:0)|(i<count?2:0)
        const spillSides=level ? 0 : (illuminated(i-1)?4:0)|(lit?8:0)
        piece(axis,middle,-.18,pier,head-sill,.4,finish,'pier',edges|spillSides,transom)
        // Keep the low threshold visible across each opening. Distant
        // terraces need only the front face, close corners expose the ends.
        if(!level){
          // A small return past the trim avoids coincident side faces.
          const lip=near ? .025 : 0
          const start=i===0 ? -width/2-(corner<0 && nx===0?.18:0) : previousRight-lip
          const end=i===count ? width/2+(corner>0 && nx===0?.18:0) : left+lip
          // It starts just before the wall, whose end lies in the same plane.
          piece((start+end)/2,plinthHeight/2,near ? .101 : .07,end-start,
            plinthHeight,near ? .158 : 0,plinthColor,'plinth')
        }
        if(i===count)break
        previousRight=c+w/2
        const lightY=lit && !level ? transom : 0
        const frame=joinery[(seed+level+Number(narrow))%joinery.length]!
        // Recess glazing behind the wood. Ground-floor light comes through
        // the fanlight only, leaving the paired door panels opaque.
        // Replace unlit upper infill in place. At street level keep
        // the opaque backing below the fanlight and the far doors simple.
        const gap=hole && !level && i===Math.floor(count/2)
        // Only the fanlight keeps its dark backing over an open door.
        const from=gap?transom:base+sill,tall=base+head-from
        if(!shop && (lit || !level))piece(c,gap?from+tall/2:middle,-.329,w,gap?tall:head-sill,0,level?0x263134:0x30231f,undefined,0,lightY)
        if(!shop && (lit || level || near)){
          const depth=-.30
          const inset=lit || !level
          glazing.windowPane(x+nz*c+nx*depth,level?middle:transom+.265,z-nx*c+nz*depth,nx,nz,
            inset?w-.13:w,level?head-sill-(lit ? .12 : 0):.48,lit)
        }
        if(!shop)piece(c,gap?from+tall/2:middle,-.274,.093,gap?tall:head-sill,0,frame,undefined,0,lightY)
        if(!shop)piece(c,transom,-.255,w,.105,0,frame,undefined,0,lightY)
        const balcony=near && !gallery && level===1 && (seed+i)%3!==1
        if(shop){
          // A fabric valance carries the shop name. Vary stock, spacing and
          // silhouette by trade. Keep every display behind the wall plane.
          // Preserve the business assigned to a bay when its wall moves back.
          const bay=original?c*original.width/width:c
          const index=Math.abs(Math.round(x+(original?.z??z)*3+bay*5)+seed)%6,trade=index%3
          const top=Math.min(3.36,head+.37),awning=w+.4
          const fabric=signs?.add(x+nz*c+nx*1.225,top-.37,z-nx*c+nz*1.225,nx,nz,awning,index)??frame
          const stripes=trade===2?1:trade===0?13:9
          for(let k=0;k<stripes;k++){
            const u=c+((k+.5)/stripes-.5)*awning,col=k%2?0xe8d6b6:fabric
            masonry.box(x+nz*u+nx*.61,top,z-nx*u+nz*.61,nx,nz,awning/stripes,.043,1.18,col,undefined,0,0,-.38)
          }
          piece(c,top-.37,1.19,awning,.36,.06,fabric)
          piece(c,middle,-.93,w,head-sill,.05,0x30231f)
          piece(c,.35,-.3,w,.7,.69,frame)
          piece(c,.7,-.36,w+.13,.087,.92,trim)
          piece(c,head-.06,-.5,w,.12,.96,frame)
          piece(c,head-.16,-.44,w*.79,.054,.16,0xffdda2)
          for(const sign of [-1,1]){
            piece(c+sign*(w/2-.05),middle,-.45,.10,head-sill,.91,frame)
            piece(c+sign*w*.42,top-.32,.64,.035,.05,1.12,iron)
          }
          const colors=[0x944d35,0xc49a5e,0x46706b,0xcfbc94,0x483c43,0xb87542]
          const rows=head>3.55?4:3
          for(let row=0;row<rows;row++){
            const y=.76+row*.50,v=row?-.56:-.22
            piece(c,y,v,w-.18,.044,.41,frame)
            const n=[18,5,8][trade]!
            for(let k=0;k<n;k++){
              const pitch=(w-.24)/n,height=.22+.04*((k*7+seed+row)%5)
              const u=c+(k+.5-n/2)*pitch,tone=colors[(k*5+row+seed)%6]!
              if(trade===0){
                piece(u,y+.02+height/2,v,pitch-.009,height,.24,tone)
                piece(u,y+.096,v+.126,pitch-.024,.018,.014,trim)
              }else if(trade===1){
                for(let t=0;t<3;t++){
                  piece(u,y+.08+t*.112,v,pitch-.046,.104,.30,colors[(k+row+2*t)%6]!)
                  piece(u,y+.08+t*.112,v+.154,pitch-.052,.021,.012,trim)
                }
              }else{
                piece(u,y+.028+height*.34,v,.15,height*.68,.15,tone)
                piece(u,y+.028+height*.34,v+.081,.132,.095,.012,trim)
                piece(u,y+.028+height*.8,v,.068,height*.27,.07,0x563e30)
              }
            }
          }
        }else if(historic && !level && !entrance){
          piece(c,.39,-.05,w,.78,.32,0xa18e77,'plinth')
          piece(c,.82,.06,w+.3,.14,.44,trim,'ashlar')
          glazing.windowPane(x+nz*c-nx*.2,middle+.1,z-nx*c-nz*.2,nx,nz,w-.04,transom-.9,lit)
          for(let j=-4;j<=4;j++)piece(c+j*w/9,(head+.86)/2,.16,.034,head-.86,.045,iron)
          for(const y of [1.03,1.73,head-.2])piece(c,y,.17,w+.05,.049,.059,iron)
        }else if(!level){
          if(!gap){
          function fitting(u:number,y:number,v:number,width:number,height:number,tint:number){
            if(near)masonry.raised(x+nz*u+nx*v,y,z-nx*u+nz*v,nx,nz,width,height,tint,lightY)
            else piece(u,y,v,width,height,0,tint)
          }
          for(const sign of [-1,1]){
            fitting(c+sign*w*.25,(base+sill+transom)/2,-.295,w*.425,transom-base-sill-.24,frame)
          }
          fitting(c,base+1.03,-.26,w,.115,iron)
          if(historic){
            piece(c,head+.233,.135,w+.72,.075,.36,trim)
            piece(c,head+.108,.198,.3,.29,.14,0xd3b995,'ashlar')
            for(let j=-2;j<=2;j++)piece(c+j*w*.16,transom+.27,-.214,.032,.46,.038,iron)
            for(const sign of [-1,1]){
              const u=c+sign*(w/2+.08)
              piece(u,head-.1,.11,.32,.18,.25,trim)
              piece(u,.365,.112,.29,.73,.28,0xaa9681,'plinth')
              for(const y of [.94,1.62,2.30])if(y<head-.28)
                piece(u,y,.14,.19,.065,.09,0xd2bfa4)
            }
          }
          if(historic)for(const sign of [-1,1]){
            for(const t of [.24,.74]){
              const dy=transom-base-sill
              fitting(c+sign*w*.25,base+sill+t*dy,-.248,w*.31,dy*.31,frame)
            }
            piece(c+sign*.13,1.18,-.208,.06,.23,.08,0xbb9665)
          }
          }
        }else{
          if(!balcony)piece(c,base+sill-.045,.115,w+.35,.135,near ? .37 : 0,trim)
          if((seed+i)%3===1)piece(c,middle,-.23,w,.074,0,frame)
        }
        if(!near){
          piece(c,base+head+.09,.06,w+.43,.18,0,trim)
          if(level && !plain && seed%2===1){
            piece(c,base+sill+.79,.13,w+.14,.085,0,iron)
            for(let k=-3;k<=3;k++)piece(c+k*w/6,base+sill+.395,.105,.055,.79,0,iron)
          }
          for(const sign of [-1,1])piece(c+sign*(w+.12)/2,middle,.045,.12,head-sill,0,trim)
          continue
        }
        // Uprights start on the +.02 m wall face. Continuing them
        // behind that plane duplicated 55 mm of the stone reveal.
        // Surface-mounted trim starts at the +.02 face of the head.
        // A buried lintel otherwise duplicates the underside of the reveal.
        if(surfaceLintels)piece(c,base+head+.1,.1175,w+.52,.2,.195,trim,'surround')
        else piece(c,base+head+.1,.08,w+.52,.2,.27,trim,'surround')
        for(const sign of [-1,1])piece(c+sign*(w+.16)/2,middle,.0775,.16,head-sill,.115,trim,'surround')
        if(historic && level===1 && (gallery || balcony) && (seed+i)%3!==2)
          windowBox(c,base+sill+.87,gallery?1.14:.91,seed+i)
        if(balcony){
          const y=base+sill
          piece(c,y,.32,w+.57,.17,.89,0xb0a698)
          piece(c,y+1,.75,w+.5,.085,.08,iron)
          for(let k=-5;k<=5;k++)piece(c+k*(w+.42)/10,y+.53,.75,.053,.96,0,iron)
          // Face each return along the street. The main balusters become
          // edge-on at the corner, where the return carries the silhouette.
          for(const side of [-1,1]){
            const end=c+side*(w+.42)/2
            const sx=side*nz,sz=-side*nx
            function rail(v:number,dy:number,width:number,height:number){
              masonry.box(x+nz*end+nx*v,y+dy,z-nx*end+nz*v,sx,sz,width,height,0,iron)
            }
            rail(.39,1,.76,.085)
            for(const v of [.15,.35,.55,.75])rail(v,.53,.061,.96)
          }
        }
      }
    }
  }
}
