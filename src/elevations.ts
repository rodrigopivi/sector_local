// Estimated from the owner's uneven_floor photographs, in plaza metres.
// Keep thresholds level. Change the surrounding paving and exposed risers.
export const cathedralLift=.72
export const cathedralDeck=.11+cathedralLift
export const apron={half:46.2,front:15.4,rise:cathedralLift/6,going:.39,count:6}
export const passageGrade={start:-29,end:-20.5,rise:.10,centre:-120.75,half:1.38,going:.52}
const p=passageGrade
export const clamp01=(v:number)=>Math.min(1,Math.max(0,v))
export const passageDrop=p.rise*6
// Two groups of three on the same incline as the adjacent bypass.
// Centre each group on its quarter point to limit side lips.
export const noses=[.25,.75].flatMap(f=>[-1,0,1].map(i=>p.start+(p.end-p.start)*f+i*p.going))
export function laneOffset(x:number){
  return -passageDrop*clamp01((p.end-x)/(p.end-p.start))
}
export function passageOffset(x:number,z:number){
  if(Math.abs(z-p.centre)<=p.half){
    let remaining=0
    for(const edge of noses)if(x<edge)remaining++
    return -p.rise*remaining
  }
  return laneOffset(x)
}
export function westGrade(x:number,z:number){
  return laneOffset(x)*clamp01((-74-z)/41.3)
}

// The eastern approach climbs to an intermediate landing. Three lower
// treads disappear beneath it. On the west all six remain exposed.
export function cathedralSteps(){
  const {half,front,rise,going,count}=apron
  return Array.from({length:count},(_,i)=>({
    left:-half-i*going,right:half+i*going,back:-i*going,front:front+i*going,top:cathedralDeck-i*rise,
  }))
}
export const basilicaSteps=cathedralSteps()
// Shorter approach below the long white flight, aligned with the main gate.
export const lowerSteps=[
  {left:-3.4,right:3.4,back:17.35,front:18.95,top:.204},
  {left:-3.65,right:3.65,back:18.95,front:19.39,top:.137},
  {left:-3.9,right:3.9,back:19.39,front:19.83,top:.066},
]
export function eastHeight(x:number,z:number){
  return .085+.392*Math.min(clamp01((50.6-x)/3.2),clamp01(z/3),clamp01((15-z)/3))
}
export function outsideCathedral(x:number,z:number){
  if(z< -2||z>20||x< -49||x>50.6)return
  const covers=(s:typeof basilicaSteps[number])=>x>=s.left&&x<=s.right&&z>=s.back&&z<=s.front
  const tread=basilicaSteps.find(covers)??lowerSteps.find(covers)
  const ramp=x>=45&&z>=0&&z<=15?eastHeight(x,z):0
  return Math.max(tread?.top??0,ramp)||undefined
}

// Five courses wrap the Zela corner. The garden path rises beside the
// steps, meeting the terrace at the north end without crossing a riser.
export const atrium={rise:.12,count:5,going:.30,ramp:10,run:11}
export const atriumLift=atrium.rise*atrium.count
export function parkRise(west:number,north:number){
  return atriumLift*Math.min(clamp01((atrium.ramp-west)/atrium.ramp),clamp01(north/atrium.run))
}
export function zelaRise(fromEast:number,fromFence:number){
  return .44*clamp01(Math.min((13-fromEast)/13,(4.4-fromFence)/3))
}
export function atriumGrade(west:number,north:number){
  const distance=Math.max(0,west,-north)
  const step=atriumLift-Math.min(atrium.count,Math.ceil(distance/atrium.going))*atrium.rise
  return Math.max(step,parkRise(west,north))
}
