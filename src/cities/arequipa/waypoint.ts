import {DoubleSide,Mesh,MeshBasicMaterial,RingGeometry,Vector3,type PerspectiveCamera,type Scene} from 'three/webgpu'
import {PAVING} from '../../pigeons'
import {marks} from './minimap'

export const interactionRadius=2
/** How far down the screen the sign of a place may stand, in %. The prompts begin below it. */
const HIGH=13
type Point={x:number,z:number}
type Session={anchor:Point&{y?:number},label?:string,id:string,near():boolean,distance():number,active:boolean,/** SL_73. Only the words: there is nothing to stand on. */bare?:boolean}

// The camera can orbit independently of travel. Use its horizontal basis,
// including for behind-camera anchors where projection reverses left/right.
export function bearing(view:Point,dx:number,dz:number){
  const angle=Math.atan2(view.x*dz-view.z*dx,view.x*dx+view.z*dz)
  return '↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)+8)%8]!
}

export function waypoint(scene:Scene,camera:PerspectiveCamera,session:Session){
  const {id}=session
  const material=new MeshBasicMaterial({color:0xffbe47,side:DoubleSide,transparent:true,opacity:.88,depthWrite:false})
  const ring=new Mesh(new RingGeometry(interactionRadius-.065,interactionRadius,96),material)
  ring.name='Entry '+id
  ring.rotation.x=-Math.PI/2
  ring.visible=false
  scene.add(ring)
  const tag=document.createElement('div')
  tag.className='mission-pin'
  tag.hidden=true
  tag.setAttribute('aria-hidden','true')
  document.body.append(tag)
  const screen=new Vector3(),forward=new Vector3()
  function update(feet:Point|undefined,hide=false){
    ring.visible=!!feet&&!hide&&!session.active
    tag.hidden=!ring.visible
    if(!feet||!ring.visible){marks.delete(ring);return}
    marks.set(ring,session.anchor)
    material.visible=!session.bare
    const {anchor}=session,floor=anchor.y??PAVING
    ring.position.set(anchor.x,floor+.018,anchor.z)
    const arrived=session.near()
    material.color.setHex(arrived?0x75ffcf:0xffbe47)
    camera.getWorldDirection(forward)
    screen.set(anchor.x,floor+2.28,anchor.z).project(camera)
    const x=50+screen.x*50,y=50-screen.y*50
    const outside=screen.z>1||screen.z<0||Math.abs(screen.x)>.78||!!session.bare&&Math.abs(screen.y)>.55
    // SL_74. The sign stays high, clear of the middle, and follows its place from side to side between the card and the
    // map. Only what a fight must show exactly (`bare`) keeps its own height.
    const low=innerWidth>870?Math.min(62,Math.max(43,53000/innerWidth)):40,side=outside?50:Math.max(low,Math.min(76,x))
    const arrow=bearing(forward,anchor.x-feet.x,anchor.z-feet.z)
    const label=(arrived?'✓ ':arrow+' ')+(session.label??id)+(arrived?'':' · '+Math.ceil(session.distance())+' m')
    if(tag.textContent!==label)tag.textContent=label
    tag.classList.toggle('arrived',arrived)
    tag.classList.toggle('edge',outside||!session.bare&&Math.abs(side-x)>1)
    tag.style.left=(session.bare&&!outside?x:side)+'%'
    // On a phone it stays below the bar of the mission (opening.css).
    tag.style.top=`max(${session.bare&&!outside?y:HIGH}%,var(--pin-top,0px))`
  }
  return {update,dispose(){marks.delete(ring);tag.remove();ring.removeFromParent();ring.geometry.dispose();material.dispose()}}
}
