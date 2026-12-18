import { stairPlan } from './portalStairs'
import { arcadeBuilding, buildingDepth, frontage } from './arcadeBuilding'
import { materialColor, texture, uv } from 'three/tsl'
import { arcadeFinish, arcadeGrain, archProfile, archStones } from './arcadeFinish'
import { arcadePools } from './fixtureLight'
import { arcadeTile, cutBlock, weathered } from './stone'
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, MeshStandardNodeMaterial, PlaneGeometry, RingGeometry, Shape,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, type BufferGeometry, type PerspectiveCamera,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bayLayout } from './bays'

type Portal = 'Flores'|'Municipal'|'San Agustín'
const iron=0x282929, plaster=0xf3ecdd, wood=0x945f3c, glass=0x647d86, dark=0x242321
const sides=[-1,1]

// One local atlas for the small painted wayfinding plaques on all three runs.
function stairSigns(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#15403c'
  ctx.fillRect(0,0,512,512)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.strokeStyle=ctx.fillStyle='#ffdfa0'
  ctx.lineWidth=4
  for(const [i,label] of ['ESCALERA','GALERÍA','AZOTEA','BAJADA'].entries()){
    const y=i*128
    ctx.strokeRect(9,y+9,494,110)
    ctx.font='bold 66px Georgia, serif'
    ctx.fillText(label,256,y+70,450)
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}
const signs=new MeshStandardMaterial({map:stairSigns(),roughness:.68})

// Merge a single module by material, then instance it at each measured station.
export function portales(name:Portal,length:number,count:number,floor:number,sillar:MeshStandardMaterial) {
  const {pitch,pier,radius,spring,columns,centers}=bayLayout(length,count,floor)
  const group=new Group()
  const stairPlaques:InstancedMesh[]=[]
  group.name=name
  const municipal=name==='Municipal', flores=name==='Flores'
  const tint=municipal?0xdedbd3:flores?0xe8e3dc:0xd3c8b9
  const stone=sillar.clone()
  stone.vertexColors=true
  const worn=weathered(stone)
  worn.emissiveNode=arcadePools(pitch,floor,centers[0]!,centers[count-1]!)
  arcadeFinish(worn,pitch,floor,centers[0]!,spring,municipal,radius,pier)
  const plain=new MeshStandardNodeMaterial({roughness:.66,vertexColors:true})
  const grain=texture(arcadeGrain,uv()).r
  plain.colorNode=materialColor.mul(grain.mul(.43).add(.85))
  plain.emissiveNode=arcadePools(pitch,floor,centers[0]!,centers[count-1]!).mul(.82)
  const lamp=new MeshStandardMaterial({emissive:0xffcd86,emissiveIntensity:.76})
  type Finish=MeshStandardMaterial|MeshStandardNodeMaterial
  const tiles=new Set<BufferGeometry>()
  let floorBatch:BufferGeometry|undefined,farCount=0
  const parts=new Map<Finish,BufferGeometry[]>()
  const timber=new Set([wood,0x825e4a,0x426661,0x385751,0x72422c,0xc17a4f])
  function put(geo:BufferGeometry,x:number,y:number,z:number,color:number,m:Finish=stone) {
    // Each piece has one finish. Preserve the shape's split vertices at
    // sharp normals and UV seams while sharing corners within each face.
    if(!geo.index)geo.setIndex(Array.from({length:geo.getAttribute('position').count},(_,i)=>i))
    geo.translate(x,y,z)
    const p=geo.getAttribute('position'),n=geo.getAttribute('normal'),uv=geo.getAttribute('uv')
    const rgb=new Float32Array(p.count*3)
    const c=new Color(color)
    const phase=Math.sin(x*8+y*12+z*3)
    if(m===stone)c.multiplyScalar(.95+.05*phase)
    // Map grain along the long axis of each board. Non-wood parts in the
    // same batch sample a constant texel, including glass and ironwork.
    const isTile=tiles.has(geo)
    const board=m===plain && timber.has(color)
    if(board)geo.computeBoundingBox()
    const bounds=geo.boundingBox
    const upright=board && bounds!.max.y-bounds!.min.y>bounds!.max.x-bounds!.min.x
    for(let i=0;i<p.count;i++){
      // Recessed sides receive less light than the worn upper surface.
      const shade=isTile && p.getY(i)<y ? .68 : 1
      rgb[3*i]=c.r*shade
      rgb[3*i+1]=c.g*shade
      rgb[3*i+2]=c.b*shade
      if(m===signs)continue
      if(m===plain){
        if(!board)uv.setXY(i,0,0)
        else {
          const a=p.getX(i),b=p.getY(i)+p.getZ(i)
          uv.setXY(i,(upright?a:b)*.33+phase,(upright?b:a)*.021)
        }
      }else if(Math.abs(n.getY(i))>.72)uv.setXY(i,p.getX(i)+phase,-p.getZ(i))
      else uv.setXY(i,(Math.abs(n.getX(i))>.7?-p.getZ(i):p.getX(i))+phase,p.getY(i))
    }
    geo.setAttribute('color',new Float32BufferAttribute(rgb,3))
    if(!parts.has(m))parts.set(m,[])
    parts.get(m)!.push(geo)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,col=tint,m:Finish=stone) {
    put(new BoxGeometry(w,h,d),x,y,z,col,m)
  }
  function repeat(at:number[],masonry=worn) {
    for(const [mat,pieces] of parts) {
      if(!at.length)continue
      mat.vertexColors=true
      const geometry=mergeGeometries(pieces)
      if(mat===stone && tiles.size){
        // Keep top faces and their chamfers at all distances. Append only
        // the narrow sides so both levels share one draw.
        const fixed:number[]=[],detail:number[]=[]
        const normal=geometry.getAttribute('normal')
        const indices=geometry.index!
        let start=0
        for(const piece of pieces){
          const tile=tiles.has(piece)
          const end=start+piece.index!.count
          for(let i=start;i<end;i+=3){
            const a=indices.getX(i)
            const target=tile && normal.getY(a)<.1?detail:fixed
            target.push(a,indices.getX(i+1),indices.getX(i+2))
          }
          start=end
        }
        geometry.setIndex(fixed.concat(detail))
        floorBatch=geometry
        farCount=fixed.length
        tiles.clear()
      }
      const mesh=new InstancedMesh(geometry,mat===stone?masonry:mat,at.length)
      at.forEach((x,i)=>{
        mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,0))
        if(mat===stone)mesh.setColorAt(i,new Color().setScalar(.955+.045*Math.sin(x*4.83)))
      })
      mesh.castShadow=mat!==lamp
      mesh.receiveShadow=true
      if(mat===signs)stairPlaques.push(mesh)
      group.add(mesh)
    }
    parts.clear()
  }
  // Both rows face the aisle. The ironwork stays in the existing joinery
  // batch, with space below each seat and a slight rake to the backrest.
  function bench(z:number,facing:number,finish:number){
    const frame=0x424344
    for(const side of sides){
      const x=.76*side
      box(x,floor+.505,z,.048,.055,.51,frame,plain)
      for(const leg of sides){
        put(new BoxGeometry(.041,.39,.046).rotateX(-leg*.19),
          x,floor+.31,z+leg*.18,frame,plain)
        box(x,floor+.116,z+leg*.218,.068,.034,.097,frame,plain)
      }
      put(new TorusGeometry(.167,.018,5,14).rotateY(Math.PI/2),
        x,floor+.663,z+.045*facing,frame,plain)
      put(new TorusGeometry(.102,.014,5,12).rotateY(Math.PI/2),
        x,floor+.397,z,frame,plain)
      put(new BoxGeometry(.045,.64,.043).rotateX(-facing*.17),
        x,floor+.81,z-.291*facing,frame,plain)
    }
    for(let j=0;j<4;j++){
      box(0,floor+.552,z+(.18-.12*j)*facing,1.87,.043,.104,finish,plain)
      put(new BoxGeometry(1.87,.105,.04).rotateX(-facing*.17),
        0,floor+.687+.124*j,z-(.23+.021*j)*facing,finish,plain)
    }
  }
  function lantern(y:number,z:number,standing=false) {
    if(standing)put(new CylinderGeometry(.025,.06,.155,6),0,y+.51,z,iron,plain)
    else box(0,y+.71,z,.035,.83,.035,iron,plain)
    put(new CylinderGeometry(.05,.33,.23,6),0,y+.34,z,iron,plain)
    put(new CylinderGeometry(.24,.16,.45,6),0,y,z,0xf3dabb,lamp)
    for(const a of sides)for(const b of sides)
      box(.15*a,y,z+.15*b,.033,.5,.033,iron,plain)
    put(new CylinderGeometry(.25,.045,.18,6),0,y-.31,z,iron,plain)
  }
  // Separate exterior stone from the occlusion under the covered walk.
  const stairs=stairPlan(centers,pitch,floor)
  arcadeBuilding(name,length,floor,stairs,box,(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,plain))
  // Only interior stations get party walls. The two end stations have
  // fenestrated side elevations and must stay open behind their shutters.
  const span=buildingDepth[name]-.65
  for(const x of columns.slice(1,-1))
    box(x,floor,frontage-.29-span/2,.19,2*floor,span,tint)
  {
    const {x,lane,front,back,end,steps,rise,going,middle}=stairs
    // A return passage separates the two flights. Recessed courses,
    // darker skirting and oak rails make the narrow hall readable.
    function plaque(row:number,cx:number,y:number,z:number,w:number,dir=1){
      box(cx,y,z,w+.055,w/4+.052,.072,iron,plain)
      const face=new PlaneGeometry(w,w/4).rotateY(dir===1?0:Math.PI)
      const uv=face.getAttribute('uv')
      for(let j=0;j<uv.count;j++)uv.setY(j,(3-row+uv.getY(j))/4)
      put(face,cx,y,z+dir*.04,0xffffff,signs)
    }
    const depth=frontage-back
    box(x,floor,end,pitch,2*floor,.22,tint)
    for(const sign of sides){
      const divider=x+sign*lane/2
      box(divider,floor,(frontage+back)/2,.16,2*floor,depth,plaster)
      box(divider,floor+.34,(frontage+back)/2,.21,.5,depth,0x978676)
      box(divider,floor+1.12,(frontage+back)/2,.23,.085,depth,wood,plain)
      box(divider,floor,back,.24,2*floor,.24,tint)
    }
    for(const upper of [false,true]){
      const base=upper?floor:0,sign=upper?1:-1
      const axis=x+sign*lane
      // A single closed profile eliminates intersecting cap boxes and
      // narrow, high-contrast stripes as the stair recedes from the eye.
      const profile=new Shape()
      profile.moveTo(0,0)
      for(let i=0;i<steps;i++){
        const run=i*going,h=(i+1)*rise
        profile.lineTo(run,h-.018)
        profile.lineTo(run+.018,h)
        profile.lineTo(run+going,h)
      }
      profile.lineTo(front-back,floor-.32)
      profile.lineTo(0,-.32)
      profile.closePath()
      const flight=new ExtrudeGeometry(profile,{depth:lane-.16,bevelEnabled:false})
      flight.translate(0,0,-(lane-.16)/2).rotateY(-sign*Math.PI/2)
      put(flight,axis,base+.08,upper?back:front,0xcbbda9)
      const incline=Math.atan2(floor,front-back)
      for(const side of sides){
        const rail=axis+side*(lane/2-.19)
        for(const dy of [.21,1.02]){
          put(new BoxGeometry(.081,.082,Math.hypot(front-back,floor)).rotateX(-sign*incline),
            rail,base+floor/2+dy+.08,middle,dy===.21?iron:wood,plain)
        }
        for(let i=0;i<steps;i+=3){
          const z=(upper?back:front)+sign*(i+.5)*going
          box(rail,base+(i+1)*rise+.55,z,.039,.99,.039,iron,plain)
        }
      }
      // A framed opening on each level. Keep the landing clear of shops.
      const door=upper?x:x-lane
      for(const side of sides){
        const w=pitch/2+side*(x-door)-lane/2
        if(w>.01)box(door+side*(lane+w)/2,base+floor/2,frontage-.18,w,floor,.36,tint)
        box(door+side*lane/2,base+2,frontage,.24,4,.58,plaster)
        box(door+side*lane/2,base+.42,frontage,.33,.84,.67,0x948578)
      }
      box(door,base+floor/2+2,frontage-.18,lane,floor-4,.36,tint)
      box(door,base+4,frontage,lane+.54,.26,.68,plaster)
      for(const side of sides){
        for(let k=0;k<6;k++)box(door+side*lane/2,base+1.094+.484*k,frontage+.306,
          .27,.474,.075,0xe2d8c7)
        // Closed shutters flank the stair, in the same palette as the shops.
        const panel=x+side*lane
        if(panel===door)continue
        box(panel,base+1.91,frontage+.025,lane*.72,2.36,.12,0x49392f,plain)
        for(let k=-4;k<=4;k++)box(panel+k*lane*.072,base+1.91,frontage+.106,
          lane*.069,2.24,.068,0x426661,plain)
        for(const dy of [.86,2.96])box(panel,base+dy,frontage+.16,lane*.72,.114,.085,0x385751,plain)
        box(panel,base+.67,frontage+.09,lane*.86,.15,.4,base?plaster:0xab9b85)
      }
      plaque(upper?3:0,door,base+3.5,frontage+.15,lane-.23)
    }
    // Face the visitor arriving at the return landing from either direction.
    for(const [i,label] of [3,1,2].entries()){
      const cx=x+(i-1)*lane
      box(cx,floor+3.32,back,lane,.68,.17,0x544236,plain)
      plaque(label,cx,floor+3.32,back-.13,lane-.25,-1)
    }
    for(const side of sides){
      const cx=x+side*lane
      plaque(1,cx,floor+2.21,end+.155,lane-.39)
      plaque(side===-1?2:3,cx,floor+1.6,end+.155,lane-.39)
      for(const dy of [1.6,2.21]){
        const dx=cx-side*lane*.48
        for(const a of sides)put(new BoxGeometry(.20,.045,.036).rotateZ(side*a*.71),
          dx,floor+dy+a*.06,end+.148,0x385751,plain)
      }
    }
    // Guard the roof opening on three sides and the outer gallery edge.
    const roof=floor*2
    for(const side of sides){
      const rail=x+lane+side*lane/2
      box(rail,roof+.55,middle,.18,.98,front-back,tint)
      box(rail,roof+1.08,middle,.26,.1,front-back+.16,plaster)
      box(side*length/2,roof+.45,-2.88,.25,.86,5.8,tint)
      box(side*length/2,roof+.93,-2.88,.32,.11,5.8,plaster)
    }
    box(x+lane,roof+.55,back,lane,.98,.18,tint)
    box(x+lane,roof+1.08,back,lane,.1,.26,plaster)
    // Lime joints segment the exposed roof deck.
    for(const axis of columns.slice(1,-1))box(axis,roof+.012,-2.88,.018,.006,5.72,0x988c80)
    for(const z of [-1.56,-2.96,-4.36])box(0,roof+.012,z,length,.006,.018,0x988c80)
    box(0,roof+.35,-.15,length,.67,.26,tint)
    box(0,roof+.735,-.15,length,.1,.33,plaster)
  }
  repeat([0],weathered(stone))

  // A continuous floor and a strip of curb along each run.
  // End the slabs at the building and curb. All three tops sit at
  // 0.08 m, so even a narrow overlap flashes at the stair entrance.
  const curbStart=.525
  for(const h of [0,floor]){
    box(0,h-.125,(frontage+curbStart)/2,length+.84,.41,curbStart-frontage)
    for(const [dy,d,w] of [[-.47,.39,.16],[-.22,.61,.27],[0,.83,.15]] as const)
      box(0,h+floor+dy,.45,length+.8,w,d,plaster)
    box(0,h+floor-.68,.61,length,.09,.19,0xbcb4a5)
    box(0,h+floor-.59,.66,length,.07,.28,plaster)
  }
  box(0,2*floor-.13,-2.65,length+.8,.28,6.55)
  box(0,.015,(curbStart+1.82)/2,length+.8,.13,1.82-curbStart)
  repeat([0])

  for(const y of [0,floor]) {
    const w=y?pier*.84:pier
    const round=municipal && y>0
    if(round){
      put(new CylinderGeometry(w*.432,w*.485,spring,16),0,y+spring/2,0,tint)
      for(const h of [.59,spring-.28,spring-.19])
        put(new CylinderGeometry(w*.54,w*.54,.081,16),0,y+h,0,plaster)
    }else{
      box(0,y+spring/2,0,w-.03,spring,1.05,0x968b7d)
      for(let j=0;j<7;j++)put(cutBlock(w,spring/7-.008,1.08,.009),0,y+(j+.5)*spring/7,0,tint)
    }
    for(const [offset,width,h] of [[.3,1.25,.45],[.57,1.13,.09],[spring-.31,1.1,.12],
      [spring-.15,1.21,.19],[spring,1.35,.12]] as const)
      box(0,y+offset,0,w*width,h,width*1.08,plaster)
    // Chamfered coping and a narrow recessed course above the splash zone.
    for(const [h,scale,depth,col] of [[.155,1.34,.15,0xbbafa0],[.51,1.27,.075,tint],
      [.652,1.09,.057,0xb6ac9b]] as const)
      put(cutBlock(w*scale,depth,scale*1.08,.015),0,y+h,0,col)
    if(!round)for(const sign of sides){
      box(sign*(w*.47),y+spring*.5,.54,.074,spring-.87,.13,plaster)
      box(sign*w*.44,y+spring-.26,.655,.19,.24,.17,plaster)
      put(new TorusGeometry(.083,.032,4,10),sign*w*.44,y+spring-.25,.755,tint)
    }
    if(!round)for(let i=-2;i<=2;i++)
      put(new SphereGeometry(.07,5,4).scale(1,1.85,1),i*w*.14,y+spring-.28,.637,plaster)
    if(!y){
      box(0,1.72,.56,w*.77,2.16,.06,plaster)
      box(0,1.72,.596,w*.63,2.01,.02,tint)
      if(!municipal)for(const s of sides)
        put(new TorusGeometry(.103,.045,5,12),s*w*.4,spring-.16,.65,plaster)
    }
    // Rib spanning the walkway, normal to the façade.
    const rib=new Shape()
    rib.absarc(0,0,2.72,Math.PI,0,true)
    rib.lineTo(2.72,3.31);rib.lineTo(-2.72,3.31);rib.closePath()
    put(new ExtrudeGeometry(rib,{depth:.35,bevelEnabled:false,curveSegments:18})
      .rotateY(Math.PI/2),-.175,y+3.24,-2.62,plaster)
  }
  for(let j=0;j<4;j++)box(0,floor-.88+.13*j,.47,.43+.11*j,.14,.27+.11*j,plaster)
  box(0,2*floor+.24,0,.57,.47,.57)
  box(0,2*floor+.46,0,.73,.12,.73,plaster)
  box(0,2*floor+.61,0,.46,.19,.46)
  if(!municipal)put(new CylinderGeometry(.08,.28,.62,4),0,2*floor+.98,0,plaster)
  if(municipal){
    box(0,2*floor+.76,.24,.38,.32,.43,plaster)
    box(0,2*floor+.94,.42,.55,.12,.61,plaster)
    put(new CylinderGeometry(.31,.14,.39,8),0,2*floor+1.19,.42,plaster)
    box(0,2*floor+1.44,.42,.67,.13,.67)
    put(new CylinderGeometry(.115,.21,.38,8),0,2*floor+1.69,.42,plaster)
  }
  // A single stepped corbel sits on the column axis (photos 10 and 30).
  if(!municipal){
    for(const [dy,width,depth] of [[1.08,.26,.2],[.92,.32,.31],[.75,.39,.45],[.58,.53,.56]] as const)
      box(0,floor-dy,.42+depth/2,width,.18,depth,plaster)
    if(!flores)for(const s of sides)
      put(new TorusGeometry(.1,.029,4,10).rotateY(Math.PI/2),s*.17,floor-.89,.69,tint)
  }
  if(flores) {
    // The lantern stands on the projecting arm. A diagonal returns to
    // the wall below it, with progressively smaller cast-iron scrolls.
    const arm=floor-.79
    box(0,arm-.29,.56,.16,.85,.16,iron,plain)
    box(0,arm,1.45,.069,.073,1.88,iron,plain)
    put(new BoxGeometry(.05,.05,Math.hypot(1.59,.64)).rotateX(-Math.atan2(.64,1.59)),
      0,arm-.32,1.405,iron,plain)
    for(const [z,size] of [[.89,.209],[1.29,.144],[1.58,.097],[1.79,.063]] as const)
      put(new TorusGeometry(size,.019,4,14).rotateY(Math.PI/2),0,arm-size-.027,z,iron,plain)
    box(0,arm+.044,2.22,.24,.06,.26,iron,plain)
    lantern(arm+.47,2.22,true)
  }
  repeat(columns)

  for(const y of [0,floor]){
    const {r,rise,width}=archProfile(radius,pier,spring,floor,y>0)
    const top=y+rise
    const front=new Shape()
    front.moveTo(-pitch/2,0);front.lineTo(-r,0)
    front.absarc(0,0,r,Math.PI,0,true)
    front.lineTo(pitch/2,0);front.lineTo(pitch/2,y+floor-top)
    front.lineTo(-pitch/2,y+floor-top);front.closePath()
    put(new ExtrudeGeometry(front,{depth:.94,bevelEnabled:false,curveSegments:18}),0,top,-.51,tint)
    for(let j=0;j<archStones;j++){
      const rim=new Shape(),a=Math.PI*j/archStones+.002,b=Math.PI*(j+1)/archStones-.002
      const key=j===(archStones-1)/2
      const outer=r+width+(key?.145:0)
      rim.absarc(0,0,r,a,b,false);rim.absarc(0,0,outer,b,a,true);rim.closePath()
      put(new ExtrudeGeometry(rim,{depth:key?.29:.18,bevelEnabled:false,curveSegments:2}),0,top,.43,plaster)
    }
    for(const [offset,tube] of [[.039,.044],[width,.051]] as const)
      put(new TorusGeometry(r+offset,tube,5,32,Math.PI),0,top,.606,plaster)
    if(!y && !municipal){
      // Project the crown past the moulding without narrowing the opening.
      box(0,top+r+.18,.73,.275,.37,.11,plaster)
      box(0,top+r+.365,.775,.36,.08,.17,plaster)
      put(new TorusGeometry(.087,.029,5,12),0,top+r+.144,.797,tint)
    }
    // Recessed inner band below the arch.
    put(new TorusGeometry(r+.061,.084,5,32,Math.PI),0,top,-.48,tint)
    if(municipal || y)for(const sign of sides){
      const x=sign*(pitch*.5-pier*.25)
      box(x,y+floor-.84,.61,.26,.49,.35)
      box(x,y+floor-.65,.72,.38,.12,.35,plaster)
    }
    const vault=new PlaneGeometry(pitch,5.44,22,14)
    const points=vault.getAttribute('position')
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),z=points.getY(i)
      const across=3.57+Math.sqrt(Math.max(0,2.72**2-z*z))
      const street=top-y+Math.sqrt(Math.max(0,r*r-x*x))
      points.setXYZ(i,x,Math.max(across,street),z)
    }
    vault.computeVertexNormals()
    put(vault,0,y,-2.62,plaster)
    lantern(y+5.25,-2.6)
    if(y) {
      bench(-.93,-1,0x825e4a)
      for(let j=-13;j<=13;j++)box(j*r/14,y+.67,0,.042,1.1,.042,iron,plain)
      for(const offset of [.26,1.19])box(0,y+offset,0,r*2,.083,.1,iron,plain)
    }
    for(let j=0;j<7;j++)for(let k=0;k<6;k++){
      const tile=arcadeTile(pitch/7-.009,.931)
      tiles.add(tile)
      put(tile,(j-3)*pitch/7,y+.089,-.15-k*.94,municipal?0xb8aea1:0xa89e94)
    }
  }
  for(let i=-3;i<=3;i++) box(i*pitch/7,.088,1.26,pitch/7-.009,.026,1.1)
  repeat(centers)

  for(let variant=0;variant<3;variant++) {
    const frame=[wood,0x825e4a,0x426661][variant]!
    for(const y of [0,floor]){
      const width=Math.min(variant===1?1.78:2.48,pitch*.39)
      const pane=Math.min(1.12,pitch*.17)
      // Build around three actual openings in each bay. The door sits
      // beyond the masonry line, with a covered threshold and deep jambs.
      const depth=[1.15,1.54,1.32][variant]!
      const face=frontage-depth
      const windowX=pitch*.327
      const inner=windowX-pane/2,outer=windowX+pane/2
      const head=3.78
      box(0,y+(head+floor)/2,frontage-.21,pitch,floor-head,.42,plaster)
      for(const sign of sides){
        for(const [left,right] of [[width/2,inner],[outer,pitch/2]] as const){
          box(sign*(left+right)/2,y+head/2,frontage-.21,right-left,head,.42,plaster)
        }
        box(sign*windowX,y+.455,frontage-.21,pane,.91,.42,plaster)
        box(sign*windowX,y+3.595,frontage-.21,pane,.37,.42,plaster)
        box(sign*(width/4+pitch/4+.025),y+.43,frontage+.044,(pitch-width)/2-.05,.86,.1,0x988c80)
        // The front 42 cm is already the opening in the masonry.
        // Start the shop lining at its back, including the lintel.
        box(sign*(width/2+.09),y+1.925,frontage-(depth+.42)/2,.18,3.68,depth-.42,plaster)
        box(sign*(width/2-.045),y+1.94,face+.13,.09,3.74,.16,frame,plain)
      }
      box(0,y+3.85,frontage-(depth+.42)/2,width,.17,depth-.42,plaster)
      box(0,y+.13,frontage-depth/2,width,.09,depth,0xbab0a4)
      // Reveal walls and a sill return to the shop face. Stay behind the bench line.
      for(const sign of sides){
        box(sign*(width/2+.13),y+2,-5.325,.26,3.88,.85,plaster)
        box(sign*(width/2+.27),y+2,-4.96,.11,3.83,.16,tint)
        for(const h of [.39,3.68])box(sign*(width/2+.14),y+h,-4.93,.41,.14,.26,plaster)
      }
      box(0,y+3.99,-5.27,width+.72,.22,.98,plaster)
      box(0,y+4.16,-5.19,width+.91,.12,1.14,tint)
      box(0,y+.13,-5.31,width+.14,.09,.88,0xbab0a4)
      if(variant===0){
        for(let i=-3;i<=3;i++)box(i*width/8,y+4.3,-4.95,.14,.22,.43,plaster)
      }else if(variant===1){
        for(const sign of sides)put(new BoxGeometry(width*.53,.12,.49).rotateZ(-sign*.32),
          sign*width*.25,y+4.39,-4.95,plaster)
      }
      box(0,y+1.93,face-.065,width,3.71,.19,dark,plain)
      for(const s of sides) {
        box(s*(width/2+.08),y+1.99,-4.92,.17,3.81,.16,frame,plain)
        if(!y && variant!==1) {
          for(let j=0;j<3;j++)box(s*width/4,.61+j,face+.04,width/2-.08,.91,.14,frame,plain)
          const brass=0xc69a55
          box(s*.14,1.44,face+.126,.095,.32,.027,brass,plain)
          put(new TorusGeometry(.067,.014,6,14),s*.14,1.427,face+.175,brass,plain)
          put(new SphereGeometry(.034,8,5),s*.14,1.498,face+.161,brass,plain)
          for(let j=0;j<3;j++){
            const cx=s*width/4,cy=.61+j
            for(const t of sides){
              box(cx+t*(width/4-.13),cy,face+.155,.044,.755,.042,frame,plain)
              box(cx,cy+t*.355,face+.155,width/2-.304,.045,.042,frame,plain)
            }
          }
        }
        const sx=s*pitch*.327
        box(sx,y+2.16,frontage-.52,pane+.03,2.56,.22,glass,plain)
        box(sx,y+.902,frontage-.08,pane,.092,.92,tint)
        box(sx,y+2.2,frontage-.37,.055,2.44,.09,frame,plain)
        box(sx,y+2.64,frontage-.345,pane,.066,.09,frame,plain)
        for(let k=-3;k<=3;k++)box(sx+k*pane*.13,y+2.16,-5.28,.031,2.5,.035,iron,plain)
        for(const h of [1.56,2.76])for(const t of [-1,0,1])
          put(new RingGeometry(pane*.127-.014,pane*.127+.014,14),sx+t*pane*.26,y+h,-5.266,iron,plain)
        for(const sign of sides)box(sx+sign*(pane/2+.036),y+2.16,-5.39,.11,2.48,.72,tint)
        for(const h of [1.33,2.99])box(sx,y+h,-5.28,pane,.052,.058,iron,plain)
        for(const h of [.94,3.39])box(sx,y+h,-5.35,pane+.17,.15,.87,plaster)
      }
      // Tenon the wood header into the stone instead of exposing
      // its end grain on the face of the return.
      box(0,y+3.89,-5,width+.36,.21,.36,frame,plain)
      if(y || variant===1) {
        box(0,y+1.98,face+.081,width-.07,3.55,.06,glass,plain)
        for(let k=-4;k<=4;k++)box(k*width/10,y+1.97,face+.14,.035,3.49,.045,iron,plain)
        for(const h of [.48,1.67,2.89]) box(0,y+h,face+.14,width,.05,.055,iron,plain)
      } else {
        for(const side of sides) for(let k=0;k<3;k++)
          box(side*width/4,.61+k,face+.124,width/2-.26,.72,.036,variant===2?0x385751:0x72422c,plain)
        box(0,3.45,face+.08,width,.54,.07,glass,plain)
        for(let k=-5;k<=5;k++)box(k*width/12,3.45,face+.14,.04,.57,.04,iron,plain)
      }
      if(!y && variant===2){
        put(new TorusGeometry(width*.49,.101,6,20,Math.PI).scale(1,.56,1),0,4.18,-4.97,plaster)
      }
    }
    bench(-4.04,1,variant===1?wood:0xc17a4f)
    if(municipal && variant!==1){
      put(new CylinderGeometry(.31,.21,.54,10),1.94,floor+.37,-4.5,0xaa6445,plain)
      put(new CylinderGeometry(.333,.33,.073,12),1.94,floor+.605,-4.5,0x925137,plain)
      for(let j=0;j<30;j++){
        const angle=j*2.4
        const spread=.12+.25*(j%7)/6
        const leaf=new SphereGeometry(1,5,4).scale(.075,.24+.09*Math.sin(angle),.024)
          .rotateZ(-spread*2.9).rotateY(-angle)
        put(leaf,1.94+spread*.8*Math.cos(angle),floor+.92-spread*.48,
          -4.5+spread*.8*Math.sin(angle),j%2?0x48612c:0x324e29,plain)
      }
    }
    repeat(centers.filter((_,i)=>i!==stairs.index && (i+Math.floor(i/4))%3===variant))
  }
  if(municipal) {
    box(0,17.36,.1,.083,7.65,.083,iron,plain)
    repeat([0])
  }
  const eye=new Vector3()
  function updateFloorDetail(camera:PerspectiveCamera){
    if(!floorBatch)return
    group.worldToLocal(eye.copy(camera.position))
    // Use the closest point of the whole run, including its recessed floor.
    // For a zoomed view retain detail farther away.
    const distance=Math.hypot(Math.max(0,Math.abs(eye.x)-length/2),Math.max(0,eye.z,-6-eye.z))
    // Elevated views can see slivers of the distant floors through the railings.
    const far=eye.y<floor/2 && distance*Math.tan(camera.getEffectiveFOV()*Math.PI/360)>24
    floorBatch.setDrawRange(0,far?farCount:Infinity)
  }
  return Object.assign(group,{updateFloorDetail,stairPlaques})
}
