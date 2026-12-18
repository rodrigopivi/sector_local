// Estimated from the owner's uneven_floor photographs, in plaza metres.
// Keep thresholds level. Change the surrounding paving and exposed risers.
// ENV_42: six 17 cm risers, as in the Commons view of the long flight with
// people seated on it (references/12.jpg). Was six of 12 cm.
export const cathedralLift=1.02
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
/** Front treads that wrap around the corner pedestals and carry the corner walk. */
export const pedestalWrap=2
/**
 * Corner pedestal footprint in Cathedral coordinates (ENV_46): from the arch
 * footing's inner face to the outer edge of the lowest side tread, and from
 * its back face to the front of the third-lowest front tread. The two lowest
 * treads wrap around it and keep the corner walk to the side street open.
 */
export function cornerPedestal(length:number,side:number){
  const inner=length/2-.6-2.38,outer=apron.half+(apron.count-1)*apron.going
  const back=7.65+6.05-1.84,front=apron.front+(apron.count-1-pedestalWrap)*apron.going
  return {x:side*(inner+outer)/2,z:(back+front)/2,w:outer-inner,d:front-back}
}
// Shorter approach below the long white flight, aligned with the main gate.
export const lowerSteps=[
  {left:-3.4,right:3.4,back:17.35,front:18.95,top:.204},
  {left:-3.65,right:3.65,back:18.95,front:19.39,top:.137},
  {left:-3.9,right:3.9,back:19.39,front:19.83,top:.066},
]
export function eastHeight(x:number,z:number){
  // The landing keeps burying the same three lower treads at the new rise.
  return .085+.392*cathedralLift/.72*Math.min(clamp01((50.6-x)/3.2),clamp01(z/3),clamp01((15-z)/3))
}
export function outsideCathedral(x:number,z:number){
  if(z< -2||z>20||x< -49||x>50.6)return
  const covers=(s:typeof basilicaSteps[number])=>x>=s.left&&x<=s.right&&z>=s.back&&z<=s.front
  const tread=basilicaSteps.find(covers)??lowerSteps.find(covers)
  const ramp=x>=45&&z>=0&&z<=15?eastHeight(x,z):0
  return Math.max(tread?.top??0,ramp)||undefined
}

// ENV_42: seven 15 cm courses on every open side, as in the user's garden
// photographs. Along Zela the flight sits inside the old fence line so the
// sidewalk stays clear at its foot. Along the garden it runs the whole side.
// There is no ramp onto the atrium.
export const atrium={rise:.15,count:7,going:.30}
export const atriumLift=atrium.rise*atrium.count
/** Depth of the Zela flight inside the building line. */
export const atriumInset=atrium.count*atrium.going
export function zelaRise(fromEast:number,fromFence:number){
  return .44*clamp01(Math.min((13-fromEast)/13,(4.4-fromFence)/3))
}
/** Height above the garden: west of the divide and north (inside) of the Zela line, metres. */
export function atriumGrade(west:number,north:number){
  const distance=Math.max(0,west,atriumInset-north)
  return atriumLift-Math.min(atrium.count,Math.ceil(distance/atrium.going-1e-9))*atrium.rise
}
