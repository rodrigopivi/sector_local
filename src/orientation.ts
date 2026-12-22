import {text} from './language'

let blocked=false
export const needsRotation=()=>blocked

// A modal keeps touch, keyboard focus and accessibility navigation out of
// the underlying game, even when a pause or conversation dialog is open.
export function requireLandscape(){
  const portrait=matchMedia('(orientation: portrait)')
  const coarse=matchMedia('(pointer: coarse)')
  const gate=document.createElement('dialog')
  gate.className='rotate-device'
  gate.setAttribute('aria-labelledby','rotate-heading')
  gate.setAttribute('aria-describedby','rotate-help')
  gate.innerHTML=`<svg width="90" height="80" viewBox="0 0 90 80" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="9" y="30" width="72" height="42" rx="8"/><path d="M71 46v10M22 22C30 5 54 2 68 18m-1-12 2 13-13 1"/>
  </svg><h2 id="rotate-heading"></h2><p id="rotate-help"></p>`
  gate.oncancel=e=>e.preventDefault()
  function update(){
    const mobile=coarse.matches || navigator.maxTouchPoints>0 && /Android|iPhone|iPad|Macintosh/i.test(navigator.userAgent)
    document.documentElement.toggleAttribute('data-mobile',mobile)
    const next=mobile&&portrait.matches
    if(next===blocked)return
    blocked=next
    if(blocked){
      gate.querySelector('h2')!.textContent=text('Gira tu dispositivo','Rotate your device')
      gate.querySelector('p')!.textContent=text('Colócalo en horizontal para jugar.','Turn it sideways to play.')
      document.body.append(gate)
      gate.showModal()
    }else{
      gate.close()
      gate.remove()
    }
    document.dispatchEvent(new Event('game-orientation'))
  }
  portrait.addEventListener('change',update)
  coarse.addEventListener('change',update)
  window.addEventListener('keydown',event=>{
    if(blocked){
      event.stopImmediatePropagation()
      if(event.key==='Escape')event.preventDefault()
    }
  },true)
  update()
  if(!blocked)return
  return new Promise<void>(resolve=>gate.addEventListener('close',()=>resolve(),{once:true}))
}
