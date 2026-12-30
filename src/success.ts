import file from '../assets/sounds/mission.m4a?url'
import {readSettings} from './settings'
import {onHold} from './voices'

/** SL_63. The seconds in which the tune is heard clearly. Whoever speaks after a victory waits for them. */
export const TUNE=2
let tune:HTMLAudioElement|undefined
/** Loads the tune before the first victory. */
export function prepareSuccess(){
  if(tune||typeof Audio==='undefined')return
  const a=tune=new Audio()
  a.preload='auto';a.src=file
  let cut=false
  onHold(held=>{
    if(held){cut=!a.paused&&!a.ended;a.pause()}
    else if(cut){cut=false;void a.play().catch(()=>{})}
  })
}
/** A mission is won. */
export function success(){
  prepareSuccess()
  const {volume}=readSettings()
  if(!tune||!volume)return
  tune.volume=Math.min(1,volume/100*1.5)
  try{tune.currentTime=0}catch{/* Not loaded yet, so it is at its beginning. */}
  void tune.play().catch(()=>{/* Without sound the card says it. */})
}
