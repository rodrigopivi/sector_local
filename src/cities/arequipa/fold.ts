import {text as tr} from '../../language'

// SL_68. On a phone the offer of a mission shows who speaks and two choices. This button opens the rules and closes them again.
export function foldRules(hud:HTMLElement,signal:AbortSignal){
  const button=document.createElement('button')
  button.className='rules'
  function set(open:boolean){
    hud.classList.toggle('unfolded',open)
    button.setAttribute('aria-expanded',String(open))
    button.textContent=open?tr('Cerrar','Close'):tr('Cómo se juega','How to play')
  }
  button.onclick=()=>{button.blur();set(!hud.classList.contains('unfolded'))}
  hud.querySelector('.accept')!.after(button)
  hud.querySelector('.accept')!.addEventListener('click',()=>set(false),{signal})
  document.addEventListener('game-language',()=>set(hud.classList.contains('unfolded')),{signal})
  set(false)
}
