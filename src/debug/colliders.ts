import { BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, type Object3D } from 'three/webgpu'
import type { Block } from '../traversal'

/** Height drawn for walls with an unbounded top, in metres. */
export const WALL_HEIGHT=4
// Box corner order: bottom ring then top ring. Each pair is one of the 12 edges.
const EDGES=[0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7]

/**
 * World-space corners of one traversal block. Traversal tests a point with
 * u = c·dx − s·dz and v = s·dx + c·dz, so a local corner (u, v) lies at
 * dx = c·u + s·v, dz = c·v − s·u.
 */
export function colliderCorners(b:Block):[number,number,number][]{
  const height=Number.isFinite(b.top)?b.top:WALL_HEIGHT
  const ring=[[-b.w,-b.d],[b.w,-b.d],[b.w,b.d],[-b.w,b.d]] as const
  const flat=ring.map(([u,v])=>[b.x+b.c*u+b.s*v,b.z+b.c*v-b.s*u] as const)
  return [0,height].flatMap(y=>flat.map(([x,z])=>[x,y,z] as [number,number,number]))
}

/** Line-segment positions for the edges of every block. 24 vertices per block. */
export function colliderEdges(blocks:readonly Block[]){
  const positions=new Float32Array(blocks.length*EDGES.length*3)
  let i=0
  for(const b of blocks){
    const corners=colliderCorners(b)
    for(const index of EDGES){
      const [x,y,z]=corners[index]!
      positions[i++]=x;positions[i++]=y;positions[i++]=z
    }
  }
  return positions
}

/**
 * Edge overlay of the given traversal blocks. Walls with an unbounded top are
 * red, props that can be jumped onto are amber. The overlay only reads the
 * blocks and adds nothing to the scene until shown.
 */
export function colliderOverlay(parent:Object3D,source:()=>readonly Block[] & {readonly debugFloor?:number}){
  let group:Group|undefined
  let shown:readonly Block[]|undefined
  function build(blocks:readonly Block[]){
    const root=new Group()
    root.name='debug-colliders'
    root.userData.debug=true
    const walls=blocks.filter(b=>!Number.isFinite(b.top)),props=blocks.filter(b=>Number.isFinite(b.top))
    for(const [list,color] of [[walls,0xff3355],[props,0xffb020]] as const){
      if(!list.length)continue
      const geometry=new BufferGeometry()
      geometry.setAttribute('position',new BufferAttribute(colliderEdges(list),3))
      geometry.computeBoundingSphere()
      const material=new LineBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false,fog:false})
      const lines=new LineSegments(geometry,material)
      lines.frustumCulled=false
      lines.renderOrder=10
      root.add(lines)
    }
    return root
  }
  function show(){
    const blocks=source()
    // Traversal replaces the contents of the same array at each floor change.
    const floor=blocks.debugFloor??0
    if(group && blocks===shown && group.position.y===floor)return group
    hide()
    shown=blocks
    group=build(blocks)
    group.position.y=floor
    parent.add(group)
    return group
  }
  /** Remove and dispose everything the overlay created. */
  function hide(){
    if(!group)return
    group.removeFromParent()
    for(const child of group.children as LineSegments[]){
      child.geometry.dispose()
      ;(child.material as LineBasicMaterial).dispose()
    }
    group.clear()
    group=undefined
    shown=undefined
  }
  return {
    show,hide,
    toggle(on=!group){if(on)show();else hide();return !!group},
    get visible(){return !!group},
    get count(){return shown?.length??0},
  }
}
