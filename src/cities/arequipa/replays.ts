import {text as tr} from '../../language'

// SL_74. The missions that are finished, to play them again. The page starts again with the chosen one, beside whoever gives it.
const titles=()=>({
  M01:tr('Operación Plaza Limpia','Operation Clean Plaza'),
  M02:tr('Atrapa al carterista','Tourist Takedown'),
  M03:tr('El cuadrilátero clandestino','The Underground Ring'),
  M04:tr('Express Verde','Green Express'),
  M05:tr('Territorio ajeno','Turf Violation'),
  M06:tr('Ojos sobre el sillar','Eyes on the Sillar'),
  M07:tr('Represalia en los techos','Rooftop Retaliation'),
} as Record<string,string>)

/** The address that starts a mission again. Everything else in it stays. */
export function replayAddress(href:string,id:string){
  const url=new URL(href)
  url.searchParams.set('replay',id)
  return url.href
}

/** The replay that was asked for is over. The page goes on with the mission that waits, also when it loads again. */
export function forget(){
  const url=new URL(location.href)
  if(!url.searchParams.has('replay'))return
  url.searchParams.delete('replay')
  history.replaceState(history.state,'',url)
}

/** One list beside the buttons of the weather, and the same in the pause menu, which a phone has too. */
export function replays(read:()=>readonly {readonly id:string}[],open:(address:string)=>void=address=>location.assign(address)){
  const side=document.createElement('section'),fold=document.createElement('details')
  side.className='replays side';fold.className='replays'
  side.innerHTML='<h3></h3><div></div>';fold.innerHTML='<summary></summary><div></div>'
  let shown=''
  function draw(){
    const done=read().map(m=>m.id).filter(id=>titles()[id]),next=done.join()+document.documentElement.lang
    if(next===shown)return
    shown=next
    side.querySelector('h3')!.textContent=fold.querySelector('summary')!.textContent=tr('Repetir misiones','Replay missions')
    for(const root of [side,fold]){
      const list=root.querySelector('div')!
      list.replaceChildren(...done.map(id=>{
        const b=document.createElement('button')
        b.type='button';b.dataset.mission=id
        b.textContent=Number(id.slice(1))+'. '+titles()[id]
        b.onclick=()=>open(replayAddress(location.href,id))
        return b
      }))
      const note=document.createElement('small')
      note.textContent=done.length?tr('Se repiten sin premios. Tu avance no se pierde.','Replays pay nothing. Your progress is kept.'):tr('Aquí aparecen las misiones que termines.','The missions that you finish appear here.')
      list.append(note)
    }
  }
  document.body.append(side)
  // Behind the buttons of the pause, which walk.ts finds by their order.
  document.querySelector('.walk-pause .leave')?.after(fold)
  draw()
  document.addEventListener('game-language',draw)
  return {draw,dispose(){document.removeEventListener('game-language',draw);side.remove();fold.remove()}}
}
