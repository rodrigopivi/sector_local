// Success advances in authored order. Alternatives converge at the next stage.
// Only explicit, bounded retry edges can go backwards. The stages themselves
// are checked and walked by gen-core. This file knows what a campaign is.
import {checkStages,freeze,type PackError} from 'gen-core'

type Flags = Readonly<Record<string, string>>
type Stage = {
  id: string
  events: readonly string[]
  effects?: Flags
  dialogue?: boolean
  access?: readonly string[]
  targets?: readonly string[]
  retry?: { event: string, to: string, max: number }
}
type Mission = {
  id: string
  title: string
  objective: string
  location: string
  weatherOverride: string
  payoff: string
  triggerZone: string
  objectiveType: 'DESTROY_N' | 'WAYPOINT_CHASE' | 'SEQUENCE'
  requires: readonly string[]
  attemptAccess: readonly string[]
  unlockReward: readonly string[]
  bonus?: string
  stages: readonly Stage[]
}
export type Campaign = {
  cityId: string
  seed: number
  version: number
  actEnds: readonly number[]
  initial: Flags
  missions: readonly Mission[]
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Invalid campaign ' + field)
}

function id(s: string) {
  return typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9_.-]{0,79}$/.test(s) && !(s in Object.prototype)
}

function ids(list: readonly string[]) {
  return Array.isArray(list) && list.every(id) && new Set(list).size === list.length
}

function fields(value: object, allowed: string) {
  check(value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).every(k => allowed.split(' ').includes(k)), 'fields')
}

function flags(value: Flags) {
  check(value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.entries(value).every(([key, v]) => id(key) && id(v)), 'effects')
}

/** Dialogue may be skipped. Everything else ends on its own events. */
export const steps = (m: Mission) => m.stages.map(({id, events, targets, retry, dialogue}) => ({
  id, events: dialogue ? [...events, 'skip'] : events, ...(targets && {targets}), ...(retry && {retry})}))

export function compileCampaign(input: unknown): Campaign {
  const c = structuredClone(input) as Campaign
  fields(c, 'cityId version seed actEnds initial missions')
  check(id(c.cityId) && Number.isSafeInteger(c.version) && c.version > 0, 'header')
  check(Number.isInteger(c.seed) && c.seed >= 0 && c.seed <= 0xffffffff, 'seed')
  flags(c.initial)
  check(Array.isArray(c.missions) && c.missions.length && ids(c.missions.map(m => m.id)), 'missions')
  check(Array.isArray(c.actEnds) && c.actEnds.at(-1) === c.missions.length &&
    c.actEnds.every((n,i) => Number.isInteger(n) && n > (c.actEnds[i-1] ?? 0)), 'acts')
  const grants = new Set<string>()
  for (const m of c.missions as readonly Mission[]) {
    fields(m, 'id title objective location weatherOverride payoff triggerZone objectiveType requires attemptAccess unlockReward bonus stages')
    check([m.title,m.objective,m.location,m.weatherOverride,m.payoff].every(v => typeof v === 'string' && v.trim()) &&
      id(m.triggerZone) && (m.bonus === undefined || id(m.bonus)) &&
      ['DESTROY_N','WAYPOINT_CHASE','SEQUENCE'].includes(m.objectiveType), m.id)
    check(ids(m.requires) && m.requires.every(v => grants.has(v)), 'unreachable ' + m.id)
    check(ids(m.attemptAccess) && ids(m.unlockReward), 'actions')
    m.unlockReward.forEach(v => grants.add(v))
    check(Array.isArray(m.stages) && m.stages.length && ids(m.stages.map(s => s.id)), 'stages')
    if (m.objectiveType === 'DESTROY_N') check(m.stages.some((s: Stage) => s.targets?.length), 'counter')
    if (m.objectiveType === 'WAYPOINT_CHASE') check(m.stages.some((s: Stage) => s.events.length > 1), 'chase')
    for (const s of m.stages) {
      fields(s, 'id events effects dialogue access targets retry')
      check(ids(s.events) && s.events.length && !s.events.includes('skip'), 'events')
      if (s.access !== undefined) check(ids(s.access), 'access')
      if (s.effects !== undefined) flags(s.effects)
      if (s.targets !== undefined) check(ids(s.targets) && s.targets.length, 'targets')
      if (s.dialogue !== undefined) check(typeof s.dialogue === 'boolean' && !s.targets, 'dialogue')
      const r = s.retry
      if (r !== undefined) {
        fields(r, 'event to max')
        check(id(r.event) && r.event !== 'skip' && r.max <= 32, 'retry')
      }
    }
    try { checkStages(steps(m), '/missions/' + m.id + '/stages') }
    catch (error) { throw new Error('Invalid campaign ' + (error as PackError).at + ': ' + (error as Error).message, {cause: error}) }
  }
  return freeze(c)
}
