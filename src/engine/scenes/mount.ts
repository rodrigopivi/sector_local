import {SceneSession,type Preparation} from 'gen-core'

/** A scene in use, and the only way to give it back. */
export interface Mounted<T> {
  readonly scene:T
  /** Safe to repeat. Resolves when everything the scene owned is released. */
  dispose():Promise<void>
}

/**
 * Builds one scene that owns what it creates. `build` registers every undo with
 * `scope.defer` right after creating the thing, and passes `scope.signal` to its
 * listeners. The signal ends with the scene, not with the building.
 * If `build` fails, or `parent` aborts meanwhile, everything is undone before this rejects.
 * Later the scene lives until `dispose`, or until `parent` aborts.
 */
export async function mount<T>(build:(scope:Preparation)=>T|Promise<T>,parent?:AbortSignal):Promise<Mounted<T>> {
  const session=new SceneSession<{scene?:T}>()
  const dispose=()=>session.dispose()
  const box:{scene?:T}={}
  const ticket=await session.prepare(box,[async(draft,scope)=>{
    parent?.throwIfAborted()
    parent?.addEventListener('abort',()=>void dispose(),{once:true,signal:scope.signal})
    draft.scene=await build(scope)
  }])
  // Only the parent can end it between the last pass and this line.
  if(!ticket.activate())throw parent?.reason
  return {scene:box.scene as T,dispose}
}
