import type {CityLoader} from '../../generative/city/session'
import {groundSampler} from '../../traversal'
import {pilotBicycle} from '../../generative/adapters/bicycle'
import {createMarket} from './market'
import {installed} from './pilotCity'

type MarketPlan=Awaited<ReturnType<ReturnType<typeof createMarket>['load']>>
type District=MarketPlan & {bicycle:ReturnType<typeof pilotBicycle>}

/** Detached market slice for city swaps. The caller owns presentation. */
export const stageMarket:CityLoader<District>=async()=>{
  const sample=groundSampler()
  const market=createMarket()
  return {
    catalog:installed,
    ground:(x,z)=>sample({x,z}),
    async prepare({variant},scope){
      const signal=AbortSignal.any([scope.signal,AbortSignal.timeout(15000)])
      const plan=await market.load(variant.id,signal)
      signal.throwIfAborted()
      const bicycle=pilotBicycle(plan.resolved)
      scope.defer(()=>bicycle.dispose())
      return {...plan,bicycle}
    }
  }
}
