import type { StorageLike } from '../progression'

/** Web Storage stand-in kept in memory, so debug jumps never touch player checkpoints. */
export function memoryStorage():StorageLike & {readonly size:number}{
  const map=new Map<string,string>()
  return {
    getItem:key=>map.get(key)??null,
    setItem:(key,value)=>{map.set(key,String(value))},
    removeItem:key=>{map.delete(key)},
    get size(){return map.size},
  }
}
