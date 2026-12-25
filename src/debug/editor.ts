// ENG_12. Select a parked bicycle in the picture, move, turn and change it, undo, and take the result out as a patch.
import {Box3,BufferAttribute,BufferGeometry,Group,LineBasicMaterial,LineSegments,Matrix4,Mesh,Raycaster,Vector2,Vector3,type Camera,type Object3D,type Scene} from 'three/webgpu'
import {TransformControls} from 'three/addons/controls/TransformControls.js'
import {PackError,fail,pointer} from 'gen-core'
import {mount,type Mounted} from '../engine/scenes/mount'
import {groundSampler,type Block} from '../traversal'
import {parkedBicyclesMesh,showParked} from '../vehicles/bicycleModel'
import {parkedBicycles,parkedBlock,type ParkedBicycle} from '../vehicles/parking'
import {colliderEdges} from './colliders'
import {check,edited,history,readPatch,set,writePatch,type Edits,type Fields} from './edits'
import type {WalkHook} from './hooks'
import {EDIT_REASONS} from './labels'

export interface EditorContext{
  readonly scene:Scene,readonly camera:Camera,readonly dev:WalkHook
  readonly blocks:()=>readonly Block[]
  /** Collision boxes have moved. */
  readonly moved:()=>void
  readonly say:(text:string)=>void
  /** The editor went on or off. */
  readonly turned:()=>void
}
export type Editor=ReturnType<typeof createEditor>
/** Height of the box that can be clicked, in metres. */
const TALL=1.1
const box=new Box3(),size=parkedBlock({...parkedBicycles[0]!,x:0,z:0,yaw:0})
box.set(new Vector3(-size.w,0,-size.d),new Vector3(size.w,TALL,size.d))

export function createEditor({scene,camera,dev,blocks,moved,say,turned}:EditorContext){
  const past=history(),ground=groundSampler()
  const panel=document.createElement('fieldset')
  panel.className='editor'
  panel.hidden=true
  panel.innerHTML=`<legend>Bicicletas</legend>
    <strong></strong>
    <div><button data-mode="translate">Mover</button><button data-mode="rotate">Girar</button><button data-edit="undo">Deshacer</button><button data-edit="redo">Rehacer</button></div>
    <div class="fields">
      <label>x <input type="number" step="0.05" name="x"></label><label>z <input type="number" step="0.05" name="z"></label>
      <label>giro ° <input type="number" step="1" name="yaw"></label><label>manubrio <input type="number" step="0.05" name="steer"></label>
      <label>cuadro <select name="frame"><option value="diamond">diamante</option><option value="step">bajo</option></select></label>
      <label>canasta <select name="basket"><option value="">ninguna</option><option value="wicker">mimbre</option><option value="wire">alambre</option></select></label>
      <label>pintura <input type="color" name="paint"></label>
    </div>
    <textarea rows="5" spellcheck="false" aria-label="Parche"></textarea>
    <button data-edit="load">Cargar</button><button data-edit="save">Descargar</button>`
  // Covers the picture while the menu is open, so that the game never sees these clicks.
  const stage=document.createElement('div')
  stage.className='aqp-debug-stage'
  const title=panel.querySelector('strong')!,text=panel.querySelector('textarea')!
  const field=(name:string)=>panel.querySelector<HTMLInputElement|HTMLSelectElement>(`[name="${name}"]`)!
  const button=(name:string)=>panel.querySelector<HTMLButtonElement>(`[data-edit="${name}"]`)!

  let live:{draw(edits:Edits):void,select(id?:string):void,mode(name:'translate'|'rotate'):void,follow():void,show(on:boolean):void}|undefined
  let mounted:Mounted<unknown>|undefined,turn=Promise.resolve(),selected:string|undefined,open=false

  const away=(id:string)=>dev.ride.state?.bike===id||dev.ride.moved.some(b=>b.id===id)
  /** Takes a new state if it is allowed. Otherwise everything stays and the menu says why. */
  function attempt(make:()=>Edits){
    try{
      const next=make()
      check(next)
      for(const id of Object.keys(next))if(away(id))fail('away',pointer('changes',id),'Not in its place')
      past.push(next)
      say('')
      return true
    }catch(error){
      if(!(error instanceof PackError))throw error
      say(`${error.at.split('/')[2]??'Parche'}: ${EDIT_REASONS[error.code]??error.message}`)
      return false
    }finally{refresh()}
  }
  const change=(fields:Partial<Fields>)=>!!live&&!!selected&&attempt(()=>set(past.now,selected!,fields))
  function step(way:'undo'|'redo'){past[way]();say('');refresh()}
  function select(id?:string){
    if(id&&!parkedBicycles.some(b=>b.id===id))throw new RangeError('Unknown bicycle '+id)
    if(id&&away(id)){say(`${id}: ${EDIT_REASONS.away}`);id=undefined}
    selected=id
    refresh()
    return selected
  }
  function refresh(){
    live?.draw(past.now)
    live?.select(selected)
    title.textContent=selected??'Haz clic en una bicicleta estacionada.'
    const b=selected?edited(selected,past.now):undefined
    for(const name of ['x','z','yaw','steer','frame','basket','paint'] as const){
      const input=field(name),v=b?.[name]
      input.disabled=!b||b.stand==='lamp'&&(name==='x'||name==='z'||name==='yaw')
      input.value=v===undefined||v===null?'':name==='paint'?'#'+v.toString(16).padStart(6,'0'):name==='yaw'?String(Math.round(+v*18000/Math.PI)/100):String(v)
    }
    button('undo').disabled=!past.canUndo
    button('redo').disabled=!past.canRedo
    text.value=writePatch(past.now)
  }
  function save(){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([writePatch(past.now)],{type:'application/json'}))
    link.download='parked-bicycles.patch.json'
    link.click()
    URL.revokeObjectURL(link.href)
  }
  panel.addEventListener('change',e=>{
    const input=e.target as HTMLInputElement,v=input.value
    if(input===text as unknown||!input.name)return
    change({[input.name]:input.name==='paint'?parseInt(v.slice(1),16):input.name==='basket'?v||null:input.name==='frame'?v:v===''?NaN:input.name==='yaw'?+v*Math.PI/180:+v})
  })
  panel.addEventListener('click',e=>{
    const {mode,edit}=(e.target as HTMLElement).dataset
    if(mode)live?.mode(mode as 'translate'|'rotate')
    if(edit==='undo'||edit==='redo')step(edit)
    if(edit==='load')attempt(()=>readPatch(text.value))
    if(edit==='save')save()
  })

  /** Everything the editor adds to the scene, with its undo. */
  const build=(scope:Parameters<Parameters<typeof mount>[0]>[0])=>{
    document.body.append(stage)
    scope.defer(()=>stage.remove())
    const shown=new Map<string,{mesh:Mesh,style:string}>(),held=new Map<string,Block>()
    let list=blocks()
    // The box around the selected bicycle carries the handles.
    const frame=new Group(),lines=new BufferGeometry(),ink=new LineBasicMaterial({color:0x7dff9a,depthTest:false,fog:false,transparent:true})
    lines.setAttribute('position',new BufferAttribute(colliderEdges([{...size,top:TALL}]),3))
    const outline=new LineSegments(lines,ink)
    outline.renderOrder=11
    frame.rotation.order='YXZ'
    frame.visible=false
    frame.add(outline)
    const controls=new TransformControls(camera,stage),handles=controls.getHelper()
    scene.add(frame,handles)
    scope.defer(()=>{controls.detach();controls.dispose();lines.dispose();ink.dispose();frame.removeFromParent();handles.removeFromParent()})

    const home=(id:string)=>{
      let found:Mesh|undefined
      scene.traverse(o=>{if((o.userData as {ranges?:Map<string,unknown>}).ranges?.has?.(id))found??=o as Mesh})
      return found
    }
    function put(o:Object3D,b:ParkedBicycle){
      o.position.set(b.x,ground(b)??.055,b.z)
      o.rotation.y=b.yaw
    }
    function remove(id:string){
      const old=shown.get(id)
      old?.mesh.removeFromParent()
      old?.mesh.geometry.dispose()
      shown.delete(id)
    }
    /** Show exactly these edits, from whatever is shown now. */
    function draw(edits:Edits){
      for(const id of [...shown.keys()])if(!edits[id]){
        remove(id)
        showParked(home(id)!,id,true)
        const b=held.get(id)
        if(b)Object.assign(b,parkedBlock(edited(id,{})))
        if(held.delete(id))moved()
      }
      for(const id of Object.keys(edits)){
        const b=edited(id,edits),{x,z,yaw,...rest}=b,style=JSON.stringify(rest)
        if(shown.get(id)?.style!==style){
          const own=home(id)!
          remove(id)
          // The same builder as in the game, for one bicycle that stands at the origin.
          const mesh=parkedBicyclesMesh([{...b,x:0,z:0,yaw:0}],()=>0,own.material as never)
          delete mesh.userData.ranges
          mesh.name='Editada '+id
          showParked(own,id,false)
          scene.add(mesh)
          shown.set(id,{mesh,style})
        }
        put(shown.get(id)!.mesh,b)
      }
      collide(edits)
      // Shadows are kept while the camera stands still.
      scene.traverse(o=>{const s=(o as {shadow?:{needsUpdate:boolean}}).shadow;if(s)s.needsUpdate=true})
    }
    /** The game holds one box for each bicycle for as long as a walk lasts. Move it, and every reader follows. */
    function collide(edits:Edits){
      let found=false
      for(const id of Object.keys(edits)){
        const at=parkedBlock(edited(id,{})),b=held.get(id)??list.find(b=>b.x===at.x&&b.z===at.z&&b.w===at.w)
        if(!b)continue
        held.set(id,b)
        Object.assign(b,parkedBlock(edited(id,edits)))
        found=true
      }
      if(found)moved()
    }
    scope.defer(()=>draw({}))

    const pose=()=>({x:frame.position.x,z:frame.position.z,yaw:frame.rotation.y})
    controls.addEventListener('objectChange',()=>{
      if(!selected)return
      const next=set(past.now,selected,pose())
      draw(next)
      frame.position.y=ground(frame.position)??frame.position.y
      let fine=true
      try{check(next)}catch{fine=false}
      ink.color.set(fine?0x7dff9a:0xff3355)
    })
    controls.addEventListener('mouseUp',()=>{ink.color.set(0x7dff9a);change(pose())})
    const ray=new Raycaster(),at=new Vector2(),hit=new Vector3(),local=new Matrix4()
    stage.addEventListener('pointerdown',e=>{
      if(controls.dragging||e.button!==0)return
      const r=stage.getBoundingClientRect()
      ray.setFromCamera(at.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera)
      let best:string|undefined,near=40
      for(const {id} of parkedBicycles){
        const b=edited(id,past.now)
        local.makeRotationY(b.yaw).setPosition(b.x,ground(b)??.055,b.z)
        const point=ray.ray.clone().applyMatrix4(local.clone().invert()).intersectBox(box,hit)
        const distance=point?point.applyMatrix4(local).distanceTo(ray.ray.origin):Infinity
        if(distance<near){near=distance;best=id}
      }
      select(best)
    },{signal:scope.signal})
    for(const type of ['pointerdown','mousedown','click','dblclick','touchstart'])stage.addEventListener(type,e=>e.stopPropagation(),{signal:scope.signal})

    function mode(name:'translate'|'rotate'){
      controls.setMode(name)
      controls.showX=controls.showZ=name==='translate'
      controls.showY=name==='rotate'
      for(const b of panel.querySelectorAll<HTMLElement>('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===name))
    }
    mode('translate')
    function show(on:boolean){
      if(!on&&controls.dragging){controls.reset();controls.pointerUp(null as never)}
      stage.hidden=!on
      frame.visible=on&&!!selected
      if(on&&selected&&edited(selected,{}).stand!=='lamp')controls.attach(frame)
      else controls.detach()
    }
    return live={draw,mode,show,
      select(id){
        if(id)put(frame,edited(id,past.now))
        show(open)
      },
      // A new walk brings new boxes, and upstairs those of the ground are put away.
      follow(){
        if(list!==blocks()){list=blocks();held.clear()}
        if(held.size<Object.keys(past.now).length)collide(past.now)
      },
    }
  }

  return {
    panel,select,change,
    undo:()=>step('undo'),redo:()=>step('redo'),
    load:(patch:string)=>!!live&&attempt(()=>readPatch(patch)),
    get patch(){return writePatch(past.now)},
    get selected(){return selected},
    get on(){return !!live},
    /** Turning it off shows the placements as defined. The edits wait for the next time. */
    set(on:boolean){
      return turn=turn.then(async()=>{
        if(on===!!mounted)return
        if(on)mounted=await mount(build)
        else{
          live=undefined
          selected=undefined
          await mounted!.dispose()
          mounted=undefined
        }
        panel.hidden=!on
        if(on)panel.scrollIntoView({block:'nearest'})
        refresh()
        turned()
      })
    },
    /** The menu opened or closed. Handles are only there with the menu. */
    show(on:boolean){open=on;live?.show(on)},
    /** Is this an event for the picture? */
    owns:(target:EventTarget|null)=>target===stage,
    follow(){live?.follow()},
  }
}
