// Follows the finger or mouse that holds a control. A phone can take a touch
// away without telling the page, so nothing here waits for the old finger:
// the newest one always leads. One that is still down when the game clears
// its input, or when a newer one lifts, leads again as soon as it moves.
export interface HeldEvents {
  /** Whether this press may hold the control. */
  accept(e:PointerEvent):boolean
  /** A finger takes the lead here: measure from this point. */
  start(e:PointerEvent):void
  move(e:PointerEvent):void
  /** Nobody leads any more. */
  end():void
}
type Host=Pick<Window,'addEventListener'>

export function heldPointer(control:HTMLElement,{accept,start,move,end}:HeldEvents,host:Host=window){
  let down:{id:number,touch:boolean}[]=[]
  let leading=false
  function rest(){
    if(!leading)return
    leading=false
    end()
  }
  function drop(id:number){
    const led=down.at(-1)?.id===id
    down=down.filter(p=>p.id!==id)
    if(led)rest()
  }
  control.addEventListener('pointerdown',e=>{
    if(!accept(e))return
    down=down.filter(p=>p.id!==e.pointerId)
    rest()
    down.push({id:e.pointerId,touch:e.pointerType==='touch'})
    leading=true
    // Capture only helps when the finger leaves the control. It fails for one already lifted.
    try{control.setPointerCapture(e.pointerId)}catch{/* The window still reports its moves. */}
    start(e)
  })
  host.addEventListener('pointermove',e=>{
    if(down.at(-1)?.id!==e.pointerId)return
    // A mouse button released outside the page is only seen now.
    if(e.pointerType==='mouse' && !e.buttons)return drop(e.pointerId)
    if(leading)return move(e)
    if(!accept(e))return
    leading=true
    start(e)
  })
  for(const type of ['pointerup','pointercancel'] as const)host.addEventListener(type,e=>drop(e.pointerId))
  control.addEventListener('lostpointercapture',e=>drop(e.pointerId))
  // The list of touches is the last word on what is still on the screen.
  for(const type of ['touchstart','touchend','touchcancel'] as const)host.addEventListener(type,e=>{
    const left=[...e.touches].filter(t=>t.target===control).length
    // Keep the newest: a finger the page was not told about is an older one.
    const touches=down.filter(p=>p.touch),gone=touches.slice(0,Math.max(0,touches.length-left))
    for(const p of gone)drop(p.id)
  },{passive:true})
  /** release: let go. A finger that stays down leads again when it moves. */
  return {release:rest}
}
