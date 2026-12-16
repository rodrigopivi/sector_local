import { type Scene, type PerspectiveCamera } from 'three/webgpu'
import { createTraversal } from './traversal'
import { protagonist } from './protagonist'
import { followCamera } from './follow'
import { estimates } from './plaza'

export function setupWalk(scene:Scene,camera:PerspectiveCamera,restore:()=>void,detail:()=>void,refresh:()=>void){
  const toggle=document.createElement('button')
  toggle.className='walk-toggle'
  toggle.textContent='Caminar'
  toggle.setAttribute('aria-pressed','false')
  const hud=document.createElement('div')
  hud.className='walk-hud'
  hud.innerHTML='<span>WASD · Mayús correr · Espacio saltar · Arrastra o haz clic para mirar · Rueda zoom · C centrar</span><button aria-label="Moverse">✥</button><button>Saltar</button>'
  document.body.append(toggle,hud)
  const stick=hud.querySelector('button')!
  const jumpButton=hud.querySelectorAll('button')[1]!
  const audit=new URLSearchParams(location.search).has('walkAudit')
  const near=camera.near
  const keys=new Set<string>()
  let player:ReturnType<typeof createTraversal>|undefined
  let actor:ReturnType<typeof protagonist>|undefined
  let rig:ReturnType<typeof followCamera>|undefined
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let changed=false
  function orbit(dx:number,dy:number){
    if(!rig)return false
    rig.orbit(dx,dy)
    changed=true
    return true
  }
  let jump=false,stickX=0,stickY=0,pointer:number|undefined
  function release(){
    pointer=undefined
    stickX=stickY=0
    stick.style.removeProperty('--x')
    stick.style.removeProperty('--y')
  }
  function clear(){keys.clear();jump=false;click=undefined;release()}
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  const canvas=document.querySelector('canvas')!
  const hint=hud.querySelector('span')!
  const unlocked=hint.textContent
  const locked=()=>document.pointerLockElement===canvas
  let click:{id:number,x:number,y:number}|undefined
  canvas.addEventListener('pointerdown',e=>{
    if(player && !locked() && e.pointerType==='mouse' && e.button===0){
      click={id:e.pointerId,x:e.clientX,y:e.clientY}
    }
  })
  canvas.addEventListener('pointermove',e=>{
    if(click?.id===e.pointerId && Math.hypot(e.clientX-click.x,e.clientY-click.y)>4)click=undefined
  })
  canvas.addEventListener('pointercancel',()=>{click=undefined})
  canvas.addEventListener('pointerup',e=>{
    if(click?.id!==e.pointerId)return
    click=undefined
    // Capture is optional. A denied request leaves drag orbit enabled.
    if(player && canvas.requestPointerLock)canvas.requestPointerLock()?.catch(()=>{})
  })
  document.addEventListener('pointerlockchange',()=>{
    if(locked() && !player){document.exitPointerLock();return}
    if(!locked())clear()
    hint.textContent=locked()?'WASD · Mayús correr · Espacio saltar · Rueda zoom · C centrar · Esc liberar ratón':unlocked
  })
  document.addEventListener('mousemove',e=>{
    if(locked())orbit(e.movementX,e.movementY)
  })
  canvas.addEventListener('wheel',e=>{
    if(!rig || e.ctrlKey)return
    e.preventDefault()
    rig.zoom(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1))
    changed=true
  },{passive:false})
  function toggleWalk(){
    clear()
    const starting=!player
    document.body.classList.toggle('walking',starting)
    toggle.textContent=starting?'Volver al recorrido':'Caminar'
    toggle.setAttribute('aria-pressed',String(starting))
    toggle.blur()
    if(player){
      if(locked())document.exitPointerLock()
      player=undefined
      rig=undefined
      actor!.root.removeFromParent()
      actor!.reset()
      camera.near=near
      delete toggle.dataset.feet
      restore()
      return
    }
    player=createTraversal(estimates.bays,estimates.floor)
    actor??=protagonist()
    scene.add(actor.root)
    rig=followCamera(camera,player.blocks)
    changed=true
    camera.near=.07
    camera.fov=65
    camera.updateProjectionMatrix()
    advance(0)
    refresh()
  }
  toggle.onclick=toggleWalk
  window.addEventListener('keydown',e=>{
    if(!player || e.ctrlKey || e.altKey || e.metaKey)return
    if(e.code==='Escape'){
      if(locked())document.exitPointerLock()
      else toggleWalk()
      return
    }
    if(e.code==='KeyC' && !e.repeat){
      rig!.center(actor!.root.rotation.y)
      changed=true
      return
    }
    if(e.code==='Space' && e.target instanceof HTMLButtonElement)return
    if(!['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'].includes(e.code))return
    e.preventDefault()
    if(e.code==='Space' && !e.repeat)jump=true
    keys.add(e.code)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  function steer(e:PointerEvent){
    if(e.pointerId!==pointer)return
    const r=stick.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    const scale=Math.max(32,Math.hypot(x,y))
    stickX=x/scale;stickY=y/scale
    stick.style.setProperty('--x',stickX*30+'px')
    stick.style.setProperty('--y',stickY*30+'px')
  }
  stick.onpointerdown=e=>{
    if(pointer!==undefined)return
    pointer=e.pointerId
    stick.setPointerCapture(pointer)
    steer(e)
  }
  stick.onpointermove=steer
  stick.onlostpointercapture=e=>{if(pointer===e.pointerId)release()}
  jumpButton.onclick=()=>{jump=true;jumpButton.blur()}
  const down=(key:string)=>Number(keys.has(key))
  function advance(dt:number){
    if(!player || !actor || !rig)return false
    const side=down('KeyD')-down('KeyA')+stickX
    const forward=down('KeyW')-down('KeyS')-stickY
    const c=Math.cos(rig.yaw),s=Math.sin(rig.yaw)
    const oldX=player.feet.x,oldZ=player.feet.z
    player.step(dt,side*c-forward*s,-side*s-forward*c,keys.has('ShiftLeft')||keys.has('ShiftRight'),jump)
    jump=false
    const {x,y,z}=player.feet
    const dx=x-oldX,dz=z-oldZ,distance=Math.hypot(dx,dz)
    const root=actor.root
    if(distance>1e-6){
      const turn=Math.atan2(-dx,-dz)-root.rotation.y
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*19))
    }
    root.position.set(x,y,z)
    const animating=actor.pose(dt,dt?distance/Math.min(dt,.15):0,player.airborne,reduced.matches)
    const eye=camera.position,ox=eye.x,oy=eye.y,oz=eye.z
    rig.follow(player.feet,dt,reduced.matches)
    if(!changed && ox===eye.x && oy===eye.y && oz===eye.z)return animating
    changed=false
    if(audit)toggle.dataset.feet=JSON.stringify([x,y,z])
    detail()
    return true
  }
  return {advance,orbit,toggleWalk}
}
