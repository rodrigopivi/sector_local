import {SceneSession} from '../session'

// One persistent host. A document owns each world's global controls, animation
// loops and renderer. Only the activated document may receive player input.
export function installSwitcher(ids:readonly string[],initial:string,params:URLSearchParams){
  const session=new SceneSession<{id:string,frame:HTMLIFrameElement}>()
  const bar=document.createElement('header')
  bar.style.cssText='display:flex;align-items:center;gap:6px;height:44px;padding:0 8px;font:13px system-ui;background:#14232d'
  const status=document.createElement('span')
  status.setAttribute('role','status')
  const buttons=new Map<string,HTMLButtonElement>()
  function button(text:string,onClick:()=>void){
    const b=document.createElement('button')
    b.textContent=text
    b.style.cssText='font:inherit;font-weight:600;border:0;border-radius:8px;padding:8px 12px;cursor:pointer;background:#324553;color:#fff2da'
    b.onclick=onClick
    bar.append(b)
    return b
  }
  let revision=0
  for(const id of ids)buttons.set(id,button(id.charAt(0).toUpperCase()+id.slice(1),()=>void change(id)))
  const cancel=button('Cancelar',()=>{
    revision++
    void session.cancel()
    finish('Cancelado')
  })
  bar.append(status)
  document.body.replaceChildren(bar)

  function finish(message:string){
    cancel.hidden=true
    status.textContent=message
    for(const [id,b] of buttons){
      const active=id===session.current?.id
      b.setAttribute('aria-pressed',String(active))
      b.style.background=active?'#ffda9e':'#324553'
      b.style.color=active?'#182334':'#fff2da'
    }
    session.current?.frame.contentWindow?.focus()
  }
  async function change(id:string){
    const request=++revision
    if(!buttons.has(id)||session.current?.id===id){
      void session.cancel()
      finish(buttons.has(id)?'':'Ciudad desconocida')
      return
    }
    cancel.hidden=false
    status.textContent='Cargando…'
    const frame=document.createElement('iframe')
    frame.title=id
    frame.inert=true
    frame.style.cssText='position:fixed;inset:44px 0 0;width:100%;height:calc(100dvh - 44px);border:0;visibility:hidden'
    // Never forward switcher flags, pilot IDs or arbitrary URLs into a candidate.
    const query=new URLSearchParams({city:id,play:'',walkAudit:'',cityFrame:''})
    for(const key of ['quality','reflections']){
      const value=params.get(key)
      if(value)query.set(key,value)
    }
    frame.src='?'+query
    try{
      const ticket=await session.prepare({id,frame},[async(_,scope)=>{
        scope.defer(()=>{
          try{frame.dispatchEvent(new Event('city-retire'))}
          finally{frame.remove()}
        })
        await new Promise<void>((resolve,reject)=>{
          const controller=new AbortController()
          const options={signal:controller.signal}
          function done(error?:Error){
            controller.abort()
            clearTimeout(timer)
            if(error)reject(error)
            else resolve()
          }
          const timer=setTimeout(()=>done(Error('City startup timed out')),90000)
          scope.signal.addEventListener('abort',()=>done(Error('Cancelled')),options)
          frame.addEventListener('city-ready',()=>done(),options)
          frame.addEventListener('city-error',()=>done(Error('City startup failed')),options)
          document.body.append(frame)
        })
      }])
      if(request!==revision||!ticket.activate())return
      frame.inert=false
      frame.style.visibility='visible'
      document.body.dataset.city=id
      finish('')
    }catch(error){
      if(request!==revision)return
      console.warn(error)
      finish('No se pudo cargar')
    }
  }
  window.addEventListener('pagehide',event=>{
    if(!event.persisted){revision++;void session.dispose()}
  })
  void change(initial)
}
