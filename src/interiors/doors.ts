// ENV_60. The first door that opens: the pilot cafe on Pasaje de la Catedral.
// Loaded only behind ?interiors. The plan is ENV_59's, left bare. Its room,
// heights, lamps, finishes and leaves are invented, not surveyed.
import {
  BoxGeometry,BufferGeometry,Color,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,MeshStandardNodeMaterial,
  SphereGeometry,type Material,type MeshStandardMaterial,type Object3D,
} from 'three/webgpu'
import {diffuseColor,normalWorld,positionWorld,vec3} from 'three/tsl'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cafe,cafeSite,carve,interior,outline,type Interior,type Plan} from './layout'
import {fixtures} from '../fixtureLight'
import {streetBatch} from '../streetFacade'
import type {Block,Threshold} from '../traversal'

type XZ={x:number,z:number}
type Maps=Pick<MeshStandardMaterial,'map'|'normalMap'|'roughnessMap'>
export type Person=XZ&{radius:number}

/** Seconds from shut to open, and air kept between a moving leaf and a person. */
export const swing=1.2,margin=.08
const ID='cafe-door'

// The fanlight of the drawn facade stays fixed, so the way through ends under
// its crossbar instead of at the top of the stone opening.
const crossbar=4.29,stoneHead=4.82
export const barePlan:Plan={...cafe,fixtures:[],spots:[],
  openings:cafe.openings.map(o=>({...o,head:crossbar-.055-cafeSite.y}))}

const gap=(b:Block,p:XZ)=>{
  const x=p.x-b.x,z=p.z-b.z
  return Math.hypot(Math.max(0,Math.abs(b.c*x-b.s*z)-b.w),Math.max(0,Math.abs(b.s*x+b.c*z)-b.d))
}

/**
 * The moving leaves. A closing door gives way: while anyone is inside the
 * sweep it opens again, and closes once they have left. An opening leaf only
 * moves where it touches nobody. So no position of the door can hold a person.
 */
export function createDoor(place:Interior,id=ID){
  const blocks=place.leaves(id,0)
  let amount=0,open=false,held=false
  const near=(people:readonly Person[])=>people.some(p=>place.sweep(id,p)<p.radius+margin)
  function free(next:readonly Block[],people:readonly Person[]){
    return people.every(p=>next.every((b,i)=>{
      const d=gap(b,p)
      return d>=p.radius+margin || d>=gap(blocks[i]!,p)
    }))
  }
  return {
    /** Collision of the leaves. The same two objects move in place. */
    blocks,
    get amount(){return amount},
    /** What was last asked for. The leaves may still be on their way. */
    get open(){return open},
    get held(){return held},
    get moving(){return held || amount!==(open?1:0)},
    toggle(){open=!open;held=false},
    /** Returns whether the leaves moved. */
    step(dt:number,people:readonly Person[]){
      const before=amount
      held=false
      const time=Math.min(.15,Math.max(0,dt)),steps=Math.ceil(time*120)
      for(let i=0;i<steps;i++){
        if(amount===(open?1:0))break
        const yielding=!open && near(people)
        const goal=open||yielding?1:0
        held=yielding
        const next=Math.min(1,Math.max(0,amount+Math.sign(goal-amount)*time/steps/swing))
        if(next===amount)break
        const leaves=place.leaves(id,next)
        if(!free(leaves,people)){held=true;break}
        amount=next
        leaves.forEach((b,k)=>Object.assign(blocks[k]!,b))
      }
      return amount!==before
    },
  }
}

/** Everything the player code needs of the cafe. Nothing here draws. */
export function openCafe(){
  const place=interior(barePlan,cafeSite),door=createDoor(place),landing=place.landing(ID)
  // Set once there is a scene: who else is about, and how to redraw the leaves.
  const live={crowd:():Person[]=>[],draw(){}}
  const threshold:Threshold={
    cut:wall=>{
      const {left,right,far,near}=outline(barePlan),{x,z}=cafeSite
      return carve(wall,[{left:left+x,right:right+x,far:far+z,near:near+z}])
    },
    blocks:[...place.walls,...door.blocks],
    ground:place.ground,overhead:place.overhead,landing,
    offer(feet){
      const {u,v}=place.local(feet)
      if(Math.abs(u)>1.3 || v>2 || v< -3.4)return
      const label=door.open?'Cerrar puerta':'Abrir puerta'
      if(!door.held)return {label}
      return {label,hint:door.open?'Da un paso atrás para que se abra la puerta.':'La puerta se cerrará cuando te apartes.'}
    },
    toggle:door.toggle,
    step(dt,people){
      const moved=door.step(dt,[...people,...live.crowd()])
      if(moved)live.draw()
      return moved
    },
    get moving(){return door.moving},
  }
  return {place,door,threshold,live}
}

// Two globes under the ceiling. Their light is computed on the room's own
// surfaces, like the street lamps: a real light would touch every material.
const lamps=[-128.4,-132.3].map(z=>({x:10.25,y:4.78,z}))
function lamplight(){
  const warm=vec3(1,.68,.4)
  const pool=lamps.map(l=>{
    const to=vec3(l.x,l.y,l.z).sub(positionWorld),d2=to.dot(to)
    return normalWorld.dot(to.normalize()).max(0).mul(.8).add(.2).mul(d2.add(2.2).reciprocal())
  }).reduce((a,b)=>a.add(b))
  // By day the lamps only help. At night they are the light of the room.
  return diffuseColor.rgb.mul(warm).mul(pool).mul(fixtures.mul(4.2).add(1.6))
}
function finish(source:Maps){
  const m=new MeshStandardNodeMaterial({map:source.map,normalMap:source.normalMap,roughnessMap:source.roughnessMap,vertexColors:true,metalness:0})
  m.emissiveNode=lamplight()
  return m
}

function box(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,tint:number,span:number){
  const g=new BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),c=new Color(tint),rgb:number[]=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(Math.abs(n.getY(i))>.5)uv.setXY(i,x/span,z/span)
    else uv.setXY(i,(Math.abs(n.getX(i))>.5?z:x)/span,y/span)
    rgb.push(c.r,c.g,c.b)
  }
  return g.setAttribute('color',new Float32BufferAttribute(rgb,3))
}

/** The bare room, its lamps and the two leaves. */
export function buildCafe({place,door,live}:ReturnType<typeof openCafe>,scene:Object3D,stone:Maps,paving:Maps,facade:Material){
  const group=new Group()
  group.name='Café del pasaje'
  const room=place.plan.rooms[0]!,opening=place.plan.openings[0]!,{x,y,z}=cafeSite
  const x0=x+room.left,x1=x+room.right,z0=z+room.far,z1=z+room.near
  const a=x+opening.left,b=x+opening.right,ceiling=y+room.ceiling!,roof=ceiling+.35
  const plaster=0xe8dcc6,face=z1+.04
  const shell:BufferGeometry[]=[]
  // Side and back walls, straight from the plan. The two pieces beside the
  // door are the facade's own masonry.
  for(const w of place.walls)if(w.z+w.d<z1+.01)
    shell.push(box(w.x-w.w,w.x+w.w,y-.1,roof,w.z-w.d,w.z+w.d,plaster,3))
  // Back of the street wall around the opening, and the ceiling.
  shell.push(box(x0,a,y-.1,ceiling,z1,face,plaster,3),box(b,x1,y-.1,ceiling,z1,face,plaster,3),
    box(a,b,stoneHead,ceiling,z1,face,plaster,3),
    box(x0-place.plan.wall,x1+place.plan.wall,ceiling,roof,z0-place.plan.wall,face,0xd9cbb2,3))
  const walls=new Mesh(mergeGeometries(shell),finish(stone))
  walls.name='Café · muros'
  walls.castShadow=walls.receiveShadow=true
  const floor=new Mesh(mergeGeometries([box(x0,x1,y-.1,y,z0,z1,0xc9b9a4,5.6),box(a,b,y-.1,y,z1,z,0xe5dccd,5.6)]),finish(paving))
  floor.name='Café · piso'
  floor.receiveShadow=true
  const bulbs=new Mesh(mergeGeometries(lamps.map(l=>new SphereGeometry(.13,16,10).translate(l.x,l.y,l.z))),new MeshBasicMaterial({color:0xffe2b0}))
  bulbs.name='Café · lámparas'
  group.add(walls,floor,bulbs)

  // Each leaf is drawn around its own hinge, closed, in the facade's joinery.
  const wood=0x40494c,iron=0x292929,half=(opening.right-opening.left-opening.leaves!.thick)/2
  const top=crossbar-.05,bottom=y+.012
  const pivots=[-1,1].map(side=>{
    const batch=streetBatch(true),mid=-side*half/2
    const put=(u:number,v:number,d:number,w:number,h:number,t:number,tint:number)=>batch.box(u,v,d,0,1,w,h,t,tint,undefined,0,crossbar)
    put(mid,(top+bottom)/2,0,half-.004,top-bottom,.03,wood)
    batch.raised(mid,(top+bottom)/2+.02,.049,0,1,half-.12,top-bottom-.22,wood,crossbar)
    batch.raised(mid,1.03,.056,0,1,half-.02,.115,iron,crossbar)
    // Battens and a pull on the room side stay within the leaf's thickness,
    // because this face lies against the wall when the door is open.
    for(const h of [.3,1.5,2.75,top-.2])put(mid,h,-.02,half-.06,.13,.01,0x563e30)
    put(-side*(half-.09),1.12,.075,.045,.24,.05,iron)
    put(-side*(half-.09),1.12,-.02,.045,.24,.01,iron)
    const leaf=batch.mesh(facade)
    leaf.name='Café · hoja'
    leaf.castShadow=leaf.receiveShadow=true
    leaf.position.set(x+side*half,0,z+opening.leaves!.at)
    group.add(leaf)
    return {leaf,side}
  })
  // The crossbar has depth now that the door below it opens.
  const bar=streetBatch(true)
  bar.box(x,crossbar,z+opening.leaves!.at,0,1,b-a,.11,.09,wood)
  bar.box(x,(crossbar+stoneHead)/2,z+opening.leaves!.at-.02,0,1,.093,stoneHead-crossbar,.05,wood)
  const frame=bar.mesh(facade)
  frame.name='Café · travesaño'
  group.add(frame)
  function draw(){
    for(const {leaf,side} of pivots)leaf.rotation.y=-side*door.amount*Math.PI/2
  }
  draw()
  live.draw=draw
  live.crowd=()=>residentsIn(scene)
  return group
}

/**
 * Residents in the scene, with a little more room than their bodies need.
 * They have no way in before ART_27, but one could be led to the door.
 */
export function residentsIn(scene:Object3D):Person[]{
  const out:Person[]=[]
  for(const crowd of scene.children)for(const mesh of crowd.children){
    if(mesh.name!=='resident')continue
    const root=mesh.children[0]
    if(root)out.push({x:root.position.x,z:root.position.z,radius:.3})
  }
  return out
}
