// The free part of the width of a path, for people who keep to one side of it.
//
// Plain numbers in metres along the path and across it. A path is drawn once,
// but a lamp, a corner or a front that steps out can stand in a part of its
// width. This finds out where, so that people go round in time.

/** The free place across the path that is nearest to the wanted one. */
export type Lane=(along:number,across:number)=>number

/**
 * `free` takes a place along the path and answers whether somebody can stand
 * at a place across it. Nobody is sent farther than `width` to either side.
 * Where the whole width is taken the wanted place is kept.
 */
export function createLane(length:number,width:number,free:(along:number)=>(across:number)=>boolean,
  {step=.25,ease=.3}:{/** Between two looks, along the path. */step?:number,/** Metres to the side per metre of way. */ease?:number}={}):Lane{
  const n=Math.max(2,Math.ceil(length/step)+1),low=new Float32Array(n).fill(-width),high=new Float32Array(n).fill(width)
  // Things are wider than half a metre with the room people keep, so a few looks find each one.
  const coarse=Math.ceil(width/.25),fine=Math.ceil(width/.05)
  for(let i=0;i<n;i++){
    const at=free(i*step),open=(k:number,of:number)=>Math.abs(k)<=of && at(of?width*k/of:0)
    let clear=true
    for(let k=-coarse;clear && k<=coarse;k++)clear=open(k,coarse)
    if(clear)continue
    // Begin in the middle, or as near to it as there is room.
    let a=NaN
    for(let k=0;k<=fine && a!==a;k++)a=open(k,fine)?k:open(-k,fine)?-k:NaN
    if(a!==a)continue
    let b=a
    while(open(a-1,fine))a--
    while(open(b+1,fine))b++
    low[i]=width*a/fine;high[i]=width*b/fine
  }
  // Give way before the narrow place, a little with every step.
  const most=ease*step,smooth=(i:number,j:number)=>{high[i]=Math.min(high[i]!,high[j]!+most);low[i]=Math.max(low[i]!,low[j]!-most)}
  for(let i=1;i<n;i++)smooth(i,i-1)
  for(let i=n-2;i>=0;i--)smooth(i,i+1)
  return (along,across)=>{
    const s=Math.max(0,Math.min(n-1,along/step)),i=Math.min(n-2,Math.floor(s)),t=s-i
    const a=low[i]!+(low[i+1]!-low[i]!)*t,b=high[i]!+(high[i+1]!-high[i]!)*t
    return a>b?(a+b)/2:Math.max(a,Math.min(b,across))
  }
}
