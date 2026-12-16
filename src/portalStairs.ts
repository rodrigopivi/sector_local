// Provisional public stair in the bay just right of centre, looking in.
// Local +Z faces the plaza. Two opposing flights share a back landing.
// Between them a level passage returns to the second-floor arcade.
export function stairPlan(centers:number[],pitch:number,floor:number){
  const index=Math.min(centers.length-1,Math.floor(centers.length/2)+1)
  const x=centers[index]!,lane=pitch/3
  const front=-7.85,back=-18.25,end=back-2
  const steps=Math.ceil(floor/.18),rise=floor/steps,going=(front-back)/steps
  const middle=(front+back)/2
  function tread(z:number,upper:boolean){
    const depth=upper?z-back:front-z
    return Math.min(steps,Math.max(0,Math.ceil(depth/going)))
  }
  return {index,x,lane,front,back,end,steps,rise,going,middle,tread}
}
export type StairPlan=ReturnType<typeof stairPlan>
