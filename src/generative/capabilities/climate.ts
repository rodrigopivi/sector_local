export const channels = ['rain','smoke','fog','blackout','ash','tremor','lightning','overcast'] as const
export type Climate = Record<typeof channels[number],number> & {time: 'day'|'afternoon'|'dusk'|'night'}

export function checkClimate(c: Climate) {
  if (!c || !['day','afternoon','dusk','night'].includes(c.time) ||
      channels.some(k => !Number.isFinite(c[k]) || c[k]<0 || c[k]>1)) throw Error('Invalid climate')
}

// Interruption starts at the current outdoor intensity. Shelter is a local mask.
export function blend(from: Climate, to: Climate, seconds: number): Climate {
  const next = {...from, time: to.time}
  const delta = Number.isFinite(seconds) ? Math.max(0,seconds)*0.5 : 0
  for (const k of channels) next[k] += Math.max(-delta, Math.min(delta,to[k]-from[k]))
  return next
}
