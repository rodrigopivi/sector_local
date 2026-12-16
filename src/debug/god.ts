/**
 * Contract for future health and damage systems (PLAY_*). A system that can
 * hurt the player registers a gate in development builds. God mode then asks
 * every gate to ignore damage. Without a registered gate the flag has no effect,
 * and status() reports protecting: false.
 */
export interface DamageGate{
  /** Stable name shown in the debug menu, for example 'player-health'. */
  readonly id:string
  setInvulnerable(on:boolean):void
}

export interface GodStatus{
  readonly enabled:boolean
  /** True only when enabled and at least one gate is attached. */
  readonly protecting:boolean
  readonly gates:readonly string[]
}

export function godMode(){
  let enabled=false
  const gates=new Map<string,DamageGate>()
  function set(on:boolean){
    enabled=on
    for(const gate of gates.values())gate.setInvulnerable(on)
  }
  /** Attach a gate. It receives the current state at once. Returns detach. */
  function attach(gate:DamageGate){
    if(!gate || typeof gate.id!=='string' || typeof gate.setInvulnerable!=='function')throw new TypeError('Invalid damage gate')
    if(gates.has(gate.id))throw new Error('Damage gate already attached: '+gate.id)
    gates.set(gate.id,gate)
    gate.setInvulnerable(enabled)
    return ()=>{
      if(gates.get(gate.id)!==gate)return
      gates.delete(gate.id)
      gate.setInvulnerable(false)
    }
  }
  function status():GodStatus{
    const ids=[...gates.keys()].sort()
    return {enabled,protecting:enabled && ids.length>0,gates:ids}
  }
  return {set,attach,status,get enabled(){return enabled}}
}
