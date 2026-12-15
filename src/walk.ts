import type { PerspectiveCamera } from 'three/webgpu'
import { createTraversal } from './traversal'
import { estimates } from './plaza'

export function setupWalk(camera:PerspectiveCamera,restore:()=>void,detail:()=>void,refresh:()=>void){
  const toggle=document.createElement('button')
  toggle.className='walk-toggle'
  toggle.textContent='Caminar'
  toggle.setAttribute('aria-pressed','false')
  const hud=document.createElement('div')
  hud.className='walk-hud'
  hud.innerHTML='<span>WASD · Arrastra para mirar · Mayús para correr · Espacio para saltar</span><button aria-label="Moverse">✥</button><button>Saltar</button>'
  document.body.append(toggle,hud)
  const stick=hud.querySelector('button')!
  const jumpButton=hud.querySelectorAll('button')[1]!
  const audit=new URLSearchParams(location.search).has('walkAudit')
  const near=camera.near
  const keys=new Set<string>()
  let player:ReturnType<typeof createTraversal>|undefined
  let jump=false,stickX=0,stickY=0,pointer:number|undefined
  function release(){
    pointer=undefined
    stickX=stickY=0
    stick.style.removeProperty('--x')
    stick.style.removeProperty('--y')
  }
  function clear(){keys.clear();jump=false;release()}
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  function toggleWalk(){
    clear()
    const starting=!player
    document.body.classList.toggle('walking',starting)
    toggle.textContent=starting?'Volver al recorrido':'Caminar'
    toggle.setAttribute('aria-pressed',String(starting))
    toggle.blur()
    if(player){
      player=undefined
      camera.near=near
      delete toggle.dataset.feet
      restore()
      return
    }
    player=createTraversal(estimates.bays,estimates.floor)
    camera.near=.09
    camera.fov=65
    camera.rotation.set(.04,0,0,'YXZ')
    camera.updateProjectionMatrix()
    advance(0)
    refresh()
  }
  toggle.onclick=toggleWalk
  window.addEventListener('keydown',e=>{
    if(!player || e.ctrlKey || e.altKey || e.metaKey)return
    if(e.code==='Escape'){toggleWalk();return}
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
    if(!player)return false
    const side=down('KeyD')-down('KeyA')+stickX
    const forward=down('KeyW')-down('KeyS')-stickY
    const c=Math.cos(camera.rotation.y),s=Math.sin(camera.rotation.y)
    player.step(dt,side*c-forward*s,-side*s-forward*c,keys.has('ShiftLeft')||keys.has('ShiftRight'),jump)
    jump=false
    const {x,y,z}=player.feet
    if(camera.position.x===x && camera.position.y===y+1.65 && camera.position.z===z)return false
    camera.position.set(x,y+1.65,z)
    if(audit)toggle.dataset.feet=JSON.stringify([x,y,z])
    detail()
    return true
  }
  return advance
}
