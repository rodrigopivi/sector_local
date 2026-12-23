// Read-only foot placement shares the capsule's ground layout.
import {groundSampler} from './traversal'
export {groundSampler}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export type GroundSampler=ReturnType<typeof groundSampler>

/** Sole sample points along the foot in its own frame, metres. −Z is the toe. */
export const sole={heel:.07,ball:-.1,toe:-.17,ankle:.099}

/**
 * Height of one shoe's sole relative to the movement root. Samples heel,
 * ball and toe at world XZ. On a single continuous surface the shoe follows
 * its slope. Across a step edge it rests on the highest support so it never
 * sinks into a riser. Samples that are undefined, or more than one riser
 * away from the root, are ignored so upper floors and flights stay flat.
 */
export function footSupport(ground:GroundSampler,x:number,z:number,dirX:number,dirZ:number,rootY:number){
  let h:number[]=[],any=false
  for(const along of [sole.heel,sole.ball,sole.toe]){
    const y=ground({x:x-dirX*along,z:z-dirZ*along,y:rootY})
    if(y!==undefined && Math.abs(y-rootY)<=.3){h.push(y);any=true}
    else h.push(NaN)
  }
  if(!any)return {offset:0,pitch:0}
  const [heel,ball,toe]=h as [number,number,number]
  if([heel,ball,toe].some(Number.isNaN)){
    const top=Math.max(...h.filter(v=>!Number.isNaN(v)))
    return {offset:top-rootY,pitch:0}
  }
  // A straight line through all three samples means one sloped surface.
  const span=sole.heel-sole.toe,expected=heel+(toe-heel)*(sole.heel-sole.ball)/span
  if(Math.abs(ball-expected)<.004){
    const pitch=clamp(Math.atan2(toe-heel,span),-.35,.35)
    // Height under the ankle on that line.
    return {offset:heel+(toe-heel)*sole.heel/span-rootY,pitch}
  }
  return {offset:Math.max(heel,ball,toe)-rootY,pitch:0}
}
