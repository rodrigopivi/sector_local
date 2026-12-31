import {readSettings} from './settings'

// SL_59. Recorded words of the characters. The words are always on the screen too: a file that fails takes nothing away.
// They are in Spanish only. In English the text stands alone.
const files=import.meta.glob<string>('../assets/voices/*.m4a',{query:'?url',import:'default',eager:true})
const url=(line:string)=>files['../assets/voices/'+line+'.m4a']

let speaking:HTMLAudioElement|undefined
/** The share of its volume that the city keeps while somebody speaks. */
export const hush=()=>speaking&&!speaking.paused&&!speaking.muted&&speaking.volume>0?.4:1

/** The game stops drawing in a pause, so the pause itself holds the voices, and a hidden page does too. */
let held=false,paused=false
const casts=new Set<()=>void>()
/** Other sounds that a pause must hold. */
export const onHold=(change:(held:boolean)=>void)=>{casts.add(()=>change(held))}
function settle(){
  const next=paused||typeof document!=='undefined'&&document.hidden
  if(next===held)return
  held=next
  for(const change of casts)change()
}
export function holdVoices(value:boolean){paused=value;settle()}

export function voices(){
  let now:HTMLAudioElement|undefined,waiting=false
  const ready=new Map<string,HTMLAudioElement>()
  /** Loads the lines before they are needed. */
  function prepare(...lines:readonly string[]){
    if(typeof Audio==='undefined')return
    for(const l of lines){
      const from=url(l)
      if(!from||ready.has(l))continue
      const a=new Audio()
      a.preload='auto';a.src=from
      ready.set(l,a)
    }
  }
  function begin(a:HTMLAudioElement){
    const {voices:level}=readSettings()
    a.volume=level/100
    speaking=a
    // A browser lets nothing sound before the first key or click. Then it is tried again.
    void a.play().then(()=>{if(now!==a||held)a.pause()},()=>{if(now===a)waiting=true})
  }
  function say(next:string){
    stop()
    if(document.documentElement.lang==='en')return
    prepare(next)
    const a=ready.get(next)
    if(!a||!readSettings().voices)return
    now=a
    try{a.currentTime=0}catch{/* Not loaded yet, so it is at its beginning. */}
    if(!held)begin(a)
  }
  function stop(){
    now?.pause()
    if(speaking===now)speaking=undefined
    now=undefined;waiting=false
  }
  function change(){
    if(!now)return
    if(held)now.pause()
    else if(document.documentElement.lang==='en')stop()
    else if(!now.ended)begin(now)
  }
  let followed=''
  /** SL_65. Says a line when it becomes the one on the screen, once, and stops it when it no longer is.
   * With `keep` a line under way may finish as long as no other follows. */
  function follow(line:string,keep=false){
    if(line===followed||!line&&keep&&!!now&&!now.paused&&!now.ended)return
    if(followed)stop()
    followed=line
    if(line)say(line)
  }
  casts.add(change)
  const gate=new AbortController(),again=()=>{if(waiting&&now&&!held){waiting=false;begin(now)}}
  window.addEventListener('pointerup',again,{signal:gate.signal})
  window.addEventListener('keyup',again,{signal:gate.signal})
  document.addEventListener('visibilitychange',settle,{signal:gate.signal})
  return {prepare,say,stop,follow,
    /** Is it heard now? */
    get heard(){return !!now&&!now.paused&&!now.ended},
    dispose(){stop();casts.delete(change);gate.abort();for(const a of ready.values()){a.removeAttribute('src');a.load()}ready.clear()}}
}
