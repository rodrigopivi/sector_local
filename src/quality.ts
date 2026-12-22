export const modes=['auto','low','medium','high'] as const
export type Mode=typeof modes[number]
export type Tier=Exclude<Mode,'auto'>
export function isMode(value:unknown):value is Mode {
  return modes.some(m=>m===value)
}
export function preferred(query:string|null):Mode {
  if(isMode(query))return query
  try{
    const saved=localStorage.getItem('sector-zone.quality')
    if(isMode(saved))return saved
  }catch{/* Session only. */}
  return 'auto'
}

// Drawn pixels per CSS pixel. The processor limits phones, not their pixels,
// and their small dense screens look blurred at one (CORE_25).
export const pixelCap=(tier:Tier,touch:boolean)=>touch||tier==='high'?2:tier==='medium'?1.5:1

export function qualityPolicy(initial:Mode,touch:boolean){
  let mode=initial
  let tier:Tier=mode==='auto'?(touch?'low':'high'):mode
  let elapsed=0,frames=0,slow=0
  function reset(){elapsed=frames=slow=0}
  function select(next:Mode){
    mode=next
    tier=next==='auto'?(touch?'low':'high'):next
    reset()
  }
  function observe(dt:number,active:boolean){
    if(!active||mode!=='auto'||tier!=='high'||!Number.isFinite(dt)||dt<=0||dt>1){
      reset()
      return false
    }
    elapsed+=dt
    frames++
    if(elapsed<2)return false
    slow=elapsed/frames>1/50?slow+1:0
    elapsed=frames=0
    if(slow<3)return false
    tier='medium'
    reset()
    return true
  }
  return {select,observe,reset,get mode(){return mode},get tier(){return tier}}
}

// A pending upgrade may finish after a downgrade. Retain at most one set
// of detail maps for the scene and only publish the latest requested tier.
export function pavingStream<T>(load:()=>Promise<T>,publish:(value:T|undefined)=>void,
  report:(state:'low'|'streaming'|'high'|'fallback')=>void){
  let wanted=false,installed=false
  let detail:T|undefined,pending:Promise<void>|undefined
  function select(high:boolean){
    wanted=high
    if(!high){
      if(installed)publish(undefined)
      installed=false
      report('low')
      return
    }
    if(detail!==undefined){
      if(!installed)publish(detail)
      installed=true
      report('high')
      return
    }
    report('streaming')
    pending??=load().then(value=>{
      detail=value
      if(wanted)select(true)
    },()=>{if(wanted)report('fallback')}).finally(()=>{pending=undefined})
    return pending
  }
  return select
}
