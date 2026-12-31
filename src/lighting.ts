import {localize,text} from './language'
import { fixtures } from './fixtureLight'
import { leafSun, leafStrength } from './vegetation'
import {
  Color, DataTexture, DirectionalLight, Fog,
  HemisphereLight, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PointLight, PostProcessing, RedFormat, RepeatWrapping, UniformArrayNode, Vector3,
  Vector2, type DepthTexture, type Light, type Object3D, type OrthographicCamera, type PerspectiveCamera, type RenderTarget, type Scene, type WebGPURenderer,
} from 'three/webgpu'
import { cross, float, getShadowMaterial, getViewPosition, ivec2, mix, pass, PCFShadowFilter, positionWorldDirection, sample, texture, textureLoad, uniform, vec2 } from 'three/tsl'
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { bloom } from './bloom'
import { drawFrame, drawnToTheEnd } from './renderer'
import { preferred } from './quality'
import { gradualDraws } from './gradualDraws'
import { life, phoneLife, shadowHold, type Box } from './shadowHold'

const moods=[
  {label:'Amanecer',top:0x528dc6,horizon:0xcadcf1,cloud:.16,sun:0xffdfb8,key:3.4,sky:0xe6f3ff,fill:.89,
    ground:0xffe9d7,fog:0xc0d2e2,far:408,env:.085,ridge:0xe6edfa,nave:0xffedd6,lamp:.65},
  {label:'Tarde',top:0x354763,horizon:0xadc0d3,cloud:.82,sun:0xd8e8ff,key:1.19,sky:0xc9dcff,fill:.8,
    ground:0xbac1d2,fog:0xaabbd0,far:308,env:.048,ridge:0xb0c4de,nave:0xd4d9ed,lamp:1.3},
  {label:'Ocaso',top:0x141539,horizon:0xcc786b,cloud:.47,sun:0xff975d,key:.56,sky:0x9ebaff,fill:.74,
    ground:0x958da3,fog:0x555473,far:290,env:.018,ridge:0x62618e,nave:0xf4dfc4,lamp:3.8},
  {label:'Erupción',top:0x361626,horizon:0xff7023,cloud:.88,sun:0xff905a,key:1.57,sky:0xb6a4cd,fill:.74,
    ground:0xda7852,fog:0xc75b39,far:228,env:.021,ridge:0x963c34,nave:0xf7ceb0,lamp:3.3},
  {label:'Noche',top:0x0b1834,horizon:0x304465,cloud:.25,sun:0xb4cfff,key:.34,sky:0xa1b7de,fill:.71,
    ground:0x968c89,fog:0x2a3851,far:336,env:.017,ridge:0x344667,nave:0xffe9c8,lamp:4.6},
]

// Opening missions have their own light. Keep the preview presets unchanged.
const openingLight={
  'Bright Day':{...moods[0]!,top:0x397eca,horizon:0xcce7fa,cloud:.08,sun:0xfff5dc,key:3.85,fill:1.04,far:470},
  'Sunny Afternoon':{...moods[0]!,top:0x487bb6,horizon:0xf3dcba,cloud:.14,sun:0xffce93,key:3.12,fill:.95,far:425},
  // SL_51. The clouds close over the chase of M02 and it rains. Still day, so that the thief can be seen.
  'Sudden Shower':{...moods[1]!,top:0x465670,horizon:0xb3c0cc,cloud:.92,key:.72,fill:1.12,far:300},
  // SL_40. The blue of the preview at dusk, with enough light to see who watches the street.
  'Dusk / Sunset':{...moods[2]!,top:0x2a2f63,horizon:0xe8926b,sun:0xffa468,key:1.05,fill:.95,ground:0xa79cae,fog:0x7d6f88,far:340},
  // SL_73. The same dusk, over the roofs.
  'Dusk':{...moods[2]!,top:0x2a2f63,horizon:0xe8926b,sun:0xffa468,key:1.05,fill:1.05,ground:0xa79cae,fog:0x7d6f88,far:340},
  // SL_57. The night of the preview, with enough light to see who comes.
  'Night':{...moods[4]!,key:.95,fill:1.55,env:.05},
}
/** Lights that come and go in some seconds, and those that bring rain. */
const gradualLight=new Set(['Dusk / Sunset','Dusk','Sudden Shower','Night']),rainyLight=new Set(['Sudden Shower'])
type Mood=(typeof moods)[number]

// Tileable fractal noise, independent of the fountain's random sequence.
function cloudMap(){
  const size=256, data=new Uint8Array(size*size)
  for(let i=0;i<data.length;i++){
    let value=0
    for(let n=4;n<=128;n*=2){
      const u=i%size*n/size,v=Math.floor(i/size)*n/size
      const x=Math.floor(u),y=Math.floor(v)
      const hash=(a:number,b:number)=>{
        const h=Math.sin(a%n*132.73+b%n*56.21+n)*43758.5
        return h-Math.floor(h)
      }
      const smooth=(t:number)=>t*t*(3-2*t)
      const f=smooth(u-x),g=smooth(v-y)
      const row=(j:number)=>hash(x,j)*(1-f)+hash(x+1,j)*f
      value+=(row(y)*(1-g)+row(y+1)*g)*Math.pow(4/n,.7)
    }
    data[i]=Math.min(255,value*107)
  }
  const map=new DataTexture(data,size,size,RedFormat)
  map.wrapS=map.wrapT=RepeatWrapping
  map.minFilter=map.magFilter=LinearFilter
  map.needsUpdate=true
  return map
}

// Three r180 gives a uniform array new, empty storage whenever a material that
// uses it is built, and fills it only in the next frame. The cascade splits are
// shared, so each new material drew one frame without any shadows. Fill at once.
const arrays=UniformArrayNode.prototype as unknown as {setup(builder:unknown):unknown,update():void}
const setupArray=arrays.setup
arrays.setup=function(builder){
  const result=setupArray.call(this,builder)
  this.update()
  return result
}

/** How much larger a layer gets when the view outgrows it, how much too large it may be for good or for a while, and that while in moving frames. */
export const grid={spare:1.2,tight:1.1,loose:1.4,calm:180}

/** CORE_59. Where the near and the middle layer end, in metres, and how far each layer blends its edges, in points of its map.
 * The near layer holds little more than the player and the shadow at the feet, so that its points are 2 cm wide and not 6. */
export const layers={ends:[13,60],soft:[1.5,1,1]}

// Three r180 creates a new cascade uniform array on every setup. Its node
// ID appears in GLSL, defeating program reuse even for identical materials.
// This sun has one camera and a fixed split count and fade mode. Reuse the
// TSL expression, whose references still read the live splits each render.
export class PlazaShadows extends CSMShadowNode {
  override mode='custom' as const
  override customSplitsCallback=(_layers:number,_near:number,far:number,breaks:number[])=>{
    breaks.push(...layers.ends.map(end=>Math.min(1,end/far)),1)
  }
  private expression: unknown
  /** Points along a side of the near and the middle map. */
  fine=1536
  private sizes:{half:number,need:number,calm:number}[]=[]

  /** CORE_56. Take the size of every layer from the view again, for a new view. */
  refit(){this.sizes=[]}
  // The points of a shadow map lie on the ground like a grid. Three sizes it by the view, which widens with the speed of the
  // bicycle, so the whole grid stretched in every frame and the borders of shadows flickered. Keep a size that has room for the
  // widest ride, until the view has been calm for some seconds and needs clearly less.
  override updateFrustums(){
    super.updateFrustums()
    this.lights.forEach((light,i)=>{
      const camera=(light as unknown as Light).shadow!.camera as OrthographicCamera,need=camera.right,kept=this.sizes[i]
      let half=need
      if(kept){
        kept.calm=Math.abs(need-kept.need)<1e-6*need?kept.calm+1:0
        kept.need=need
        if(need>kept.half*(1+1e-6))kept.half=need*grid.spare
        else if(need<kept.half/grid.loose || kept.calm>=grid.calm&&need<kept.half/grid.tight)kept.half=need
        half=kept.half
      }else this.sizes[i]={half,need,calm:0}
      if(half===need)return
      camera.left=camera.bottom=-half
      camera.right=camera.top=half
      camera.updateProjectionMatrix()
    })
  }

  override setup(builder: Parameters<CSMShadowNode['setup']>[0]) {
    if(this.expression)return this.expression
    const expression=this.expression=super.setup(builder)
    this.lights.forEach((light,i)=>{
      const shadow=(light as unknown as Light).shadow!
      shadow.radius=layers.soft[i]??1
      if(i<2)shadow.mapSize.setScalar(this.fine)
      // Three r180 takes the nearest point of the map, which draws the borders in blocks. The card can blend four at no cost.
      ;(shadow as unknown as {filterNode:unknown}).filterNode=(inputs:{depthTexture:DepthTexture})=>{
        inputs.depthTexture.magFilter=inputs.depthTexture.minFilter=LinearFilter
        // The bundled declaration lists the inputs one by one, but Three hands them over together.
        return (PCFShadowFilter as unknown as (all:unknown)=>unknown)(inputs)
      }
    })
    // Every caster shares one material per layer. Leaves turn its alpha test on
    // and off, and each switch counted as a new version, so that Three compared
    // all casters from scratch in every frame. A plain value counts nothing, and
    // the setting still belongs to the comparison made when a caster is built.
    for(const light of this.lights)Object.defineProperty(getShadowMaterial(light as unknown as Light),'alphaTest',
      {value:0,writable:true,enumerable:true,configurable:true})
    return expression
  }

  // What each layer has to cover for the current view, in light space. The
  // shader blends neighbouring layers a little beyond each split.
  slices():Box[]{
    const {light,camera,frustums,breaks,maxFar}=this as unknown as {light:DirectionalLight,camera:PerspectiveCamera,
      frustums:{vertices:{near:Vector3[],far:Vector3[]}}[],breaks:number[],maxFar:number}
    const toLight=new Matrix4().lookAt(light.position,light.target.position,new Vector3(0,1,0)).invert().multiply(camera.matrixWorld)
    const v=new Vector3()
    return frustums.map(({vertices},i)=>{
      const b:Box={x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity,z0:Infinity,z1:-Infinity}
      for(const p of [...vertices.near,...vertices.far]){
        v.copy(p).applyMatrix4(toLight)
        b.x0=Math.min(b.x0,v.x);b.x1=Math.max(b.x1,v.x)
        b.y0=Math.min(b.y0,v.y);b.y1=Math.max(b.y1,v.y)
        b.z0=Math.min(b.z0,v.z);b.z1=Math.max(b.z1,v.z)
      }
      const edge=i===frustums.length-1?breaks[i-1]??0:breaks[i]!
      const blend=.125*edge*edge*Math.min(maxFar,camera.far)
      b.x0-=blend;b.x1+=blend;b.y0-=blend;b.y1+=blend
      return b
    })
  }
}

/** The normals of getNormalFromDepth in Three r180, with the size of the picture handed over. It asks the
 * card for the size in a way that WebGPU refuses for a picture with several samples per pixel. */
function flatNormals(depth:ReturnType<ReturnType<typeof pass>['getTextureNode']>,target:RenderTarget,camera:PerspectiveCamera){
  const size=uniform(new Vector2(1,1)).onRenderUpdate(function(){this.value.set(target.width,target.height)})
  const back=uniform(camera.projectionMatrixInverse)
  return sample(at=>{
    const p=ivec2(vec2(at).mul(size)).toVar(),near=(x:number,y:number)=>textureLoad(depth.value,p.add(ivec2(x,y))).r.toVar()
    const here=near(0,0),place=(x:number,y:number,d:typeof here)=>getViewPosition(vec2(at).add(vec2(x,y).div(size)),d,back)
    const middle=place(0,0,here).toVar()
    // On each axis take the side that continues the surface, so edges stay sharp.
    const slope=(x:number,y:number)=>{
      const a1=near(-x,-y),b1=near(x,y),bend=(one:typeof here,two:typeof here)=>float(2).mul(one).sub(two).sub(here).abs()
      return bend(a1,near(-2*x,-2*y)).lessThan(bend(b1,near(2*x,2*y)))
        .select(middle.sub(place(-x,-y,a1)),place(x,y,b1).sub(middle))
    }
    // Rows count downwards, so up is minus one.
    return cross(slope(1,0),slope(0,-1)).normalize()
  })
}

export function lightPlaza(renderer:WebGPURenderer,scene:Scene,camera:PerspectiveCamera,
                           reflections:(strength:number,dusk:number)=>void,setRain:(active:boolean,gradual?:boolean)=>Promise<void>,
                           onPhone:()=>boolean=()=>false){
  // CORE_43. Without this, bars thinner than a pixel appear and vanish at every step. Phones and low quality go without,
  // to save memory. It is chosen once, at the start.
  const asked=new URLSearchParams(location.search)
  const smooth=!matchMedia('(pointer: coarse)').matches&&preferred(asked.get('quality'))!=='low'&&asked.get('edges')!=='off'
  const sun=new DirectionalLight(),fill=new HemisphereLight()
  sun.position.set(86,55,56)
  leafSun.value.copy(sun.position).normalize()
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.camera.far=530
  sun.shadow.normalBias=.056
  sun.shadow.bias=-.00013
  const cascades=new PlazaShadows(sun,{cascades:3,maxFar:185,lightMargin:170})
  cascades.fade=true
  if(smooth)cascades.fine=2048
  Object.assign(sun.shadow,{shadowNode:cascades})
  scene.add(sun,fill)
  const facade=[-20,6,32].map(x=>{
    const light=new PointLight(0xffc78a,0,34,2)
    light.position.set(x,5.8,-65)
    scene.add(light)
    return light
  })
  const poolLight=new PointLight(0x4b9dff,0,9,2)
  poolLight.position.set(1.25,1.18,2.64)
  scene.add(poolLight)
  const fog=scene.fog=new Fog(0xffffff,63,330)
  const zenith=uniform(new Color()),haze=uniform(new Color()),cover=uniform(0)
  const ray=positionWorldDirection
  const height=ray.y.max(0)
  const gradient=mix(haze,zenith,height.mul(1.9).clamp().pow(.8))
  const uv=ray.xz.div(height.add(.075)).mul(.089).add(cover.mul(.094))
  const clouds=texture(cloudMap(),uv).r.smoothstep(.25,.79).mul(cover)
  const halo=ray.dot(uniform(new Vector3().copy(sun.position).normalize())).max(0).pow(32)
  scene.backgroundNode=mix(gradient,zenith.mul(.41),clouds).add(haze.mul(halo).mul(cover.oneMinus()))
  const lamps=new Set<MeshStandardMaterial>()
  let ridge:MeshBasicMaterial|undefined,nave:MeshBasicMaterial|undefined
  scene.traverse(obj=>{
    if(!(obj instanceof Mesh))return
    const mat=obj.material
    if(mat instanceof MeshStandardMaterial && mat.emissive.getHex()!==0)lamps.add(mat)
    if(mat instanceof MeshBasicMaterial){
      if(obj.parent?.name==='Nave')nave=mat
      if(obj.name==='Arequipa • Copernicus GLO-30')ridge=mat
    }
  })
  const post=new PostProcessing(renderer)
  const world=pass(scene,camera,{samples:smooth?4:0})
  const color=world.getTextureNode('output')
  // Three r180 reconstructs normals from depth when no normal attachment is supplied. On WebGPU its way
  // of asking for the size fails on a smoothed picture, so then flatNormals does the same sums.
  const depth=world.getTextureNode('depth'),facing=smooth?flatNormals(depth,world.renderTarget,camera):null
  // @ts-expect-error The bundled declaration omits the nullable normal input.
  const occlusion=ao(depth,facing,camera)
  occlusion.resolutionScale=.5
  occlusion.samples.value=8
  occlusion.radius.value=.54
  occlusion.thickness.value=.42
  // Its half-metre reach is lost in the depth steps of a long view, where it draws false grids.
  const close=world.getViewZNode().negate().smoothstep(35,70).oneMinus()
  const shaded=color.mul(mix(1,occlusion.getTextureNode().r,close.mul(.47)))
  post.outputNode=shaded.add(bloom(shaded,.115,.32,1.16))
  const controls=document.createElement('div')
  controls.className='lighting'
  controls.setAttribute('role','group')
  controls.setAttribute('aria-label','Iluminación')
  document.body.append(controls)
  let current=0,from=0,target=0,elapsed=0
  // Night is an independent preview. Blend directly to it without passing
  // through eruption, including when a transition is interrupted.
  let night=0,nightFrom=0,dayPhase=0,dayFrom=0
  const buttons=moods.map(({label},i)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.setAttribute('aria-pressed',String(i===0))
    b.onclick=()=>{
      weather.hidden=i===0
      if(i===0)void toggleRain(false)
      dayFrom=night===1&&i!==4?i:dayPhase
      nightFrom=night
      from=current
      target=i
      elapsed=0
      buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){
        night=target===4?1:0
        if(target!==4)dayPhase=target
        current=target
        apply()
        render()
      }
    }
    controls.append(b)
    return b
  })
  const weather=document.createElement('button')
  weather.className='weather'
  localize(en=>{
    weather.textContent=en?'Rain':'Lluvia'
    if(weather.title)weather.title=text('No se pudo cargar la lluvia','Rain could not load')
    controls.setAttribute('aria-label',en?'Lighting':'Iluminación')
    buttons.forEach((b,i)=>b.textContent=en?['Dawn','Afternoon','Sunset','Eruption','Night'][i]!:moods[i]!.label)
  })
  weather.setAttribute('aria-pressed','false')
  weather.hidden=true
  // A return to dawn cancels an in-flight first load, even if another
  // lighting preset is selected before the dynamic import resolves.
  let request=0,rainRequested=false
  async function toggleRain(active:boolean,soft=!mission&&!weather.hidden){
    rainRequested=active
    const id=++request
    weather.disabled=true
    try{
      await setRain(active, soft && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      if(id!==request)return
      weather.setAttribute('aria-pressed',String(active))
      render()
    }catch(error){
      if(id!==request)return
      rainRequested=false
      await setRain(false)
      weather.setAttribute('aria-pressed','false')
      weather.title=text('No se pudo cargar la lluvia','Rain could not load')
      console.warn(error)
    }finally{
      if(id===request)weather.disabled=false
    }
  }
  weather.onclick=()=>void toggleRain(weather.getAttribute('aria-pressed')!=='true')
  document.body.append(weather)
  // SL_51. The buttons of the light and the rain are tools, not part of the game: they show only after this key.
  // On the development server the debug menu takes the key and brings them along.
  addEventListener('keydown',e=>{
    if(e.code!=='Backquote'&&e.key!=='`'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    e.preventDefault()
    // The mouse is free again to choose from the menu.
    if(document.body.classList.toggle('weather-menu')&&document.pointerLockElement)document.exitPointerLock()
  })
  let mission: keyof typeof openingLight|undefined
  function opening(name:string){
    if(name!=='Bright Day'&&name!=='Sunny Afternoon'&&name!=='Sudden Shower'&&name!=='Dusk / Sunset'&&name!=='Dusk'&&name!=='Night')throw Error('Unknown opening light')
    const rain=rainRequested
    const slow=gradualLight.has(name),wet=rainyLight.has(name)
    if(slow)fade()
    mission=name
    controls.dataset.opening=name
    controls.inert=weather.inert=true
    void toggleRain(wet,wet)
    function release(){
      if(slow)fade()
      mission=undefined
      delete controls.dataset.opening
      controls.inert=weather.inert=false
      try{apply()}finally{if(rain||wet)void toggleRain(rain,wet||undefined)}
    }
    try{apply()}catch(error){release();throw error}
    return release
  }
  const other=new Color()
  // SL_40. The day ends, and comes back, in some seconds. It never jumps.
  const DUSK=4
  let before:Mood|undefined,passed=0
  const colours=new Set(['top','horizon','sun','sky','ground','fog','ridge','nave'])
  function melt(a:Mood,b:Mood,k:number){
    if(k<=0)return a
    if(k>=1)return b
    return Object.fromEntries(Object.entries(a).map(([key,x])=>{
      const y=b[key as keyof Mood]
      return [key,typeof x!=='number'||typeof y!=='number'?x:colours.has(key)?new Color(x).lerp(new Color(y),k).getHex():x+(y-x)*k]
    })) as unknown as Mood
  }
  /** The light of now, from the phase of the day or the mission. */
  function light(){
    const i=Math.floor(dayPhase)
    const own=mission?openingLight[mission]:melt(melt(moods[i]!,moods[i+1]??moods[i]!,dayPhase-i),moods[4]!,night)
    const t=passed/DUSK
    return before?melt(before,own,t*t*(3-2*t)):own
  }
  function fade(){const now=light();before=now;passed=0}
  let localFar=fog.far
  function apply(){
    const phase=dayPhase
    const i=Math.floor(phase),f=phase-i
    const override=before?light():mission&&openingLight[mission]
    const a=override??moods[i]!,b=override??moods[i+1]??a,n=override??moods[4]!
    const blend=(x:number,y:number,z:number)=> (x+(y-x)*f)*(1-night)+night*z
    const tint=(c:Color,x:number,y:number,z:number)=>c.setHex(x).lerp(other.setHex(y),f).lerp(other.setHex(z),night)
    tint(zenith.value,a.top,b.top,n.top)
    tint(haze.value,a.horizon,b.horizon,n.horizon)
    cover.value=blend(a.cloud,b.cloud,n.cloud)
    tint(sun.color,a.sun,b.sun,n.sun)
    sun.intensity=blend(a.key,b.key,n.key)
    leafStrength.value=sun.intensity/3.4
    tint(fill.color,a.sky,b.sky,n.sky)
    tint(fill.groundColor,a.ground,b.ground,n.ground)
    fill.intensity=blend(a.fill,b.fill,n.fill)
    tint(fog.color,a.fog,b.fog,n.fog)
    localFar=blend(a.far,b.far,n.far)
    scene.environmentIntensity=blend(a.env,b.env,n.env)
    const power=blend(a.lamp,b.lamp,n.lamp)
    fixtures.value=Math.max(0,(power-.65)/3.95)
    const fountainLight=mission?0:(1-night)*Math.max(0,1-Math.abs(2-phase))+night
    poolLight.intensity=fountainLight*26
    reflections(scene.environmentIntensity/moods[0]!.env,fountainLight)
    if(nave)tint(nave.color,a.nave,b.nave,n.nave)
    if(ridge)tint(ridge.color,a.ridge,b.ridge,n.ridge)
    for(const mat of lamps)mat.emissiveIntensity=power
    for(const light of facade)light.intensity=fixtures.value*192
    controls.dataset.phase=current.toFixed(4)
  }
  apply()
  function advance(dt:number){
    if(before){
      passed+=Math.min(.1,dt)
      if(passed>=DUSK)before=undefined
      apply()
    }
    if(mission)return
    if(current===target && night===(target===4?1:0) && (target===4||dayPhase===target))return
    elapsed+=Math.min(.1,dt)
    const t=Math.min(1,elapsed/(1.5*Math.max(1,Math.abs(target-from))))
    const eased=t*t*(3-2*t)
    current=t===1?target:from+(target-from)*eased
    const goal=target===4?1:0
    night=t===1?goal:nightFrom+(goal-nightFrom)*eased
    if(target!==4)dayPhase=t===1?target:dayFrom+(target-dayFrom)*eased
    apply()
  }
  // Three caches WebGPU pipelines before they resolve. If a prepared
  // character enters the scene mid-compile, keep the last complete frame
  // until every pass settles, even if one fails. Input remains live.
  let pending:Object3D|undefined,settled:Promise<unknown>|undefined
  async function waitForPipeline(object:Object3D,passes:Promise<void>[]){
    pending=object
    try{
      const results=await (settled=Promise.allSettled(passes)) as PromiseSettledResult<void>[]
      for(const result of results)if(result.status==='rejected')throw result.reason
    }
    finally{
      pending=undefined
      if(object.parent)render(true)
    }
  }
  let redo=false,walked=false,prepared=false
  const hold=shadowHold()
  // Only on phones, and only once the first view of the walk is complete.
  const gradual=gradualDraws<number>(renderer,scene,from=>{
    if(from===camera)return -1
    const i=cascades.lights.findIndex(light=>light.shadow?.camera===from)
    return i<0?undefined:i
  })
  const toSun=new Matrix4().lookAt(sun.position,sun.target.position,new Vector3(0,1,0)).invert()
  // 'moving' is an ordinary step of the camera. true asks for everything anew.
  function render(change:boolean|'moving'=false){
    if(prepared&&!pending?.parent)paint(change)
  }
  function paint(change:boolean|'moving'){
    // A failed frame may have left a shadow map half drawn.
    if(redo)change=true
    const phone=onPhone()
    if(change===true){hold.reset();cascades.refit()}
    const cameraChanged=!!change
    // Blend the longer vista in along the east approach only.
    const {x,z}=camera.position
    const corridor=Math.min(1,Math.max(0,(-z-72)/36),Math.max(0,(Math.abs(x)-40)/17))
    fog.far=localFar+(640-localFar)*corridor
    if(cameraChanged)camera.updateMatrixWorld()
    if(cascades.camera && (cameraChanged || !hold.rested(cascades.lights.length))){
      cascades.updateFrustums()
      const boxes=cascades.slices(),draw=hold.pick(cameraChanged,boxes,phone?phoneLife:life)
      // r180 positions cascade lights after the scene matrix pass. Sync both
      // matrices before caching so a new view never uses the previous view's shadows.
      ;(cascades as unknown as {updateBefore():void}).updateBefore()
      for(const i of draw){
        const light=cascades.lights[i]!
        light.updateMatrixWorld()
        light.target.updateMatrixWorld()
        if(!light.shadow)continue
        light.shadow.needsUpdate=true
        const {right:half,far}=light.shadow.camera as OrthographicCamera
        const at=light.position.clone().applyMatrix4(toSun)
        // The far layer can be deeper than its map. Allow it some drift.
        hold.drawn(i,{x:at.x,y:at.y,half,top:at.z,depth:Math.max(far,at.z-boxes[i]!.z0+40)})
      }
    }
    gradual.frame(phone&&walked&&change!==true,change===true)
    walked||=change==='moving'
    redo=true
    drawFrame(renderer,camera,()=>post.render())
    redo=false
    for(const i of gradual.missing)if(i>=0)hold.forget(i)
    // Animated water does not cast shadows. Reuse the static maps between camera moves.
    for(const light of cascades.lights)if(light.shadow)light.shadow.autoUpdate=false
  }
  // CORE_49. On a first visit the driver knows none of the materials. Until they are ready nothing is drawn, and the loading card stays.
  // The first round also sets up the shadow cameras. Only the next ones see everything that casts a shadow.
  // Tells how long it took, in ms.
  async function prepare(onSubmitted?:()=>void){
    const start=performance.now()
    try{
      for(let i=0,asked=1;asked&&i<4;i++)asked=await gradual.prepare(()=>paint(true))
      await settled
    }catch(error){console.warn('Preparación de la primera imagen',error)}
    prepared=true
    // Some drivers end their work only when something is drawn. The player waits behind the card until that is done.
    render(true)
    const complete=drawnToTheEnd(renderer)
    onSubmitted?.()
    await complete
    return performance.now()-start
  }
  return {opening,prepare,render,advance,target:world.renderTarget,cascades,waitForPipeline}
}
