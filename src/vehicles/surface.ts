import {marketFloor} from '../mercaderes/route'
// Riding surface by position (VEH_01). Roads around the main plaza and the
// centre of Calle San Francisco are cobbles; walks, sidewalks, the passage
// and both plazas are paving. Raised lawns are grass, though their kerbs
// usually stop a bicycle first.
import plan from '../../tasks/evidence/REF_01/plan.json'
import {district,precinct} from '../sanFrancisco/contracts'
import type {Point,Surface} from './types'

const lawns=Object.values(plan.lawns) as number[][][]
const plaza=plan.plaza[23811932 as unknown as keyof typeof plan.plaza] as unknown as number[][]
function inside(p:Point,ring:number[][]){
  let hit=false
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1] as [number,number],[u,v]=ring[i] as [number,number]
    if((z>p.z)!==(v>p.z) && p.x<x+(p.z-z)*(u-x)/(v-z))hit=!hit
  }
  return hit
}

/** Rolling resistance coefficient and ride roughness for each surface. */
export const SURFACES:Readonly<Record<Surface,{rolling:number,roughness:number}>>=Object.freeze({
  paving:{rolling:.006,roughness:.0012},
  cobbles:{rolling:.016,roughness:.006},
  grass:{rolling:.05,roughness:.004},
})

/**
 * Surface under a wheel. `ground` is the floor height there, which
 * separates the main plaza's road (below 0) from its raised walks.
 */
export function surfaceAt(p:Point,ground:number):Surface{
  if(marketFloor(p.x,p.z)!==undefined)return 'paving'
  if(p.z<district.profile.blendStart){
    if(p.z<precinct.south)return 'paving'
    const e=district.section(p.z).edges
    return p.x>e[1] && p.x<e[2]?'cobbles':'paving'
  }
  if(inside(p,plaza)){
    for(const ring of lawns)if(inside(p,ring))return 'grass'
    return 'paving'
  }
  return ground<=0?'cobbles':'paving'
}
