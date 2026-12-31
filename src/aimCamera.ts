import {MathUtils,Vector3,type PerspectiveCamera} from 'three/webgpu'
import type {Block} from './traversal'
import {clearance} from './generative/city/clearance'

import type {CameraAccess as Access} from './generative/capabilities'

/** SL_24. A telescopic sight: vertical field in degrees at both ends of its zoom, and the height of the ground it looks at. `gain` is how fast the wheel moves it, and `steps` in how many the key comes closest. */
export type Scope={wide:number,narrow:number,ground:number,gain?:number,steps?:number}
export type View='third'|'ots'|'fps'
export const aimDefaults={
  eye:1.55,offset:.53,boom:1.75,otsFov:49,fpsFov:72,
  minZoom:1,maxZoom:2.2,sensitivity:.72,response:15,
}

// Compose over the normal follow pose every frame. The original boom and
// pitch keep tracking obstructions so releasing aim never recalls a stale pose.
export function aimCamera(camera:PerspectiveCamera,blocks:Block[],options:Partial<typeof aimDefaults>={}){
  const cfg={...aimDefaults,...options}
  let access:Access='none',selected:View='third',held=false,side=1,zoom=1
  let weight=0,first=0,offset=1,fov=65,baseFov=65,baseNear=.18
  const focus=new Vector3()
  let equipped=false,latched=false,aimHeld=false,blend=0
  let scope:Scope|undefined,power=1,swayX=0,swayY=0
  const half=(degrees:number)=>Math.tan(degrees*Math.PI/360)
  /** With a scope the rifle comes up from any view. */
  const ready=()=>equipped&&(!!scope||selected==='ots')
  function aiming(){return ready()&&(latched||aimHeld)}
  function release(){latched=aimHeld=false}
  function mode():View{
    if(access==='forced')return 'fps'
    return (held||aiming())&&selected==='third'?'ots':selected
  }
  function lens(degrees:number,near:number){
    if(camera.fov===degrees&&camera.near===near)return
    camera.fov=degrees
    camera.near=near
    camera.updateProjectionMatrix()
  }
  function allow(value:Access,rifle=false,telescope?:Scope){
    scope=telescope
    power=1
    swayX=swayY=0
    equipped=rifle&&value!=='none'&&value!=='forced'
    release()
    blend=0
    if(weight)lens(baseFov,baseNear)
    access=value
    selected='third'
    held=false
    weight=first=0
    offset=side=zoom=1
  }
  function cycle(){
    if(access==='none'||access==='forced')return
    held=false
    release()
    selected=selected==='third'?'ots':selected==='ots'&&access==='full'?'fps':'third'
  }
  function apply(feet:{x:number,y:number,z:number},yaw:number,pitch:number,dt:number,reduced:boolean){
    const view=mode()
    if(!weight&&view==='third')return false
    if(!weight){
      baseFov=fov=camera.fov
      baseNear=camera.near
      first=Number(view==='fps')
    }
    function ease(a:number,b:number){
      const n=reduced?b:MathUtils.damp(a,b,cfg.response,dt)
      return Math.abs(n-b)<.001?b:n
    }
    blend=ease(blend,Number(aiming()))
    weight=ease(weight,Number(view!=='third'))
    if(!weight){lens(baseFov,baseNear);return false}
    if(view!=='third')first=ease(first,Number(view==='fps'))
    offset=ease(offset,side)
    const normal=MathUtils.lerp(cfg.otsFov,cfg.fpsFov,first)
    const target=2*Math.atan(Math.tan(normal*Math.PI/360)/zoom)*180/Math.PI
    fov=ease(fov,view==='third'?baseFov:aiming()?scope?Math.atan(half(scope.wide)/power)*360/Math.PI:Math.min(30,target):target)
    lens(fov,.06)
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const back=cfg.boom*Math.cos(pitch)*(1-first),right=cfg.offset*offset*(1-first)
    const p=camera.position
    const dx=MathUtils.lerp(p.x-feet.x,s*back+c*right,weight)
    const dz=MathUtils.lerp(p.z-feet.z,c*back-s*right,weight)
    const y=feet.y+cfg.eye
    const dy=MathUtils.lerp(p.y-y,MathUtils.clamp(-cfg.boom*Math.sin(pitch),-1.15,.47)*(1-first),weight)
    const length=Math.hypot(dx,dz)
    // Sweep the entire blended diagonal, including the lateral shoulder swap.
    const ratio=length>1e-6?clearance(feet,dx/length,dz/length,length,y+Math.min(0,dy),blocks)/length:0
    p.set(feet.x+dx*ratio,y+dy*ratio,feet.z+dz*ratio)
    camera.rotation.set(MathUtils.lerp(camera.rotation.x,pitch,weight),yaw,0,'YXZ')
    if(blend){
      // Use the unobstructed shoulder ray as the reference. Converge the
      // moving eye on its paving intersection instead of shifting the hit.
      camera.getWorldDirection(focus)
      const depth=focus.y<-.001?MathUtils.clamp(((scope?.ground??feet.y)-p.y)/focus.y,.25,scope?150:40):scope?150:40
      focus.multiplyScalar(depth).add(p)
      p.set(MathUtils.lerp(p.x,feet.x,blend),MathUtils.lerp(p.y,y,blend),MathUtils.lerp(p.z,feet.z,blend))
      camera.lookAt(focus)
      if(swayX||swayY){camera.rotateY(swayX*blend);camera.rotateX(swayY*blend)}
    }
    return length*ratio*(1-blend)<.52
  }
  return {allow,cycle,apply,get mode(){return mode()},get access(){return access},
    get side(){return side},get magnification(){return scope&&aiming()?power:zoom},
    get closest(){return !!scope&&power>half(scope.wide)/half(scope.narrow)*.95},get transitioning(){return weight>0},
    get equipped(){return equipped},get aiming(){return aiming()},get blend(){return blend},
    toggleAim(){if(ready())latched=!latched},
    /** Unsteady hands and recoil, in radians to the left and up. */
    sway(x:number,y:number){swayX=x;swayY=y},
    get scoped(){return !!scope&&equipped},
    release,
    get sensitivity(){return mode()==='third'?1:scope&&aiming()?.95*half(fov)/half(65):cfg.sensitivity/(aiming()?Math.max(1.65,zoom):zoom)},
    hold(on:boolean){
      aimHeld=on&&ready()
      held=on&&access!=='none'&&!equipped
    },
    swap(){if(mode()==='ots'&&!aiming())side=-side},
    toggleZoom(){
      if(aiming()){if(scope){const most=half(scope.wide)/half(scope.narrow);power=power>most*.95?1:Math.min(most,power*most**(1/(scope.steps??1)))}return}
      zoom=zoom>1?1:Math.min(2,cfg.maxZoom)
    },
    zoom(pixels:number){
      if(scope&&aiming()){power=MathUtils.clamp(power*Math.exp(-pixels*.0015*(scope.gain??1)),1,half(scope.wide)/half(scope.narrow));return true}
      if(mode()==='third'||aiming())return false
      zoom=MathUtils.clamp(zoom*Math.exp(-pixels*.0015),cfg.minZoom,cfg.maxZoom)
      return true
    }}
}
