import type {campaign} from '../../generative/mission/bridge.ts'
import type {capabilities} from '../../generative/capabilities/index.ts'

type Access=Pick<ReturnType<typeof capabilities>,'allows'>
type Controls=Parameters<Access['allows']>[2]

/** SL_26. Any pigeon counts. There is no time limit, because this is the first mission. */
export const rules={pigeons:8,panicHeat:12}
/** Where each flock lives and returns to: paving that people walk on, in view of the railing. */
export const FLOCKS=[
  {id:'south',x:0,z:18,count:10},
  {id:'west',x:-23,z:14,count:9},
  {id:'east',x:19,z:28,count:9},
  {id:'north',x:-15,z:-15.5,count:10},
] as const

// One controller per attempt. The host reports what a pellet struck. Whether it may be fired
// and what counts is decided here, against the campaign's own stage.
export function flockObjective(game:ReturnType<typeof campaign>,access:Access,controls:()=>Controls&{onFoot:boolean},limits=rules){
  const {pigeons,panicHeat}=limits,part=pigeons/FLOCKS.length
  if(!Number.isInteger(part)||part<1||!Number.isInteger(panicHeat)||panicHeat<0||panicHeat>100)throw Error('Invalid flock tuning')
  const {token,mission,stage,cityId}=game.read()
  if(!token||cityId!=='arequipa'||mission?.id!=='M01'||stage?.id!=='flockCleared'||
    stage.targets?.length!==FLOCKS.length||!FLOCKS.every(f=>stage.targets?.includes(f.id)))
    throw Error('Expected the active Arequipa flock stage')
  let shots=0,hits=0,time=0,panicked=0
  const active=()=>game.read().token===token
  return {
    active,
    /** Seconds at the railing, for the result. */
    tick(dt:number){if(active())time+=Math.max(0,dt)},
    /** One pellet leaves the barrel. */
    shoot(){
      const c=controls()
      if(!active()||!c.onFoot||c.aim!=='ots'||!access.allows(token,'scatter',c))return false
      shots++
      return true
    },
    /** Somebody noticed a pellet. That costs the clean bonus, once per shot. */
    scare(people:number){
      if(!people||!active())return false
      panicked+=people
      return game.response(token,Math.min(100,game.read().pressure+panicHeat),true)
    },
    /** A bird is down. Returns how many are left to do, or null after the end.
     *  The campaign still asks for its four flocks: each quarter of the job reports one of them. */
    hit(){
      if(!active())return null
      hits++
      if(hits%part===0)game.dispatch(token,'flockCleared',FLOCKS[hits/part-1]!.id)
      return pigeons-hits
    },
    get stats(){return {shots,hits,wanted:pigeons,time,panicked}},
  }
}
