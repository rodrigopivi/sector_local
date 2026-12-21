/**
 * GEN_34 — recover from an unavailable encounter at the launch boundary.
 *
 * A failed pilot pack or a failed mount must leave ordinary walking play:
 * the same spawn, input and camera as `?play`, with a readable, politely
 * announced note. Authors keep the field path. Players never see raw
 * exception text, which stays in the console.
 */

export type Stage='load'|'mount'
export type Kind='unknown'|'missing'|'download'|'damaged'|'incompatible'|'prepare'

export interface Failure {
  readonly stage:Stage
  readonly kind:Kind
  /** HTTP status of a rejected pack response. */
  readonly status?:number
  /** JSON pointer of the rejected field, for authors. */
  readonly path?:string
  /** Validation rule identifier, for authors. */
  readonly code?:string
  readonly es:string
  readonly en:string
}

const copy:Record<Kind,{es:string,en:string}>={
  unknown:{es:'Este encuentro no existe.',en:'This encounter does not exist.'},
  missing:{es:'No se encontró el paquete del encuentro.',en:'The encounter pack was not found.'},
  download:{es:'No se pudo descargar el paquete del encuentro.',en:'The encounter pack could not be downloaded.'},
  damaged:{es:'El paquete del encuentro está dañado o incompleto.',en:'The encounter pack is damaged or incomplete.'},
  incompatible:{es:'El paquete del encuentro no coincide con esta versión de la ciudad.',
    en:'The encounter pack does not match this version of the city.'},
  prepare:{es:'No se pudo preparar el encuentro.',en:'The encounter could not be prepared.'},
}
export const heading={es:'Encuentro no disponible. Sigues explorando la plaza.',
  en:'Encounter unavailable. You can keep exploring the plaza.'}

const pointer=/^(?:\/(?:[^~/]|~[01]){1,64}){1,8}$/
const rule=/^[a-z][a-z0-9-]{0,31}$/

/** Classify without echoing the exception message. */
export function describeFailure(error:unknown,stage:Stage):Failure {
  const e=(typeof error==='object'&&error!==null?error:{}) as {name?:unknown,message?:unknown,at?:unknown,code?:unknown}
  const at=typeof e.at==='string'&&pointer.test(e.at)?e.at:undefined
  const code=typeof e.code==='string'&&rule.test(e.code)?e.code:undefined
  const message=typeof e.message==='string'?e.message:''
  let kind:Kind,status:number|undefined
  if(stage==='mount')kind='prepare'
  else if(at==='/variants')kind='unknown'
  else if(code==='json'||code==='limit')kind='damaged'
  else if(code!==undefined&&typeof e.at==='string')kind='incompatible'
  else if(/\bHTTP (\d{3})$/.test(message)){
    status=Number(/\bHTTP (\d{3})$/.exec(message)![1])
    kind=status===404||status===410?'missing':'download'
  }
  else if(e.name==='TypeError'||e.name==='AbortError'||e.name==='TimeoutError'||e.name==='NetworkError')kind='download'
  else kind=stage==='load'?'damaged':'prepare'
  return {stage,kind,...(status!==undefined?{status}:{}),...(at&&kind!=='unknown'?{path:at}:{}),
    ...(code&&kind==='incompatible'?{code}:{}),...copy[kind]}
}

/** Visible time: at least 20 s, or three words a second plus five seconds. */
export function readingTime(text:string):number {
  const words=text.split(/\s+/).filter(Boolean).length
  return Math.max(20000,Math.ceil(words/3)*1000+5000)
}

/** Ordinary walking whenever the link asked for play or for an encounter. */
export function startsWalking(params:URLSearchParams,mounted:boolean):boolean {
  return mounted||params.has('play')||params.has('pilot')
}

export interface Note {
  readonly element:HTMLElement
  readonly closed:Promise<void>
  dismiss():void
}

/**
 * A polite live region with Spanish and English copy. It never takes focus,
 * so movement keys keep working. Hovering or focusing it pauses the timer.
 */
export function showFailure(doc:Document,failure:Failure,{duration}:{duration?:number}={}):Note {
  doc.querySelector('.encounter-failure')?.remove()
  const note=doc.createElement('section')
  note.className='encounter-failure'
  note.dataset.kind=failure.kind
  note.dataset.stage=failure.stage
  note.setAttribute('role','status')
  note.setAttribute('aria-live','polite')
  note.setAttribute('aria-atomic','true')
  note.setAttribute('aria-label','Encuentro no disponible')
  note.style.cssText='position:fixed;top:clamp(72px,calc(25vh - 100px),120px);left:50%;transform:translateX(-50%);width:min(34rem,calc(100% - 24px));'+
    'box-sizing:border-box;background:#161719f2;color:#fff;padding:12px 14px;border-radius:6px;z-index:20;'+
    'font:15px/1.4 system-ui,sans-serif;box-shadow:0 2px 12px #0008'
  const body=doc.createElement('div')
  const plain='font:15px/1.4 system-ui,sans-serif;letter-spacing:normal;text-transform:none;'
  const line=(lang:string,text:string,strong=false)=>{
    const p=doc.createElement('p')
    p.lang=lang
    // Override the page's small uppercase paragraph style for readable sentences.
    p.style.cssText=plain+'margin:0 0 4px;font-weight:'+(strong?600:400)
    p.textContent=text
    return p
  }
  const author=failure.path??(failure.status!==undefined?'HTTP '+failure.status:undefined)
  const close=doc.createElement('button')
  close.type='button'
  close.textContent='Cerrar · Close'
  close.style.cssText='margin-top:6px;font:inherit;padding:4px 10px'
  note.append(body)
  // Insert the empty region first, then fill it, so screen readers announce it.
  doc.body.append(note)
  const fill=()=>{
    body.append(line('es',heading.es,true),line('es',failure.es),line('en',heading.en,true),line('en',failure.en))
    if(author){
      const detail=doc.createElement('p')
      detail.style.cssText=plain+'margin:0;opacity:.85;font-size:13px'
      detail.textContent='Autores · Authors: '
      const path=doc.createElement('code')
      path.textContent=author+(failure.code?' ('+failure.code+')':'')
      detail.append(path)
      body.append(detail)
    }
    body.append(close)
  }
  const view=doc.defaultView
  const fillTimer=view?view.setTimeout(fill,60):(fill(),0)
  let done!:()=>void
  const closed=new Promise<void>(resolve=>{done=resolve})
  let remaining=duration??readingTime(heading.es+' '+failure.es+' '+heading.en+' '+failure.en)
  let started=Date.now(),timer:number|undefined,held=0
  const schedule=()=>{if(view&&held===0){started=Date.now();timer=view.setTimeout(dismiss,remaining)}}
  const hold=()=>{
    if(held++===0&&timer!==undefined){view?.clearTimeout(timer);timer=undefined;remaining=Math.max(0,remaining-(Date.now()-started))}
  }
  const release=()=>{if(held>0&&--held===0)schedule()}
  function dismiss(){
    if(!note.isConnected)return
    view?.clearTimeout(fillTimer)
    if(timer!==undefined)view?.clearTimeout(timer)
    // Return focus to the page if the reader had focused the note.
    if(note.contains(doc.activeElement))(doc.activeElement as HTMLElement).blur()
    note.remove()
    done()
  }
  close.addEventListener('click',dismiss)
  note.addEventListener('pointerenter',hold)
  note.addEventListener('pointerleave',release)
  note.addEventListener('focusin',hold)
  note.addEventListener('focusout',release)
  schedule()
  return {element:note,closed,dismiss}
}

/** Show the player note. The caller logs the original error for authors. */
export function reportFailure(doc:Document,error:unknown,stage:Stage):Note {
  return showFailure(doc,describeFailure(error,stage))
}
