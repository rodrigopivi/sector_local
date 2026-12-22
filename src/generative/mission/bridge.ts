import { compileCampaign, freeze } from './graph.ts'
import { checkpoints, type StoragePort, type Compatible } from './checkpoints.ts'

type Run = {
  index: number
  step: number
  token: object
  evidence: string[]
  pressure: number
  clean: boolean
  targets: string[]
  retries: Map<number, number>
}

export function campaign(input: unknown, storage?: StoragePort, compatible?: Compatible) {
  const config = compileCampaign(input)
  const store = checkpoints(config, storage, compatible)
  let run: Run | undefined
  let busy = false

  function pressureAt(index: number) {
    return index === config.actEnds.at(-2)
      ? 0 : store.completed[index-1]?.pressure ?? 0
  }

  function view(active = run) {
    const count = store.completed.length
    const index = active?.index ?? count
    const mission = config.missions[index]
    const stage = active && mission?.stages[active.step]
    // Replay reconstructs the historical world without changing the save.
    const world = {...config.initial}
    const ledger = store.completed.slice(0, index).map(({id, clean}, i) => {
      const m = config.missions[i]!
      for (const s of m.stages) Object.assign(world, s.effects)
      return {id, grants: [...m.unlockReward, ...(clean && m.bonus ? [m.bonus] : [])]}
    })
    if (active && mission) {
      for (const s of mission.stages.slice(0, active.step)) Object.assign(world, s.effects)
    }
    const inventory = [...new Set(ledger.flatMap(e => e.grants))]
    return freeze({
      cityId: config.cityId, seed: config.seed, pressure: active?.pressure ?? pressureAt(index), status: store.status, completed: store.completed,
      next: config.missions[count]?.id, replay: index < count, postgame: !mission,
      act: mission ? config.actEnds.findIndex(n => index < n) + 1 : undefined,
      mission: active ? mission : undefined, stage, token: active?.token,
      targets: [...(active?.targets ?? [])], clean: active?.clean,
      temporary: stage && mission ? [...mission.attemptAccess, ...stage.access ?? []] : [],
      inventory, ledger, world,
    })
  }

  function begin(id: string, prepare?: (candidate: ReturnType<typeof view>) => void) {
    if (busy) return false
    const index = config.missions.findIndex(m => m.id === id)
    if (index < 0 || index > store.completed.length) return false
    const candidate: Run = {index, step: 0, evidence: [], pressure: pressureAt(index), token: {}, clean: true, targets: [], retries: new Map()}
    busy = true
    try {
      // Prepare detached services synchronously. A throw leaves the old attempt intact.
      const snapshot = view(candidate)
      if (!snapshot.mission!.requires.every(k => snapshot.inventory.includes(k))) return false
      if (prepare && prepare(snapshot) !== undefined) throw Error('Expected synchronous preparation')
      run = candidate
      return true
    } finally { busy = false }
  }

  function abort(token: object) {
    if (busy || run?.token !== token || !run) return false
    run = undefined
    return true
  }

  function dispatch(token: object, event: string, target?: string, panic = false) {
    if (busy || !run || run.token !== token) return false
    const m = config.missions[run.index]!
    const stage = m.stages[run.step]!
    const retry = stage.retry
    if (retry && event === retry.event) {
      const used = run.retries.get(run.step) ?? 0
      if (used >= retry.max) return false
      run.retries.set(run.step, used + 1)
      run.step = m.stages.findIndex(s => s.id === retry.to)
      run.evidence.length = run.step
    } else {
      if (!stage.events.includes(event) && !(stage.dialogue && event === 'skip')) return false
      if (stage.targets) {
        if (!target || !stage.targets.includes(target) || run.targets.includes(target)) return false
        run.targets.push(target)
        if (panic) run.clean = false
        if (run.targets.length < stage.targets.length) return true
      }
      run.evidence.push(event)
      run.step++
    }
    if (panic) run.clean = false
    if (run.step === m.stages.length) {
      const finished = run
      run = undefined
      if (finished.index === store.completed.length) store.append({id: m.id, clean: finished.clean, evidence: finished.evidence, pressure: finished.pressure})
    } else {
      run.token = {}
      run.targets = []
    }
    return true
  }

  function response(token: object, pressure: number, witnessed: boolean) {
    if (busy || !run || run.token !== token || !Number.isInteger(pressure) || pressure < 0 || pressure > 100) return false
    run.pressure = pressure
    if (witnessed) run.clean = false
    return true
  }

  return {read: () => view(), begin, dispatch, abort, response}
}

export type CampaignView = ReturnType<ReturnType<typeof campaign>['read']>
