import type {Camera,Material,Object3D,Scene,WebGPURenderer} from 'three/webgpu'

// Entering a street shows many objects for the first time at once. Three builds
// the material of each during that one frame, which stopped a phone for up to
// three seconds. Build a few per frame instead, let the driver finish them
// aside, and draw each object from the first frame in which it is ready.
type Draw=(object:Object3D,material:Material,scene:Scene,camera:Camera,...rest:unknown[])=>void
type Insides={
  _handleObjectFunction:Draw,_renderObjectDirect:Draw,_createObjectPipeline:Draw
  _compilationPromises:Promise<void>[]|null,_currentRenderContext:unknown
  _objects:{get(object:Object3D,material:Material,scene:Scene,camera:Camera,lights:unknown,context:unknown,clipping:unknown,pass:unknown):{pipeline?:object|null}}
  backend:{isWebGPUBackend?:boolean,get(pipeline:object):{pipeline?:unknown,programGPU?:unknown,fragmentShader?:unknown}}
}
// Building time allowed in one frame, in ms. The first object always may.
const budget=8
// Frames to wait for a driver that never answers, before drawing at once.
const patience=120

// place names the view being drawn, or is undefined where nothing may be missing.
export function gradualDraws<Place>(renderer:WebGPURenderer,scene:Scene,place:(camera:Camera)=>Place|undefined,now=()=>performance.now()){
  const r=renderer as unknown as Insides,direct=r._renderObjectDirect
  const drawn=new WeakMap<Camera,WeakSet<Object3D>>(),waited=new WeakMap<object,number>()
  const missing=new Set<Place>()
  let on=false,spent=0
  const ready=(pipeline:object|null|undefined)=>{
    if(!pipeline)return false
    const data=r.backend.get(pipeline)
    // WebGL drops its shader handles once a program is linked.
    return !!(r.backend.isWebGPUBackend?data.pipeline:data.programGPU && !data.fragmentShader)
  }
  const draw:Draw=function(this:Insides,object,material,from,camera,...rest){
    const at=from===scene?place(camera):undefined
    if(at===undefined)return direct.call(this,object,material,from,camera,...rest)
    let known=drawn.get(camera)
    if(!known)drawn.set(camera,known=new WeakSet())
    if(!on || known.has(object)){
      known.add(object)
      return direct.call(this,object,material,from,camera,...rest)
    }
    const [lights,,clipping,pass]=rest
    const item=this._objects.get(object,material,from,camera,lights,this._currentRenderContext,clipping,pass)
    if(!item.pipeline && spent<budget){
      const start=now(),promises=this._compilationPromises
      this._compilationPromises=[]
      try{this._createObjectPipeline(object,material,from,camera,...rest)}
      finally{
        this._compilationPromises=promises
        spent+=now()-start
      }
    }
    const frames=(waited.get(item)??0)+1
    waited.set(item,frames)
    if(ready(item.pipeline) || frames>patience){
      known.add(object)
      return direct.call(this,object,material,from,camera,...rest)
    }
    missing.add(at)
  }
  r._handleObjectFunction=r._renderObjectDirect=draw
  return {
    /** Begin a frame. Without gradual, everything in view is drawn at once. */
    frame(gradual:boolean){on=gradual;spent=0;missing.clear()},
    /** The views that still lack an object after this frame. */
    missing:missing as ReadonlySet<Place>,
  }
}
