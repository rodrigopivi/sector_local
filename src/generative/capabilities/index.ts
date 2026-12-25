import {freeze} from 'gen-core'
import {type Campaign} from '../mission/graph.ts'
import type {CampaignView} from '../mission/bridge.ts'
import {blend, checkClimate, type Climate} from './climate.ts'

// Only the host registers actions. A profile can restrict their areas and stages.
const requirements: Record<string,string[]> = {
  talk:[], scatter:['missionAim','airRifle'], witness:[], tackle:['sprintTackle'],
  disable:['missionDisable'], recover:[], ring:[], ambush:[], deliver:[], combat:['tacticalPistol'],
  climb:['rooftop'], scope:['sniper'], identify:['sniper'], shoot:['sniper'], search:[],
  tail:[], enter:[], intercept:[], escort:[], extract:[], sneak:[], vault:['vaultBoost'],
  thermal:['thermalScope','fpsAim'], lookouts:['thermalScope','fpsAim'], hijack:[],
  defuse:['defusalKit','fpsAim'], destroy:[], breach:['charges','fpsAim'], rescue:[],
  waves:['fpsAim'], priest:['fpsAim'], carry:[], shockwave:['shockwave'], defend:[], boss:['shockwave'],
}
type Rule = {areas: string[], actions: string[]}
type Profile = {
  cityId: string
  survivalArea: string
  climates: Record<string, Climate>
  bindings: Record<string,{faction: string, stages: Record<string,Rule>}>
}

export function bindProfiles(config: Campaign, input: unknown) {
  const p = structuredClone(input) as Profile
  if (p.cityId !== config.cityId || typeof p.survivalArea !== 'string' || !p.survivalArea.trim() ||
      Object.keys(p.bindings).length !== config.missions.length) throw Error('Invalid city bindings')
  Object.values(p.climates).forEach(checkClimate)
  const grants = new Set<string>()
  for (const m of config.missions) {
    const b = p.bindings[m.id]
    if (typeof b?.faction !== 'string' || !b.faction.trim() || !Object.hasOwn(p.climates,m.weatherOverride) ||
        Object.keys(b.stages).length !== m.stages.length) throw Error('Missing profile '+m.id)
    for (const s of m.stages) {
      const rule = b.stages[s.id]
      const available = new Set([...grants,...m.attemptAccess,...s.access ?? []])
      if (!rule || !Array.isArray(rule.areas) || !rule.areas.length ||
          rule.areas.some(a => typeof a !== 'string' || !a.trim()) ||
          !Array.isArray(rule.actions) || !rule.actions.length ||
          rule.actions.some(a => typeof a !== 'string' || !Object.hasOwn(requirements,a) ||
            !requirements[a]!.every(k => available.has(k)))) throw Error('Invalid ability '+m.id+'/'+s.id)
    }
    m.unlockReward.forEach(k=>grants.add(k))
  }
  return freeze({...p, schedule:config.missions})
}

export type CameraAccess='none'|'shoulder'|'full'|'forced'
type Aim = 'third'|'ots'|'fps'|'scope'|'thermal'
type Input = {
  area: string
  sheltered: boolean
  reducedMotion: boolean
  paused: boolean
  touch: boolean
  cinematic: boolean
  moving: boolean
  lensClearance: number
  aim: Aim
}
type Baseline = {climate: Climate, camera: Aim, distance: number, cursor: boolean}

// A lease lives for one stage. The host provides the current snapshot and area,
// never an area supplied by the requested action. Return null to restore the host.
export function capabilities(profile: ReturnType<typeof bindProfiles>, current: () => CampaignView, baseline: Baseline) {
  checkClimate(baseline.climate)
  if (!Number.isFinite(baseline.distance) || baseline.distance < 0) throw Error('Invalid lens distance')
  const base = structuredClone(baseline)
  let outside = base.climate
  let sandbox: string | undefined
  let survival = false
  let token: object | undefined

  function reset() {
    token = undefined
    outside = base.climate
    sandbox = undefined
    survival = false
  }

  function postgame(weather: string, endless = false) {
    const v = current()
    if (v.cityId !== profile.cityId || !v.postgame || !v.inventory.includes('allClimates') ||
        (endless && !v.inventory.includes('plazaSurvival')) || !Object.hasOwn(profile.climates,weather)) return false
    sandbox = weather
    token = {}
    survival = endless
    return true
  }

  function sample(i: Input, seconds = 0) {
    const v = current()
    if (v.cityId !== profile.cityId || (!v.mission && !(v.postgame && sandbox))) {
      reset()
      return null
    }
    if (v.mission) {
      sandbox = undefined
      survival = false
      token = v.token
    }
    const binding = v.mission && profile.bindings[v.mission.id]
    const rule = v.stage && binding?.stages[v.stage.id]
    if (v.mission && (!rule || !v.token || !Object.hasOwn(profile.climates,v.mission.weatherOverride))) {
      reset()
      return null
    }
    const expected = v.mission && profile.schedule.find(m => m.id === v.mission?.id)
    if (v.mission && (!expected || expected.weatherOverride !== v.mission.weatherOverride ||
        !expected.stages.some(s => s.id === v.stage?.id))) {
      reset()
      return null
    }
    const inArea = rule?.areas.includes(i.area) ?? false
    const endless = survival && i.area === profile.survivalArea
    const actions = inArea ? rule!.actions : endless ? ['survival'] : []
    const canControl = !i.paused && !i.cinematic
    const gear = [...new Set([...v.inventory,...v.temporary])]
    if (actions.some(a => a !== 'survival' && !requirements[a]!.every(k => gear.includes(k)))) {
      reset()
      return null
    }
    const target = profile.climates[v.mission?.weatherOverride ?? sandbox!]!
    if (!i.paused) outside = blend(outside,target,seconds)
    const climate = {...outside}
    if (i.sheltered) climate.rain = 0
    if (i.reducedMotion) climate.tremor = climate.lightning = 0
    const forceFPS = actions.some(a => ['waves','priest','defuse'].includes(a))
    const cameraAccess:CameraAccess = forceFPS ? 'forced' : gear.includes('fpsAim') ? 'full' :
      gear.includes('missionAim') || actions.includes('combat') ? 'shoulder' : 'none'
    const allowed = i.aim === 'third' || i.aim === 'ots' ||
      (i.aim === 'fps' && gear.includes('fpsAim')) ||
      (i.aim === 'scope' && actions.includes('scope')) ||
      (i.aim === 'thermal' && actions.includes('thermal'))
    const aim = forceFPS ? 'fps' : allowed ? i.aim : 'third'
    const first = aim !== 'third' && aim !== 'ots'
    const distance = first || !Number.isFinite(i.lensClearance) ? 0 :
      Math.max(0,Math.min(base.distance,i.lensClearance-0.1))
    return freeze({
      cameraAccess,
      token, climate, gear, actions: canControl ? [...actions] : [],
      faction: endless ? 'demons' : inArea ? binding?.faction : undefined,
      meter: v.mission ? {kind:v.act === 3 ? 'chaos' : 'heat', value:v.pressure} : undefined,
      camera: i.cinematic ? 'cinematic' : aim, distance,
      moving: canControl && i.moving, input: !canControl ? 'none' : i.touch ? 'touch' : 'keyboard',
      cursor: i.paused || i.touch, world: v.world, weather: v.mission?.weatherOverride ?? sandbox,
    })
  }

  function allows(ticket: object, action: string, input: Input) {
    const frame = sample(input)
    return !!frame && !!ticket && frame.token === ticket && frame.actions.includes(action)
  }

  return {sample, allows, postgame, restore: () => { reset(); return structuredClone(base) }}
}

// The host snapshots the complete rig, input, population and environment once.
// It can release the override from any exit path, including a failed apply.
type Service = ReturnType<typeof capabilities>
type Frame = NonNullable<ReturnType<Service['sample']>>
export function attach<T>(service: Service, host: {
  capture(): T
  apply(frame: Frame): void
  restore(snapshot: T): void
}) {
  let saved: {value:T} | undefined
  function release() {
    const previous = saved
    saved = undefined
    service.restore()
    if (previous) host.restore(previous.value)
  }
  function update(input: Input, seconds: number) {
    try {
      const frame = service.sample(input,seconds)
      if (!frame) { release(); return null }
      saved ??= {value:host.capture()}
      host.apply(frame)
      return frame
    } catch (error) {
      release()
      throw error
    }
  }
  return {update, release}
}
