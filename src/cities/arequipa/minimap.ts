import {Vector3,type PerspectiveCamera} from 'three/webgpu'
import {localize} from '../../language'
import place from './minimap.json'
import picture from './minimap.png'
import './minimap.css'

/** `patrol` is a police officer, who only shows inside the rim (SL_40). */
type Point={readonly x:number,readonly z:number,readonly patrol?:boolean}
/** Metres from the player to the rim. */
export const RANGE=62
/** Places that the map shows as dots, such as the mission (UI_04). Whoever sets one takes it away. */
export const marks=new Map<object,Point>()

/** Where a place falls on the map, from −1 to 1 on both axes. What is beyond the map sits on its rim, in its direction (SL_47). */
export function onMap(feet:Point,p:Point,rim=1){
  const x=(p.x-feet.x)/RANGE,y=(p.z-feet.z)/RANGE,far=Math.hypot(x,y),k=far>rim?rim/far:1
  return {x:x*k,y:y*k,off:far>rim}
}

/** UI_04. A small round map with north at the top. The page moves one picture, and draws nothing itself. */
export function minimap(camera:PerspectiveCamera){
  const root=document.createElement('div')
  root.className='minimap'
  root.setAttribute('role','img')
  root.hidden=true
  root.innerHTML='<div class="ground"><img alt="" decoding="async"></div><i class="you"></i><b>N</b>'
  localize(en=>root.setAttribute('aria-label',en?'Map':'Mapa'))
  const img=root.querySelector('img')!,you=root.querySelector<HTMLElement>('.you')!
  let ready=false
  img.onload=()=>{ready=true}
  img.onerror=()=>{console.warn('Mapa no disponible')}
  // In shares of the round map, so that its size is up to the style sheet.
  img.style.width=place.width/RANGE*50+'%'
  img.style.height=place.depth/RANGE*50+'%'
  document.body.append(root)
  const dots=new Map<object,HTMLElement>(),view=new Vector3()
  const set=(e:HTMLElement,value:string)=>{if(e.style.transform!==value)e.style.transform=value}
  function update(feet:Point|undefined){
    if(feet&&!img.src)img.src=picture
    const show=!!feet&&ready
    if(root.hidden===show)root.hidden=!show
    if(!feet||!show)return
    set(img,`translate(${((place.x-feet.x)/place.width*100).toFixed(3)}%,${((place.z-feet.z)/place.depth*100).toFixed(3)}%)`)
    camera.getWorldDirection(view)
    // Straight down has no direction. The arrow keeps the last.
    if(Math.hypot(view.x,view.z)>1e-3)set(you,`rotate(${(Math.atan2(view.x,-view.z)*180/Math.PI).toFixed(1)}deg)`)
    for(const [key,dot] of dots)if(!marks.has(key)){dot.remove();dots.delete(key)}
    for(const [key,p] of marks){
      let dot=dots.get(key)
      if(!dot){
        dot=document.createElement('i')
        dot.className=p.patrol?'patrol':'goal'
        dots.set(key,dot)
        root.append(dot)
      }
      // A patrol has no use on the rim, and goes away before it gets there.
      const at=onMap(feet,p,p.patrol?.9:1)
      dot.classList.toggle('off',at.off)
      if(at.off&&!p.patrol)dot.style.setProperty('--out',(Math.atan2(at.x,-at.y)*180/Math.PI).toFixed(0)+'deg')
      // The dot's own box covers the whole map, so a share of it is a share of the map.
      set(dot,`translate(${(at.x*50).toFixed(2)}%,${(at.y*50).toFixed(2)}%)`)
    }
  }
  return {update,dispose(){root.remove()}}
}
