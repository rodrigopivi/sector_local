// REF_05, X/Z metres. Straightened building lines and a provisional gate axis.
// The lane runs between the Cathedral block and the restaurant frontage.
export const lane={west:-50,east:58,rear:-116.5,shops:-125,gate:6,level:.035}
// Both ends blend into street cobbles over 60 cm, including beyond the turn.
export const laneRamp=.6
export const streetLevel=-.01
export function laneHeight(z:number){
  const edge=Math.min(z-lane.shops,lane.rear-z)
  if(edge>=0)return lane.level
  return lane.level+(lane.level-streetLevel)*Math.max(-1,edge/laneRamp)
}
export const approaches=[
  {x:-57,z:-74,outer:-58,inner:lane.west,street:'Calle Santa Catalina'},
  {x:66,z:-72,outer:67,inner:lane.east,street:'Calle San Francisco'},
] as const
export const setback=-101
export const naveRear=-24.6
export function insideNave(x:number,z:number){
  return Math.abs(x)<45 && z<0 && z>=naveRear
}
export function passageName(x:number,z:number){
  if(z> -72)return
  if(z<lane.rear)return 'Pasaje de la Catedral'
  return approaches.find(a=>x>=Math.min(a.outer,a.inner) && x<=Math.max(a.outer,a.inner))?.street
}

// Rectangles [left, right, far, near]. Leave the existing church interior
// untouched. The two narrow shoulders overlap the thickness of its side walls.
export const rearBlock=[
  [lane.west,-40.1,lane.rear,-74],
  [52.8,lane.east,lane.rear,-72],
  [-40.1,52.8,lane.rear,-96.9],
] as const
