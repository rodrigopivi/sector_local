import { freeze } from 'gen-core'
import type { Campaign } from './graph.ts'

export type Completion = Readonly<{id: string, clean: boolean, evidence: readonly string[], pressure: number}>
export type StoragePort = Pick<Storage, 'getItem' | 'setItem'>

// Migration is opt-in for an explicitly reviewed compatible prefix only.
export type Compatible = {version: number, ids: readonly string[]}
export function checkpoints(c: Campaign, storage?: StoragePort, compatible?: Compatible) {
  const key = 'sector-zone.campaign.v1.' + c.cityId
  let status: 'memory' | 'saved' | 'protected' = storage ? 'saved' : 'memory'
  let completed: readonly Completion[] = Object.freeze([])
  let raw: string | null = null
  try { raw = storage?.getItem(key) ?? null }
  catch { status = 'memory' }
  if (raw !== null) {
    try {
      if (raw.length > 65536) throw Error()
      const data = JSON.parse(raw)
      if (data.cityId !== c.cityId || data.seed !== c.seed || Object.keys(data).length !== 4 ||
          !Array.isArray(data.completed) || data.completed.length > c.missions.length) throw Error()
      const migrating = data.version !== c.version
      if (migrating && (!compatible || compatible.version !== data.version || data.version >= c.version)) throw Error()
      completed = freeze(data.completed.map((entry: Completion, i: number) => {
        const m = c.missions[i]!
        if (Object.keys(entry).length !== 4 || entry.id !== m.id ||
            !Array.isArray(entry.evidence) || entry.evidence.length !== m.stages.length ||
            !m.stages.every((s,j) => s.events.includes(entry.evidence[j]!) ||
              (s.dialogue && entry.evidence[j] === 'skip')) ||
            !Number.isInteger(entry.pressure) || entry.pressure < 0 || entry.pressure > 100 ||
            typeof entry.clean !== 'boolean' || (migrating && entry.id !== compatible?.ids[i])) throw Error()
        return entry
      }))
    } catch { status = 'protected' }
  }
  return {
    get status() { return status },
    get completed() { return completed },
    append(entry: Completion) {
      if (entry.id !== c.missions[completed.length]?.id) throw Error('Out of order completion')
      completed = freeze([...completed, entry])
      if (status !== 'saved') return
      try {
        if (storage!.getItem(key) !== raw) {
          status = 'protected'
          return
        }
        const value = JSON.stringify({cityId: c.cityId, version: c.version, seed: c.seed, completed})
        if (value.length > 65536) throw Error('Checkpoint too large')
        storage!.setItem(key, value)
        raw = value
      } catch { status = 'memory' }
    }
  }
}
