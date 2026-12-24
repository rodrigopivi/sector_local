// Development-only toolkit (QA_04). main.ts imports this module behind
// import.meta.env.DEV, so production builds contain none of it. See README.md.
import type { Scene, WebGPURenderer } from 'three/webgpu'
import { WebGPUCoordinateSystem } from 'three/webgpu'
import { createProgression, PARTS, SEALS, type Part } from '../progression'
import { collisionLayout, createTraversal } from '../traversal'
import { estimates } from '../plaza'
import type { setupWalk } from '../walk'
import { walkHook, type BikeState } from './hooks'
import { colliderOverlay } from './colliders'
import { godMode, type DamageGate } from './god'
import { checkPlacement, type Placement } from './placement'
import { frameStats } from './stats'
import { memoryStorage } from './storage'
export { memoryStorage }
import { ITEM_LABELS, LIGHTS, OBJECTIVES, PLACEMENT_REASONS, SEAL_LABELS, SEAL_STATES } from './labels'

export const API_VERSION=1
/** Progression key for the isolated debug session. Held in memory only, never in Web Storage. */
export const DEBUG_STORAGE_KEY='sector-zone-arequipa/progression/debug'

type Walk=ReturnType<typeof setupWalk>
export interface DebugContext{
  readonly renderer:WebGPURenderer
  readonly scene:Scene
  readonly walk:Walk
}

const STYLE=`
.aqp-debug{position:fixed;z-index:50;top:12px;left:12px;width:min(320px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;text-align:left;
  box-sizing:border-box;padding:10px 12px;border-radius:8px;background:rgba(14,16,20,.92);color:#eef0f2;
  font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;box-shadow:0 4px 18px rgba(0,0,0,.45)}
.aqp-debug[hidden],.aqp-debug-hud[hidden]{display:none}
.aqp-debug h2{margin:0 0 6px;font-size:13px;font-weight:600}
.aqp-debug h2 kbd{float:right;font-weight:400;opacity:.7}
.aqp-debug fieldset{margin:6px 0;padding:6px 8px;border:1px solid #3a3f48;border-radius:6px}
.aqp-debug legend{padding:0 4px;opacity:.75}
.aqp-debug button{font:inherit;color:inherit;background:#2b3038;border:1px solid #4a515c;border-radius:4px;padding:3px 8px;margin:2px 2px 2px 0;cursor:pointer}
.aqp-debug button[aria-pressed=true]{background:#2f6fd0;border-color:#5b93ea}
.aqp-debug button:focus-visible,.aqp-debug input:focus-visible{outline:2px solid #ffd166;outline-offset:1px}
.aqp-debug dl{display:grid;grid-template-columns:auto 1fr;gap:1px 8px;margin:4px 0}
.aqp-debug dt{opacity:.7}.aqp-debug dd{margin:0}
.aqp-debug *{text-align:left}
.aqp-debug label{display:flex;align-items:center;gap:6px;margin:3px 0;white-space:nowrap}
.aqp-debug input{width:auto;margin:0}
.aqp-debug small{display:block;opacity:.7}
.aqp-debug .warn{color:#ffb020}
.aqp-debug output{display:block;min-height:1.4em;margin-top:4px;color:#ffd166}
.aqp-debug-hud{position:fixed;z-index:49;top:72px;right:12px;text-align:left;padding:6px 8px;border-radius:6px;background:rgba(14,16,20,.82);
  color:#d8f5d0;font:11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre;pointer-events:none}
`

const round=(v:number)=>Math.round(v*1e4)/1e4

/** Fixed jump targets outside the story spawns (ENV_46), plaza metres. */
export const PLACES=Object.freeze({
  pasaje:Object.freeze({label:'Pasaje de la Catedral',x:0,z:-120.75,yaw:-Math.PI/2,
    note:'Centre of the lane behind the Cathedral, facing Calle San Francisco.'}),
  calle:Object.freeze({label:'Calle San Francisco',x:67.7,z:-200,yaw:0,
    note:'Pedestrian cobbles between Moral and Ugarte, facing the church.'}),
  catalina:Object.freeze({label:'Calle Santa Catalina',x:-56,z:-131,yaw:0,
    note:'Just beyond the west passage, facing Moral.'}),
  monasterio:Object.freeze({label:'Monasterio de Santa Catalina',x:-54,z:-299,yaw:1.02,
    note:'Facing the visitor entrance from the Ugarte junction.'}),
  plaza:Object.freeze({label:'Plaza San Francisco',x:44,z:-440,yaw:-1.07,
    note:'Garden aisle by the Zela entry, facing the church portal.'}),
  compania:Object.freeze({label:'La Compañía',x:63,z:44,yaw:-2.3,
    note:'Plaza corner of General Morán, facing the church.'}),
  jerusalen:Object.freeze({label:'Calle Jerusalén',x:187,z:-184.6,yaw:0,
    note:'Crossing with Moral, facing Ugarte.'}),
  grau:Object.freeze({label:'Calle Puente Grau',x:6.5,z:-554.5,yaw:Math.PI/2,
    note:'End of San Francisco, facing Santa Catalina.'}),
  ayacucho:Object.freeze({label:'Jerusalén y Puente Grau',x:195.5,z:-557,yaw:Math.PI/2,
    note:'Corner with Ayacucho, facing San Francisco.'}),
  puente:Object.freeze({label:'Puente Grau',x:-372,z:-555.5,yaw:Math.PI/2,
    note:'East end of the bridge over the Chili, facing the oval.'}),
  marina:Object.freeze({label:'Avenida La Marina',x:-389.5,z:-512,yaw:0,
    note:'Beside the river, below the bridge and facing it.'}),
  villalba:Object.freeze({label:'Calle Villalba',x:-245,z:-547,yaw:Math.PI,
    note:'Corner with Puente Grau, facing the arches.'}),
  bolivar:Object.freeze({label:'Zela y Simón Bolívar',x:-173.5,z:-487,yaw:Math.PI/2,
    note:'Corner of Zela and Simón Bolívar, facing Bolívar. The wall of the convent is behind.'}),
  ugarteoeste:Object.freeze({label:'Ugarte y Simón Bolívar',x:-173.5,z:-289,yaw:Math.PI/2,
    note:'Corner of Ugarte and Simón Bolívar, facing Bolívar.'}),
  casamoral:Object.freeze({label:'Casa del Moral',x:-156,z:-191.5,yaw:Math.PI,
    note:'Calle Moral near Simón Bolívar, facing the carved door.'}),
  agustin:Object.freeze({label:'San Agustín',x:-162,z:-68.5,yaw:Math.PI,
    note:'Calle San Agustín, before the gate of the church.'}),
  cruzverde:Object.freeze({label:'Cruz Verde',x:-252,z:-49.5,yaw:2.834,
    note:'Calle Cruz Verde just south of San Agustín, looking down the street.'}),
  bolognesi:Object.freeze({label:'Calle Puente Bolognesi',x:-72,z:54.5,yaw:Math.PI/2,
    note:'Calle Puente Bolognesi at the corner of the plaza, looking down the street.'}),
  marinasur:Object.freeze({label:'La Marina sur',x:-489,z:20,yaw:Math.PI,
    note:'Avenida La Marina before the arch of Puente Bolognesi.'}),
  bajada:Object.freeze({label:'Bajada Ugarte',x:-252,z:-311,yaw:Math.PI/2,
    note:'Top of the steep part of Calle Ugarte, looking down to the river.'}),
  bajadamoral:Object.freeze({label:'Bajada Moral',x:-252,z:-190.6,yaw:Math.PI/2,
    note:'Top of the steep part of Calle Moral, looking down to the river.'}),
  bajadaagustin:Object.freeze({label:'Bajada San Agustín',x:-262,z:-68.8,yaw:Math.PI/2,
    note:'Calle San Agustín past Cruz Verde, looking down to the river.'}),
  estacion:Object.freeze({label:'Estación de servicio',x:-416.5,z:-72.5,yaw:2.4,
    note:'Calle San Agustín at the forecourt of the service station.'}),
  puentebolognesi:Object.freeze({label:'Puente Bolognesi',x:-480,z:54.6,yaw:Math.PI/2,
    note:'East end of the bridge, looking across the river.'}),
  bici:Object.freeze({label:'Bici',x:-26.45,z:-37.9,yaw:0,
    note:'Plaza de Armas, north walk: between two parked bicycles, both within reach (E to ride).'}),
} as const)
export type Place=keyof typeof PLACES
export interface PlaceResult{readonly place:Place,readonly placed:boolean,readonly placement:Placement}

export interface JumpResult{readonly part:Part,readonly placed:boolean,readonly placement:Placement}
export interface DebugApi{
  readonly version:number
  /** JSON-serialisable snapshot without timing, for repeatable comparisons. */
  state():DebugState
  /** Frame timing and renderer counters. Varies between runs. */
  perf():Record<string,number|string|boolean>
  open():boolean
  close():boolean
  toggle():boolean
  jump(part:Part):JumpResult
  retry():JumpResult
  reset():JumpResult
  /** Move the player to a fixed place without changing progression. */
  go(place:Place):PlaceResult
  /** Get on the parked bicycle within reach (CORE_13). */
  mount():boolean
  /** Ask to get off: 'ok', 'moving' or 'none'. */
  dismount():'ok'|'moving'|'none'
  /** The ridden bicycle, or null on foot. */
  bikeState():BikeState|null
  defaults():DebugState
  dispatch(event:unknown):{status:string,reason?:string|null,part?:Part,input?:unknown}
  setGod(on:boolean):ReturnType<ReturnType<typeof godMode>['status']>
  setPerf(on:boolean):boolean
  setColliders(on:boolean):boolean
  attachDamageGate(gate:DamageGate):()=>void
  counts():Record<string,number>
  beforeRender():void
  frame(now:number,cost:number):void
  dispose():void
}
/** Shape returned by state(). */
export interface DebugState{
  version:number,menu:{open:boolean},
  progression:{part:Part,objective:string,inventory:string[],seals:Record<string,string>,mood:{light:string,tremor:number,ash:number},triggers:string[],complete:boolean,storage:'memory'},
  location:{spawn:{x:number,y:number,z:number,yaw:number},verified:boolean,note:string,placeable:boolean,reason:string|null},
  player:{x:number,y:number,z:number,yaw:number,airborne:boolean}|null,
  walking:boolean,paused:boolean,
  god:{enabled:boolean,protecting:boolean,gates:string[]},
  colliders:{visible:boolean,count:number},
  perf:{visible:boolean},
  renderer:{backend:string,paving:string|null,reflections:string|null},
}

export function installDebug(context:DebugContext):DebugApi{
  const {renderer,scene,walk}=context
  const hook=walkHook()
  if(!hook)throw new Error('The walk development hook is missing')
  const dev=hook
  // A second install, for example after hot reload, replaces the first.
  window.__aqpDebug?.dispose()

  const controller=new AbortController()
  const signal=controller.signal
  const storage=memoryStorage()
  const progression=createProgression({storage,config:{storageKey:DEBUG_STORAGE_KEY}})
  const god=godMode()
  const stats=frameStats()
  const layoutBlocks=collisionLayout(estimates.bays,estimates.floor).blocks
  const colliders=colliderOverlay(scene,()=>dev.player?.blocks??layoutBlocks)
  const backend=renderer.coordinateSystem===WebGPUCoordinateSystem?'WebGPU':'WebGL 2'
  const counts={opened:0,closed:0,jumps:0,teleports:0,keysBlocked:0,pointersBlocked:0}
  let lastPlacement:Placement|undefined
  let perfVisible=false,lastFrame:number|undefined,lastHud=0

  const style=document.createElement('style')
  style.dataset.aqpDebug=''
  style.textContent=STYLE
  const panel=document.createElement('aside')
  panel.className='aqp-debug'
  panel.hidden=true
  panel.setAttribute('role','dialog')
  panel.setAttribute('aria-label','Herramientas de depuración')
  panel.innerHTML=`<h2>Depuración <kbd>\` cerrar</kbd></h2>
    <fieldset><legend>Parte</legend>
      ${PARTS.map(p=>`<button data-part="${p}" aria-pressed="false">${p}</button>`).join('')}
      <button data-act="retry">Reintentar</button><button data-act="reset">Nueva partida</button>
      <small>Sesión aislada en memoria. No toca la partida guardada.</small>
    </fieldset>
    <fieldset><legend>Lugares</legend>
      ${Object.entries(PLACES).map(([k,p])=>`<button data-place="${k}">${p.label}</button>`).join('')}
    </fieldset>
    <fieldset><legend>Estado</legend><dl class="state"></dl></fieldset>
    <fieldset><legend>Herramientas</legend>
      <label><input type="checkbox" data-tool="god"> Modo dios</label><small class="god"></small>
      <label><input type="checkbox" data-tool="perf"> Rendimiento (FPS)</label>
      <label><input type="checkbox" data-tool="colliders"> Colisionadores</label><small class="colliders"></small>
    </fieldset>
    <output aria-live="polite"></output>`
  const hud=document.createElement('div')
  hud.className='aqp-debug-hud'
  hud.hidden=true
  hud.setAttribute('aria-hidden','true')
  document.head.append(style)
  document.body.append(panel,hud)
  const stateList=panel.querySelector<HTMLDListElement>('.state')!
  const output=panel.querySelector('output')!
  const godNote=panel.querySelector<HTMLElement>('.god')!
  const colliderNote=panel.querySelector<HTMLElement>('.colliders')!
  const tool=(name:string)=>panel.querySelector<HTMLInputElement>(`[data-tool="${name}"]`)!
  let previousFocus:Element|null=null

  function say(text:string){output.textContent=text}
  function bikeText(){
    const b=dev.ride.state
    if(!b)return dev.ride.near?'a mano: '+dev.ride.near+' (E subir)':'a pie'
    return `${b.bike} · ${(b.speed*3.6).toFixed(1)} km/h · ${Math.round(b.cadence)} rpm · ${b.surface}`+(b.phase==='riding'?'':' · '+b.phase)
  }
  function location(){
    const spawn=progression.spawn
    const placement=checkPlacement(spawn,estimates)
    const meta=progression.config.spawns[progression.part]
    return {spawn,placement,verified:meta.verified,note:meta.note}
  }
  function render(){
    const s=progression.state
    for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-part]'))
      b.setAttribute('aria-pressed',String(Number(b.dataset.part)===s.part))
    const {placement,verified}=location()
    const mood=progression.mood
    const where=placement.ok?(verified?'verificada':'provisional'):'no disponible'
    const rows:[string,string][]=[
      ['Parte',String(s.part)+(s.complete?' · completada':'')],
      ['Objetivo',OBJECTIVES[progression.objective]],
      ['Inventario',s.inventory.map(i=>ITEM_LABELS[i]).join(', ')||'vacío'],
      ['Sellos',SEALS.map(k=>SEAL_LABELS[k]+' '+SEAL_STATES[s.seals[k]]).join(' · ')],
      ['Ambiente',LIGHTS[mood.light]+` · temblor ${mood.tremor} · ceniza ${mood.ash}`],
      ['Ubicación',where+(placement.ok?'':' · '+PLACEMENT_REASONS[placement.reason])],
      ['Bicicleta',bikeText()],
    ]
    stateList.replaceChildren(...rows.flatMap(([k,v])=>{
      const dt=document.createElement('dt'),dd=document.createElement('dd')
      dt.textContent=k;dd.textContent=v
      if(k==='Ubicación' && !placement.ok)dd.className='warn'
      return [dt,dd]
    }))
    const g=god.status()
    tool('god').checked=g.enabled
    godNote.textContent=!g.enabled?'Desactivado.':g.protecting?'Protege: '+g.gates.join(', ')+'.':
      'Activado sin efecto: aún no hay sistema de salud ni daño.'
    godNote.classList.toggle('warn',g.enabled && !g.protecting)
    tool('perf').checked=perfVisible
    tool('colliders').checked=colliders.visible
    colliderNote.textContent=colliders.visible?colliders.count+' bloques de traversal.ts (solo visual).':''
  }

  // Teleport only when the live traversal accepts the spawn.
  function place(){
    const {spawn,placement}=location()
    lastPlacement=placement
    if(!placement.ok){say(`Parte ${progression.part}: `+PLACEMENT_REASONS[placement.reason]);return false}
    dev.place(spawn.x,spawn.z,spawn.yaw)
    counts.teleports++
    say(`Parte ${progression.part}: trasladado a (${spawn.x}, ${spawn.z}) · ubicación provisional.`)
    return true
  }
  // A place uses the same live check as a Part spawn, at the floor traversal computes.
  function go(place:Place){
    const target=PLACES[place]
    if(!target)throw new RangeError('Unknown place '+String(place))
    const y=createTraversal(estimates.bays,estimates.floor,{x:target.x,z:target.z}).feet.y
    const placement=checkPlacement({x:target.x,y,z:target.z},estimates)
    lastPlacement=placement
    let placed=false
    if(!placement.ok)say(`${target.label}: `+PLACEMENT_REASONS[placement.reason])
    else{
      dev.place(target.x,target.z,target.yaw)
      counts.teleports++
      placed=true
      say(`${target.label}: trasladado a (${target.x}, ${target.z}).`)
    }
    render()
    return {place,placed,placement}
  }
  function jump(part:Part){
    if(!PARTS.includes(part))throw new RangeError('Unknown Part '+String(part))
    progression.jumpTo(part)
    counts.jumps++
    const placed=place()
    render()
    return {part,placed,placement:lastPlacement!}
  }
  function retry(){
    progression.retry()
    const placed=place()
    render()
    return {part:progression.part,placed,placement:lastPlacement!}
  }
  function reset(){
    progression.newGame()
    const placed=place()
    render()
    return {part:progression.part,placed,placement:lastPlacement!}
  }
  function setGod(on:boolean){god.set(!!on);render();return god.status()}
  function setPerf(on:boolean){
    perfVisible=!!on
    hud.hidden=!perfVisible
    if(perfVisible){stats.reset();lastFrame=undefined;hud.textContent='Midiendo…'}
    render()
    return perfVisible
  }
  function setColliders(on:boolean){
    colliders.toggle(!!on)
    render()
    return colliders.visible
  }

  const isOpen=()=>!panel.hidden
  function open(){
    if(isOpen())return true
    if(walk.paused){counts.keysBlocked++;return false}
    dev.release()
    if(document.pointerLockElement)document.exitPointerLock()
    previousFocus=document.activeElement
    panel.hidden=false
    counts.opened++
    render()
    panel.querySelector<HTMLButtonElement>(`[data-part="${progression.part}"]`)!.focus()
    return true
  }
  function close(){
    if(!isOpen())return false
    panel.hidden=true
    counts.closed++
    dev.release()
    if(panel.contains(document.activeElement))(document.activeElement as HTMLElement).blur()
    if(previousFocus instanceof HTMLElement && previousFocus.isConnected && previousFocus!==document.body)previousFocus.focus({preventScroll:true})
    previousFocus=null
    return false
  }
  const toggle=()=>isOpen()?close():open()

  panel.addEventListener('click',e=>{
    const target=(e.target as Element).closest('button')
    if(!target)return
    if(target.dataset.part)jump(Number(target.dataset.part) as Part)
    else if(target.dataset.act==='retry')retry()
    else if(target.dataset.act==='reset')reset()
    else if(target.dataset.place)go(target.dataset.place as Place)
  },{signal})
  panel.addEventListener('change',e=>{
    const input=e.target as HTMLInputElement
    if(input.dataset.tool==='god')setGod(input.checked)
    if(input.dataset.tool==='perf')setPerf(input.checked)
    if(input.dataset.tool==='colliders')setColliders(input.checked)
  },{signal})
  // Keys aimed at the menu stop here, so the game's window listeners never see them.
  panel.addEventListener('keydown',e=>{if(e.code!=='Backquote')e.stopPropagation()},{signal})

  // Window capture runs before every game listener.
  window.addEventListener('keydown',e=>{
    if(e.code==='Backquote' && !e.ctrlKey && !e.altKey && !e.metaKey){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)toggle()
      return
    }
    if(!isOpen())return
    if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}
    if(!panel.contains(e.target as Node)){e.stopImmediatePropagation();counts.keysBlocked++}
  },{capture:true,signal})
  // Key releases always reach the game so nothing stays held.
  for(const type of ['pointerdown','mousedown','click','dblclick','auxclick','contextmenu','wheel','touchstart'] as const){
    window.addEventListener(type,e=>{
      if(!isOpen() || panel.contains(e.target as Node))return
      e.stopImmediatePropagation()
      if(type==='wheel' || type==='contextmenu')e.preventDefault()
      counts.pointersBlocked++
    },{capture:true,signal,passive:false})
  }
  document.addEventListener('pointerlockchange',()=>{
    if(isOpen() && document.pointerLockElement)document.exitPointerLock()
  },{signal})

  /** Called by main.ts once per rendered frame, after rendering. */
  function frame(now:number,cost:number){
    if(signal.aborted)return
    if(isOpen() && walk.paused)close()
    if(!perfVisible)return
    if(lastFrame!==undefined && now-lastFrame>1000)stats.reset()
    lastFrame=now
    stats.record(now,cost)
    if(now-lastHud<500)return
    lastHud=now
    const s=stats.summary(),r=renderer.info.render,m=renderer.info.memory
    hud.textContent=`${s.fps.toFixed(1)} fps · ${backend}\n`+
      `cuadro ${s.meanMs.toFixed(2)} ms · p95 ${s.p95Ms.toFixed(2)} · peor ${s.worstMs.toFixed(1)}\n`+
      `CPU ${s.cpuMeanMs.toFixed(2)} ms · p95 ${s.cpuP95Ms.toFixed(2)}\n`+
      `llamadas ${r.drawCalls} · triángulos ${r.triangles}\n`+
      `geometrías ${m.geometries} · texturas ${m.textures}\n`+
      `${quality()}`+(dev.ride.state?'\nbici '+bikeText():'')
  }
  function quality(){
    const c=renderer.domElement
    return `${c.width}×${c.height} @${renderer.getPixelRatio()} · pavimento ${c.dataset.paving??'?'} · reflejos ${c.dataset.reflections??'?'}`
  }

  function state():DebugState{
    const s=progression.state
    const {spawn,placement,verified,note}=location()
    const p=dev.player
    const g=god.status()
    return {
      version:API_VERSION,
      menu:{open:isOpen()},
      progression:{part:s.part,objective:progression.objective,inventory:[...s.inventory],seals:{...s.seals},
        mood:{...progression.mood},triggers:[...s.triggers],complete:s.complete,storage:'memory'},
      location:{spawn:{...spawn},verified,note,placeable:placement.ok,reason:placement.ok?null:placement.reason},
      player:p?{x:round(p.feet.x),y:round(p.feet.y),z:round(p.feet.z),yaw:round(dev.yaw),airborne:p.airborne}:null,
      walking:!!p,paused:walk.paused,
      god:{enabled:g.enabled,protecting:g.protecting,gates:[...g.gates]},
      colliders:{visible:colliders.visible,count:colliders.count},
      perf:{visible:perfVisible},
      renderer:{backend,paving:renderer.domElement.dataset.paving??null,reflections:renderer.domElement.dataset.reflections??null},
    }
  }
  function perf(){
    const r=renderer.info.render,m=renderer.info.memory,c=renderer.domElement
    return {...stats.summary(),backend,drawCalls:r.drawCalls,triangles:r.triangles,geometries:m.geometries,textures:m.textures,
      width:c.width,height:c.height,pixelRatio:renderer.getPixelRatio(),measuring:perfVisible,headless:navigator.webdriver===true}
  }
  /** Turn every tool off and close the menu. Progression is left alone. */
  function defaults(){
    close();setGod(false);setPerf(false);setColliders(false);say('')
    return state()
  }
  function dispose(){
    controller.abort()
    colliders.hide()
    god.set(false)
    panel.remove();hud.remove();style.remove()
    if(window.__aqpDebug===api)delete window.__aqpDebug
  }

  render()
  const api:DebugApi=Object.freeze({
    version:API_VERSION,
    state,perf,
    open,close,toggle,
    jump,retry,reset,go,defaults,
    mount:()=>{const ok=dev.ride.mount();render();return ok},
    dismount:()=>dev.ride.dismount(),
    bikeState:()=>dev.ride.state,
    /** Send a validated CORE_04 story event to the debug session. */
    dispatch:(event:unknown)=>{const r=progression.dispatch(event);render();return r.status==='queued'?r:{status:r.status,reason:'reason' in r?r.reason:null,part:progression.part}},
    setGod,setPerf,setColliders,
    attachDamageGate:(gate:DamageGate)=>{const detach=god.attach(gate);render();return ()=>{detach();render()}},
    counts:()=>({...counts}),
    beforeRender(){if(colliders.visible)colliders.show()},
    frame,dispose,
  })
  window.__aqpDebug=api
  return api
}

declare global{
  interface Window{__aqpDebug?:DebugApi}
}
