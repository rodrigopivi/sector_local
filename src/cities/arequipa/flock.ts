import type {campaign} from '../../generative/mission/bridge.ts'
import type {capabilities} from '../../generative/capabilities/index.ts'

type Access=Pick<ReturnType<typeof capabilities>,'allows'>
type Controls=Parameters<Access['allows']>[2]

/** SZ_24. Four flocks, each cleared once `quota` of its birds are down, within `seconds`. */
export const rules={quota:3,seconds:180,panicHeat:12}
/** Where each flock lands, by turns. All of them can be seen from the middle of the gallery, past the palms, and are flat paving. */
export const FLOCKS=[
  {id:'south',count:10,perches:[[0,18],[1,26]]},
  {id:'west',count:9,perches:[[-21,.5],[-33,2]]},
  {id:'east',count:9,perches:[[18,-1.5],[33,18]]},
  {id:'north',count:10,perches:[[-15,-15.5],[-17.5,-30]]},
] as const

// One controller per attempt. The host reports what a pellet struck. Whether it may be fired,
// what counts and when a flock is done is decided here, against the campaign's own stage.
export function flockObjective(game:ReturnType<typeof campaign>,access:Access,controls:()=>Controls&{onFoot:boolean},limits=rules){
  const {quota,seconds,panicHeat}=limits
  if(!Number.isInteger(quota)||quota<1||!(seconds>0)||!Number.isInteger(panicHeat)||panicHeat<0||panicHeat>100)throw Error('Invalid flock tuning')
  const {token,mission,stage,cityId}=game.read()
  if(!token||cityId!=='arequipa'||mission?.id!=='M01'||stage?.id!=='flockCleared'||
    stage.targets?.length!==FLOCKS.length||!FLOCKS.every(f=>stage.targets?.includes(f.id)))
    throw Error('Expected the active Arequipa flock stage')
  const down=new Map<string,number>()
  let shots=0,hits=0,time=0,panicked=0
  const active=()=>game.read().token===token&&time<seconds
  const counted=()=>[...down.values()].reduce((a,b)=>a+b,0)
  return {
    active,
    /** The clock runs from the first moment at the railing. */
    tick(dt:number){if(active())time=Math.min(seconds,time+Math.max(0,dt))},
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
    /** A bird of this flock is down. Returns how many are left to do, or null if it does not count. */
    hit(id:string){
      if(!active()||!FLOCKS.some(f=>f.id===id))return null
      hits++
      const n=(down.get(id)??0)+1
      if(n>quota)return null
      down.set(id,n)
      if(n===quota&&!game.dispatch(token,'flockCleared',id))return null
      return quota-n
    },
    left:(id:string)=>quota-(down.get(id)??0),
    get stats(){return {shots,hits,counted:counted(),wanted:quota*FLOCKS.length,time,panicked,cleared:FLOCKS.filter(f=>down.get(f.id)===quota).length}},
    get out(){return time>=seconds},
  }
}
