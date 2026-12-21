import type {CityLoader} from '../../generative/city/session'
import {groundSampler} from '../../traversal'
import type {pilotBicycle} from '../../generative/adapters/bicycle'
import {installed} from './browserCity'

/** Detached market slice for city swaps. The caller owns presentation. */
export function marketLoader<Plan extends object>(
  load:(id:string,signal:AbortSignal)=>Promise<Plan>,
  build:(plan:Plan)=>ReturnType<typeof pilotBicycle>,
  ground:()=>ReturnType<typeof groundSampler>=groundSampler
):CityLoader<Plan & {bicycle:ReturnType<typeof pilotBicycle>}>{
  return async()=>{
    const sample=ground()
    return {
      catalog:installed,
      ground:(x,z)=>sample({x,z}),
      async prepare({variant},scope){
        const signal=AbortSignal.any([scope.signal,AbortSignal.timeout(15000)])
        const plan=await load(variant.id,signal)
        signal.throwIfAborted()
        const bicycle=build(plan)
        scope.defer(()=>bicycle.dispose())
        return {...plan,bicycle}
      }
    }
  }
}
