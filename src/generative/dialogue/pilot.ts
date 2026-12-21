import type {Line, Pack} from '../contracts'
import type {PilotEvent} from '../mission/pilot'

type Locale='es'|'en'
type Outcome=Extract<PilotEvent,{attempt:symbol}>
type Request=Pick<Outcome,'dialogue'|'attempt'>
type Stop=()=>void
type Playback={play:()=>Promise<void>,stop:Stop}
export interface Subtitle {
  id:string
  speaker:string
  label:string
  text:string
  language:Locale
  index:number
  total:number
}
export interface DialogueHost {
  language?:Locale
  muted?:boolean
  label:(speaker:string,language:Locale)=>string
  gesture?:(speaker:string,cue:NonNullable<Line['gesture']>)=>Stop
  /** One owned playback handle from an already prepared local clip. */
  clip?:(id:string,language:Locale)=>Playback|undefined
  dispatch:(event:Outcome)=>void
}

/** Pack validation requires both translations. Fall back to Spanish if a
 * localized string is blank. Do not play a clip for a different language. */
function subtitle(line:Line,index:number,total:number,host:DialogueHost):Subtitle {
  const language=host.language==='en'&&line.text.en?.trim()?'en':'es'
  const text=line.text[language]?.trim()
  if(!text)throw Error('Missing subtitle '+line.id)
  return {id:line.id,speaker:line.speaker,label:host.label(line.speaker,language)||line.speaker,
    text,language,index,total}
}

/** GEN_11 owns the attempt. dispose is silent when the host leaves the zone. */
export function exchange(pack:Pack,request:Request,host:DialogueHost,show:(line:Subtitle)=>void,hide:Stop){
  const record=pack.records.find(r=>r.id===request.dialogue)
  if(record?.kind!=='dialogue'||!record.lines.length)throw Error('Missing dialogue '+request.dialogue)
  const lines=record.lines
  const captions=lines.map((line,i)=>subtitle(line,i,lines.length,host))
  let index=0,closed=false,muted=!!host.muted
  let stopGesture:Stop|undefined,audio:Playback|undefined
  function silence(){
    const previous=audio
    audio=undefined
    previous?.stop()
  }
  function clear(){
    const previous=stopGesture
    stopGesture=undefined
    try{silence()}finally{previous?.()}
  }
  function dispose(){
    if(closed)return
    closed=true
    try{clear()}finally{hide()}
  }
  function finish(type:Outcome['type']){
    if(closed)return false
    dispose()
    host.dispatch({type,dialogue:request.dialogue,attempt:request.attempt})
    return true
  }
  function present(){
    const line=lines[index]!,caption=captions[index]!
    show(caption)
    if(line.gesture)stopGesture=host.gesture?.(line.speaker,line.gesture)
    if(!line.clip||muted)return
    try{
      const handle=host.clip?.(line.clip,caption.language)
      if(!handle)return
      audio=handle
      void handle.play().catch(()=>{if(audio===handle)silence()})
    }catch{silence()}
  }
  function advance(id:string){
    if(closed||id!==lines[index]!.id)return false
    if(index===lines.length-1)return finish('dialogueComplete')
    try{
      clear()
      index++
      present()
    }catch(e){finish('cancel');throw e}
    return true
  }
  try{present()}catch(e){dispose();throw e}
  return {advance,skip:()=>finish('skip'),cancel:()=>finish('cancel'),dispose,
    mute(value:boolean){muted=value;if(value)silence()}}
}

const styles=`
dialog{position:fixed;box-sizing:border-box;inset:auto 0 max(20px,env(safe-area-inset-bottom)) 0;
  margin:0 auto;padding:0;width:min(650px,calc(100% - 24px));max-width:none;max-height:calc(100dvh - 40px);
  text-align:left;overflow:auto;border:1px solid #ffffff38;border-radius:14px;color:#fffaf1;background:#151719f5;
  box-shadow:0 8px 36px #0006;font:16px/1.4 system-ui,sans-serif;color-scheme:dark}
dialog::backdrop{background:linear-gradient(transparent 45%,#08060255)}
article{padding:18px 22px 14px;overflow-wrap:anywhere}
header,footer{display:flex;align-items:center;gap:10px;justify-content:space-between}
strong{color:#f3c786;font-size:15px}
small{white-space:nowrap;color:#cec8bf;font-variant-numeric:tabular-nums}
p{margin:6px 0 16px;font-size:clamp(17px,2vw,21px)}
footer{border-top:1px solid #ffffff26;padding-top:10px;flex-wrap:wrap}
button{min-width:44px;min-height:44px;padding:0 16px;border:0;border-radius:8px;background:#efc58a;color:#241c13;
  cursor:pointer;font:600 15px system-ui,sans-serif;touch-action:manipulation}
button:not(:last-child){background:transparent;color:#dfd9cf;padding:0 6px}
button:focus-visible{outline:2px solid white;outline-offset:3px}
button:first-child{margin-right:auto}
button:hover{filter:brightness(1.12)}
@media(max-width:440px),(max-height:420px){article{padding:12px 14px}footer{gap:4px}button{padding:0 10px}p{margin-bottom:10px}}
@media(max-height:420px) and (min-width:480px){
  dialog{bottom:max(6px,env(safe-area-inset-bottom))}
  article{padding:7px 14px}p{margin:2px 0 5px}footer{padding-top:4px}
}
`

/** Modal subtitle surface, mounted only during the pilot. Native modal focus
 * and Escape handling complement the camera host's suspension of game input. */
export function showDialogue(container:HTMLElement,pack:Pack,request:Request,host:DialogueHost){
  const doc=container.ownerDocument
  const root=doc.createElement('div')
  const shadow=root.attachShadow({mode:'open'})
  const english=host.language==='en'
  const ui=english?['Conversation','Skip','Next','Finish']:['Conversación','Omitir','Siguiente','Terminar']
  shadow.innerHTML=`<style>${styles}</style><dialog><article>
    <section aria-live="polite" aria-atomic="true"><header><strong></strong><small></small></header><p></p></section>
    <footer><button type="button"></button><button type="button"></button><button type="button" autofocus></button></footer>
    </article></dialog>`
  const modal=shadow.querySelector('dialog')!
  const buttons=shadow.querySelectorAll('button')
  const cancel=buttons[0]!,skip=buttons[1]!,next=buttons[2]!
  modal.lang=english?'en':'es'
  modal.setAttribute('aria-label',ui[0]!)
  cancel.textContent=english?'Leave':'Salir'
  cancel.setAttribute('aria-label',english?'Leave conversation':'Salir de la conversación')
  skip.textContent=ui[1]!
  let current='',last=-Infinity
  function show(line:Subtitle){
    current=line.id
    shadow.querySelector('section')!.lang=line.language
    shadow.querySelector('strong')!.textContent=line.label
    shadow.querySelector('small')!.textContent=(line.index+1)+' / '+line.total
    shadow.querySelector('p')!.textContent=line.text
    next.textContent=ui[line.index===line.total-1?3:2]!
  }
  function hide(){modal.close();root.remove()}
  const session=exchange(pack,request,host,show,hide)
  next.onclick=e=>{
    // The same touch or key repeat must not also finish the new line.
    if(e.timeStamp-last<300)return
    last=e.timeStamp
    session.advance(current)
  }
  cancel.onclick=()=>session.cancel()
  skip.onclick=()=>session.skip()
  modal.oncancel=e=>{e.preventDefault();session.cancel()}
  modal.onkeydown=e=>{
    e.stopPropagation()
    if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()
  }
  try{
    container.append(root)
    modal.showModal()
  }catch(e){session.dispose();throw e}
  return session
}
