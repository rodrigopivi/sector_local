import {text} from './language'

const stages=[
  ['Preparando la ciudad','Preparing the city'],
  ['Iniciando gráficos','Starting graphics'],
  ['Cargando piedra y paisaje','Loading stone and skyline'],
  ['Preparando los jardines','Preparing gardens'],
  ['Construyendo las calles','Building streets'],
  ['Preparando la pileta','Preparing the fountain'],
  ['Iluminando la plaza','Lighting the plaza'],
  ['Preparando el recorrido','Preparing your visit'],
] as const
let panel:HTMLElement|undefined

function create(){
  const card=document.createElement('section')
  card.className='city-load'
  card.innerHTML='<strong>SectorLocal: Arequipa</strong><span role="status"></span><progress max="8"></progress>'
  card.querySelector('progress')!.max=stages.length
  document.body.append(card)
  return card
}

// Count finished stages, never guess transfer percentages.
export function loading(step:number){
  const card=panel??=create()
  const [es,en]=stages[step]!
  const title=text(es,en)
  card.querySelector('span')!.textContent=title
  const bar=card.querySelector('progress')!
  bar.setAttribute('aria-label',title)
  bar.value=step
  performance.mark('city-stage-'+step)
}
export function loaded(){
  panel?.remove()
  panel=undefined
  performance.mark('city-ready')
}

function retry(parent:HTMLElement,action:()=>void){
  const button=document.createElement('button')
  button.textContent=text('Reintentar','Retry')
  button.onclick=()=>{button.disabled=true;action()}
  parent.append(button)
}

// A clean navigation discards partial scene listeners, workers and GPU state.
export function failed(){
  const card=panel??=create()
  card.querySelector('span')!.textContent=text('No se pudo preparar la escena.','The scene could not load.')
  card.querySelector('progress')!.remove()
  retry(card,()=>location.reload())
}

export function fallback(reason:string,action:()=>void=()=>location.reload()){
  const note=document.createElement('aside')
  note.className='quality-note'
  note.setAttribute('role','status')
  note.textContent=reason
  retry(note,()=>{note.remove();action()})
  const close=document.createElement('button')
  close.textContent='×'
  close.setAttribute('aria-label',text('Cerrar','Close'))
  close.onclick=()=>note.remove()
  note.append(close)
  let stack=document.querySelector('.quality-notes')
  if(!stack){
    stack=document.createElement('div')
    stack.className='quality-notes'
    document.body.append(stack)
  }
  stack.append(note)
}
