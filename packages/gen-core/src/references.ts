// Which IDs a pack declares, who needs them, and what hangs on what.
import {fail} from './document.ts'

export function references() {
  const index = new Map<string,string>()
  const parents = new Map<string,readonly [string,string]>()
  return {
    /** Each ID once, whatever its kind. */
    declare(id:string,kind:string,at:string) {
      if (index.has(id)) fail('duplicate',at,'ID already declared')
      index.set(id,kind)
    },
    need(id:string,at:string,...kinds:readonly string[]) {
      if (!index.has(id)) fail('missing',at,'Unknown ID')
      if (!kinds.includes(index.get(id)!)) fail('kind',at,'Wrong reference type')
    },
    /** `id` stands on `parent`. */
    hang(id:string,parent:string,at:string) { parents.set(id,[parent,at]) },
    /** Nothing may stand on itself, however long the way. */
    acyclic(ids:Iterable<string>) {
      for (const id of ids) {
        const seen = new Set([id])
        let cursor = id
        while (parents.has(cursor)) {
          const [parent,at] = parents.get(cursor)!
          if (seen.has(parent)) fail('cycle',at,'Recursive reference')
          seen.add(parent)
          cursor=parent
        }
      }
    },
  }
}
