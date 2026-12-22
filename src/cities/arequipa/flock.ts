import {HOMES, type flockSimulation} from '../../pigeons.ts'
import type {campaign} from '../../generative/mission/bridge.ts'
import type {capabilities} from '../../generative/capabilities/index.ts'

type Point = {x:number,z:number}
type Scene = {
  controls: Parameters<ReturnType<typeof capabilities>['allows']>[2]
  onFoot:boolean
  equipment:'silencedAirRifle'|'airRifle'|'none'
  player:Point
  // First ground intersection from the reticle. The host checks each
  // segment against scenery and bystanders before reporting clearance.
  hit:Point|null
  cameraClear:boolean
  playerClear:boolean
  witnesses:readonly {
    id:string
    role:'civilian'|'tourist'|'patrol'
    sees:boolean
    hears:boolean
    sheltered:boolean
  }[]
}
type Action = {token:object,actor:string,sequence:number}
type Rules = {range:number,panicHeat:number,patrolHeat:number}

// One controller per flock stage. Input carries identity only. Aim, area,
// equipment and perception come from the host on the same simulation tick.
export function flockObjective(
  game:ReturnType<typeof campaign>,
  access:Pick<ReturnType<typeof capabilities>,'allows'>,
  flock:Pick<ReturnType<typeof flockSimulation>,'clearHome'>,
  sample:()=>Scene,
  rules:Rules,
){
  const {range,panicHeat,patrolHeat}=rules
  if(!Number.isFinite(range)||range<=0||
    ![panicHeat,patrolHeat].every(n=>Number.isInteger(n)&&n>=0&&n<=100))throw Error('Invalid flock tuning')
  const {token,mission,stage,cityId}=game.read()
  if(!token||cityId!=='arequipa'||mission?.id!=='M01'||stage?.id!=='flockCleared'||!stage.events.includes('flockCleared')||
    stage.targets?.length!==HOMES.length||!HOMES.every(h=>stage.targets?.includes(h.id))){
    throw Error('Expected the active Arequipa flock stage')
  }
  const active=()=>game.read().token===token
  let last=-1
  return function act(action:Action){
    if(action.actor!=='player'||action.token!==token||!Number.isSafeInteger(action.sequence)||
      action.sequence<=last||game.read().token!==token)return null
    // Consume even a miss so delayed input cannot hit a different group.
    last=action.sequence
    const s=sample()
    const {hit,player,controls}=s
    if(!hit||!s.onFoot||!s.cameraClear||!s.playerClear||controls.aim!=='ots'||
      !['airRifle','silencedAirRifle'].includes(s.equipment)||
      !access.allows(action.token,'scatter',controls))return null
    const distance=Math.hypot(hit.x-player.x,hit.z-player.z)
    if(!Number.isFinite(distance)||distance>range)return null
    const index=HOMES.findIndex(h=>Math.hypot(h.x-hit.x,h.z-hit.z)<=h.radius)
    const home=HOMES[index]
    const current=game.read()
    if(!home||current.token!==token||current.targets.includes(home.id))return null
    const panic=new Set<string>(),patrol=new Set<string>()
    for(const w of s.witnesses){
      if(w.role==='patrol'){
        if(w.sees)patrol.add(w.id)
      }else if(w.sees||(w.hears&&!w.sheltered))panic.add(w.id)
    }
    const count=flock.clearHome(index,player,active)
    if(!count)return null
    // One heat increment per kind of detection, regardless of crowd density.
    const heat=Math.min(100,current.pressure+(panic.size?panicHeat:0)+(patrol.size?patrolHeat:0))
    const disturbed=panic.size>0||patrol.size>0
    if(!game.response(action.token,heat,disturbed||s.equipment!=='silencedAirRifle')||
      !game.dispatch(action.token,'flockCleared',home.id))return null
    return {home:home.id,count,heat,panic:[...panic],patrol:[...patrol]}
  }
}
