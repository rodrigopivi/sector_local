import type {Camera,Material,Object3D,Scene,WebGPURenderer} from 'three/webgpu'

// Entering a street shows many objects for the first time at once. Three builds
// the material of each during that one frame, which stopped a phone for up to
// three seconds. Build a few per frame instead, let the driver finish them
// aside, and draw each object from the first frame in which it is ready.
type Draw=(object:Object3D,material:Material,scene:Scene,camera:Camera,...rest:unknown[])=>void
type Nodes={delete(item:object):unknown,get(item:object):{nodeBuilderState?:{usedTimes:number}}}
type Insides={
  _handleObjectFunction:Draw,_renderObjectDirect:Draw,_createObjectPipeline:Draw
  _compilationPromises:Promise<void>[]|null,_currentRenderContext:unknown
  _nodes?:Nodes
  _objects:{get(object:Object3D,material:Material,scene:Scene,camera:Camera,lights:unknown,context:unknown,clipping:unknown,pass:unknown):{pipeline?:object|null}}
  backend:{isWebGPUBackend?:boolean,get(pipeline:object):{pipeline?:unknown,programGPU?:unknown,fragmentShader?:unknown}}
}
// Building time allowed in one frame, in ms. The first object always may.
const budget=8
// Frames to wait for a driver that never answers, before drawing at once.
const patience=120

// CORE_42. People who arrive while the game runs, on every device. Each child of
// such a root is one person: body, clothes and what they carry show together.
const arrivals=new Map<Object3D,(()=>void)|undefined>()
/** Let the children of root appear once they are ready. The result ends that when nobody is held back any more. */
export function arrive(root:Object3D){
  arrivals.set(root,undefined)
  return ()=>new Promise<void>(resolve=>arrivals.set(root,()=>{arrivals.delete(root);resolve()}))
}
function newcomer(object:Object3D){
  if(arrivals.size)for(let o=object;o.parent;o=o.parent)if(arrivals.has(o.parent))return o
}

// place names the view being drawn, or is undefined where nothing may be missing.
export function gradualDraws<Place>(renderer:WebGPURenderer,scene:Scene,place:(camera:Camera)=>Place|undefined,now=()=>performance.now()){
  const r=renderer as unknown as Insides,direct=r._renderObjectDirect,create=r._createObjectPipeline
  const drawn=new WeakMap<Camera,WeakSet<Object3D>>(),waited=new WeakMap<object,number>()
  // Objects with a material begun here. Three stops when WebGPU meets one that is not finished.
  const begun=new WeakSet<Object3D>()
  const missing=new Set<Place>()
  const shown=new WeakSet<Object3D>(),whole=new Set<Object3D>(),lacking=new Set<Object3D>()
  let on=false,all=false,spent=0,asked:Promise<void>[]|undefined
  const ready=(pipeline:object|null|undefined)=>{
    if(!pipeline)return false
    const data=r.backend.get(pipeline)
    // WebGL drops its shader handles once a program is linked.
    return !!(r.backend.isWebGPUBackend?data.pipeline:data.programGPU && !data.fragmentShader)
  }
  const draw:Draw=function(this:Insides,object,material,from,camera,...rest){
    if(asked && from===scene){
      const promises=this._compilationPromises
      this._compilationPromises=asked
      try{return this._createObjectPipeline(object,material,from,camera,...rest)}
      finally{this._compilationPromises=promises}
    }
    const at=from===scene?place(camera):undefined
    let known=drawn.get(camera)
    if(!known)drawn.set(camera,known=new WeakSet())
    if(from!==scene || known.has(object))return direct.call(this,object,material,from,camera,...rest)
    const show=()=>{
      known.add(object)
      return direct.call(this,object,material,from,camera,...rest)
    }
    const person=newcomer(object),wait=person || (on && at!==undefined)
    // finishDraws in renderer.ts completes a material that is not finished.
    if(all || !wait && !begun.has(object))return show()
    const [lights,,clipping,pass]=rest
    const item=this._objects.get(object,material,from,camera,lights,this._currentRenderContext,clipping,pass)
    if(!item.pipeline && !wait)return show()
    if(!item.pipeline && spent<budget){
      const start=now(),promises=this._compilationPromises
      this._compilationPromises=[]
      begun.add(object)
      try{this._createObjectPipeline(object,material,from,camera,...rest)}
      finally{
        this._compilationPromises=promises
        spent+=now()-start
      }
    }
    const frames=(waited.get(item)??0)+1
    waited.set(item,frames)
    const done=ready(item.pipeline) || frames>patience
    if(done && (!person || shown.has(person)))return show()
    if(person)(done?whole:lacking).add(person)
    if(at!==undefined)missing.add(at)
  }
  r._handleObjectFunction=r._renderObjectDirect=draw
  // An object that still waits for its turn has no shader text yet. Three r180 fails when its material or shape is disposed then.
  const nodes=r._nodes,forget=nodes?.delete
  if(nodes&&forget)nodes.delete=function(this:Nodes,item){
    if('isRenderObject' in item)this.get(item).nodeBuilderState??={usedTimes:2}
    return forget.call(this,item)
  }
  // Preparing a material can make a picture of another scene, such as the light of the sky for reflections.
  // Three makes it once and keeps it, so it must be drawn, also inside compileAsync.
  r._createObjectPipeline=function(this:Insides,object,material,from,...rest){
    return (from===scene?create:direct).call(this,object,material,from,...rest)
  }
  return {
    /**
     * CORE_49. Ask the driver for every material of the scene that a frame needs, with its shadows, and draw none of it.
     * It works on them side by side. In a frame that draws, each would wait for the one before.
     * Ends when all are ready, or after limit ms. The next frame then finishes the rest itself.
     */
    async prepare(frame:()=>void,limit=30000){
      const promises=asked=[]
      try{frame()}finally{asked=undefined}
      let timer:ReturnType<typeof setTimeout>|undefined
      await Promise.race([Promise.allSettled(promises),new Promise(resolve=>{timer=setTimeout(resolve,limit)})])
      clearTimeout(timer)
      return promises.length
    },
    /** Begin a frame. Without gradual, everything but newcomers is drawn at once. With complete, newcomers too. */
    frame(gradual:boolean,complete=false){
      on=gradual;all=complete;spent=0;missing.clear()
      for(const person of whole)if(!lacking.has(person))shown.add(person)
      const waiting=new Set([...whole,...lacking].map(person=>person.parent))
      whole.clear();lacking.clear()
      for(const [root,end] of arrivals)if(end && !waiting.has(root))end()
    },
    /** The views that still lack an object after this frame. */
    missing:missing as ReadonlySet<Place>,
  }
}

// The plaza restores visibility immediately after submit returns. Even an
// already resolved await before compile would hide the block from Three.
// Prime the first item at spawn. Do not register a city's worth of geometry
// for someone who stays put. Release the rest on the first actual step.
export function streetWarmup(compile:(objects:Object3D[])=>Promise<void>,rest:()=>Promise<void>,allowed:()=>boolean){
  let first=false,waiting=true,release!:()=>void
  const departure=new Promise<void>(resolve=>{release=resolve})
  return {
    get first(){return first},
    get waiting(){return waiting},
    depart(){waiting=false;release()},
    async submit(objects:Object3D[]){
      if(allowed())await compile(objects)
      if(!first){
        first=true
        await departure
      }
      await rest()
    },
  }
}

// Traffic can enter the scene before the first step. Only collection is
// synchronous. Never hold a visibility override while the driver works.
export async function prepareTraffic(car:Object3D,compile:(objects:Object3D[])=>Promise<void>){
  const visible=car.visible
  try{
    car.visible=true
    return compile(car.children)
  }finally{car.visible=visible}
}
