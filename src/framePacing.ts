// Keep the deadline on the display timeline. Measuring each interval from
// the last rounded timestamp skips frames even on a steady 60 Hz display.
export function framePacer(fps:30|60){
  const interval=1000/fps
  let previous:number|undefined
  let deadline=0
  function reset(){previous=undefined}
  function step(ms:number){
    if(previous===undefined){
      previous=ms
      deadline=ms+interval
      return 0
    }
    // Allow sub-millisecond timestamp rounding, never repeat a frozen frame.
    if(ms<=previous || ms+.5<deadline)return
    const dt=(ms-previous)/1000
    previous=ms
    // Follow a near-matching display (e.g. 59.94 Hz) without accumulating
    // phase error. Otherwise preserve fractional slots on faster displays.
    // Skip slots missed during a stall instead of replaying them.
    if(ms-deadline>=interval || Math.abs(ms-deadline)<=.5)deadline=ms+interval
    else deadline+=interval
    return dt
  }
  return {step,reset}
}
