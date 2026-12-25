/** Summary of recent rendered frames. Times in milliseconds. */
export interface FrameSummary{
  readonly frames:number
  readonly fps:number
  readonly meanMs:number
  readonly p95Ms:number
  readonly worstMs:number
  /** Main-thread time spent in the frame callback, not GPU time. */
  readonly cpuMeanMs:number
  readonly cpuP95Ms:number
}

/**
 * Fixed-size ring buffers of frame intervals and frame callback cost.
 * record() never allocates. summary() sorts into preallocated scratch arrays.
 */
export function frameStats(capacity=240){
  if(!Number.isInteger(capacity) || capacity<2)throw new RangeError('capacity must be an integer ≥ 2')
  const intervals=new Float64Array(capacity),costs=new Float64Array(capacity)
  const scratch=new Float64Array(capacity)
  let count=0,next=0,last:number|undefined
  function record(now:number,cost:number){
    if(last!==undefined && now>last){
      intervals[next]=now-last
      costs[next]=cost
      next=(next+1)%capacity
      if(count<capacity)count++
    }
    last=now
  }
  function percentile(source:Float64Array,p:number){
    scratch.set(source)
    const view=scratch.subarray(0,count)
    view.sort()
    return view[Math.min(count-1,Math.ceil(p*count)-1)]!
  }
  function summary():FrameSummary{
    if(!count)return {frames:0,fps:0,meanMs:0,p95Ms:0,worstMs:0,cpuMeanMs:0,cpuP95Ms:0}
    let total=0,cpu=0,worst=0
    for(let i=0;i<count;i++){
      total+=intervals[i]!
      cpu+=costs[i]!
      if(intervals[i]!>worst)worst=intervals[i]!
    }
    const meanMs=total/count
    return {frames:count,fps:1000/meanMs,meanMs,p95Ms:percentile(intervals,.95),worstMs:worst,
      cpuMeanMs:cpu/count,cpuP95Ms:percentile(costs,.95)}
  }
  /** Forget history, for example after a pause, so a gap is not counted as one slow frame. */
  function reset(){count=0;next=0;last=undefined}
  /** Any percentiles of the intervals, and how many were longer than each budget. */
  function detail(budgets:readonly number[]){
    if(!count)return {frames:0,p50Ms:0,p95Ms:0,p99Ms:0,over:budgets.map(()=>0)}
    const over=budgets.map(()=>0)
    for(let i=0;i<count;i++)budgets.forEach((b,k)=>{if(intervals[i]!>b)over[k]!++})
    return {frames:count,p50Ms:percentile(intervals,.5),p95Ms:percentile(intervals,.95),p99Ms:percentile(intervals,.99),over}
  }
  return {record,summary,detail,reset}
}
