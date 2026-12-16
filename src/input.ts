// Device bindings describe intent only. Story and encounter code decide
// which actions are permitted in a particular Part and location.
export const bindings={
  KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',
  ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump',KeyC:'center',
  KeyE:'interact',KeyH:'hint',KeyF:'flashlight',KeyR:'reload',
  Mouse0:'shoot',Mouse2:'aim',
} as const
export type Action=typeof bindings[keyof typeof bindings]

export function actionState(change:(action:Action,pressed:boolean)=>void){
  const sources=new Map<string,Action>()
  const held=new Set<Action>()
  function press(source:string,action:Action){
    if(sources.has(source))return
    sources.set(source,action)
    if(held.has(action))return
    held.add(action)
    change(action,true)
  }
  function release(source:string){
    const action=sources.get(source)
    if(!action)return
    sources.delete(source)
    for(const other of sources.values())if(other===action)return
    held.delete(action)
    change(action,false)
  }
  function clear(){
    for(const source of sources.keys())release(source)
  }
  return {press,release,clear,down:(action:Action)=>held.has(action)}
}
