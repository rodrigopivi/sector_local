import {text as tr} from '../../language'
import './lost.css'

/** SL_54. The whole screen says that the mission is lost, and why, until the player chooses to begin again. */
export function lostScreen(onAgain:()=>void){
  const el=document.createElement('section')
  el.className='mission-lost'
  el.hidden=true
  el.setAttribute('role','alertdialog')
  el.innerHTML='<div><strong></strong><p></p><small></small><button></button></div>'
  const [title,why,next,button]=['strong','p','small','button'].map(s=>el.querySelector<HTMLElement>(s)!) as [HTMLElement,HTMLElement,HTMLElement,HTMLElement]
  document.body.append(el)
  button.onclick=()=>{button.blur();onAgain()}
  return {
    get shown(){return !el.hidden},
    show(reason:string,after:string,key:string){
      title.textContent=tr('PERDISTE','YOU LOST')
      why.textContent=reason;next.textContent=after
      button.textContent=key+tr('Empezar de cero','Start over')
      el.setAttribute('aria-label',title.textContent+'. '+reason)
      el.hidden=false
    },
    hide(){el.hidden=true},
    dispose(){el.remove()},
  }
}
