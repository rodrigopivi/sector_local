import {RingGeometry,MeshBasicMaterial,DoubleSide,BoxGeometry,Color,CylinderGeometry,Float32BufferAttribute,Group,MathUtils,Mesh,MeshStandardMaterial,
  Vector3,type BufferGeometry,type PerspectiveCamera} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {HandTarget,Pair} from './riding'

// Local origin at the butt. Bore points down -Z in the character frame.
function model(){
  const parts:BufferGeometry[]=[]
  function add(g:BufferGeometry,color:number,y:number,z:number,x=0){
    const c=new Color(color),rgb=new Float32Array(g.getAttribute('position').count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(g.translate(x,y,-z))
  }
  const wood=0x99512c,steel=0x38414b,rubber=0x191e27,brass=0xdeb16a
  const tube=(r:number,len:number,y:number,z:number,color:number)=>
    add(new CylinderGeometry(r,r,len,12).rotateX(Math.PI/2),color,y,z)
  add(new BoxGeometry(.055,.132,.027),rubber,-.041,0)
  add(new BoxGeometry(.049,.094,.185).rotateX(.11),wood,-.033,.103)
  add(new BoxGeometry(.046,.056,.133).rotateX(.19),wood,-.023,.215)
  add(new BoxGeometry(.041,.11,.05).rotateX(-.36),wood,-.071,.237)
  add(new BoxGeometry(.028,.012,.089),steel,-.068,.299)
  add(new BoxGeometry(.024,.05,.012),steel,-.046,.338)
  add(new BoxGeometry(.012,.033,.011).rotateX(-.27),brass,-.039,.295)
  add(new BoxGeometry(.055,.061,.24),steel,.002,.36)
  add(new BoxGeometry(.058,.056,.244),wood,-.028,.465)
  tube(.017,.536,.019,.731,steel)
  tube(.021,.23,-.018,.644,rubber)
  tube(.019,.04,.019,.988,rubber)
  for(const z of [.33,.45]){
    add(new BoxGeometry(.029,.047,.021),rubber,.05,z)
    tube(.027,.02,.074,z,steel)
  }
  tube(.022,.269,.074,.39,rubber)
  tube(.032,.074,.074,.515,steel)
  tube(.028,.042,.074,.261,steel)
  tube(.022,.005,.074,.239,0x346a78)
  tube(.029,.006,.074,.273,brass)
  add(new CylinderGeometry(.017,.017,.031,12),steel,.102,.386)
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.2})
  const body=new Mesh(mergeGeometries(parts),material)
  for(const g of parts)g.dispose()
  const tip=new Mesh(new CylinderGeometry(.028,.028,.16,12).rotateX(Math.PI/2),material)
  tip.geometry.setAttribute('color',new Float32BufferAttribute(new Float32Array(tip.geometry.getAttribute('position').count*3).fill(.024),3))
  tip.position.set(0,.019,-1.084)
  const root=new Group()
  root.name='M01 · Air rifle'
  root.add(body,tip)
  return {root,tip,dispose(){
    root.removeFromParent()
    body.geometry.dispose()
    tip.geometry.dispose()
    material.dispose()
  }}
}

// Eye relief view of the ocular bell, with an open aperture. The actual
// scene stays visible through the bore and renders only once.
function eyepiece(){
  const parts:BufferGeometry[]=[]
  function add(g:BufferGeometry,tint:number,z:number,x=0,y=0){
    const c=new Color(tint),rgb=new Float32Array(g.getAttribute('position').count*3)
    // Bake the highlights of the machined metal into this camera-local
    // mesh so moving the rifle never needs another light or shadow pass.
    const pos=g.getAttribute('position'),normal=g.getAttribute('normal')
    for(let i=0;i<pos.count;i++){
      const u=(pos.getX(i)+x)/.057,v=(pos.getY(i)+y)/.057
      const sheen=Math.exp(-Math.pow(4*(u+.5*v+.33),2))
      const light=Math.max(.22,.76+.52*v-.26*u+.7*sheen+.25*normal.getY(i))
      c.clone().multiplyScalar(light).toArray(rgb,3*i)
    }
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(g.translate(x,y,-z))
  }
  const rim=(a:number,b:number,z:number,color:number)=>add(new RingGeometry(a,b,128),color,z)
  // Stagger the rings in depth so the inner wall foreshortens with recoil.
  add(new BoxGeometry(.065,.055,.12),0x242731,.3,0,-.085)
  add(new BoxGeometry(.038,.05,.12),0x0d1119,.293,0,-.085)
  for(const s of [-1,1])add(new BoxGeometry(.007,.04,.13),0x835035,.3,s*.031,-.083)
  add(new CylinderGeometry(.018,.018,.022,32).rotateZ(Math.PI/2),0x20232b,.256,.061)
  add(new CylinderGeometry(.019,.019,.021,32),0x20232b,.256,0,.061)
  for(let i=-6;i<=6;i++){
    add(new BoxGeometry(.001,.018,.001),0x50525a,.237,i*.0026,.061)
    add(new BoxGeometry(.018,.001,.001),0x50525a,.237,.061,i*.0026)
  }
  rim(.046,.057,.234,0x141820)
  rim(.056,.057,.233,0x505764)
  rim(.0556,.056,.232,0x7f8892)
  rim(.051,.055,.233,0x353944)
  rim(.05,.051,.232,0xa98a51)
  rim(.045,.05,.231,0x171b21)
  rim(.044,.045,.230,0x606574)
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36
    add(new BoxGeometry(.0015,.003,.001).rotateZ(a),i%6?0x161b22:0xaaa8a1,.232,-Math.sin(a)*.053,Math.cos(a)*.053)
  }
  add(new CylinderGeometry(.044,.046,.032,128,1,true).rotateX(Math.PI/2),0x0a0e15,.246)
  rim(.044,.046,.262,0x42515a)
  for(let i=0;i<6;i++)rim(.044+.0002*i,.0446+.0002*i,.232+.004*i,0x242e3a)
  const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({vertexColors:true,side:DoubleSide,fog:false,toneMapped:false}))
  for(const g of parts)g.dispose()
  mesh.name='M01 · Ocular'
  mesh.visible=false
  return mesh
}

export function airRifle(parent:Group){
  const gun=model()
  parent.add(gun.root)
  const optic=eyepiece()
  parent.parent?.add(optic)
  const hands:Pair<HandTarget>=[
    {at:[0,0,0],pole:[-.48,-1,.2],weight:1},
    {at:[0,0,0],pole:[.86,-.78,.18],weight:1},
  ]
  const point=new Vector3(),dir=new Vector3()
  let raised=0,kick=0,ready=0
  function update(camera:PerspectiveCamera,dt:number,aim:boolean,side:number,quiet:boolean,reduced:boolean,blend=0){
    const root=gun.root
    gun.tip.visible=quiet
    raised=reduced?Number(aim):MathUtils.damp(raised,Number(aim),14,dt)
    kick=reduced?0:kick*Math.exp(-dt*19)
    // The arms take hold of a new rifle in a fifth of a second (ANIM_12).
    ready=reduced?1:Math.min(1,ready+dt/.2)
    const hold=MathUtils.smoothstep(ready,0,1)
    optic.visible=blend>.68
    if(optic.visible){
      optic.scale.setScalar(Math.tan(camera.fov*Math.PI/360)/Math.tan(Math.PI/12))
      optic.position.copy(camera.position)
      optic.quaternion.copy(camera.quaternion)
      optic.translateZ(-.011*(1-blend)+.007*kick)
      optic.translateY(-.07*(1-blend)+.003*kick)
    }
    // Converge the barrel on the reticle rather than aiming parallel to
    // the offset camera. Limit the twist while the feet catch up on turns.
    camera.getWorldDirection(dir)
    const range=dir.y<-.01?MathUtils.clamp((parent.position.y-camera.position.y)/dir.y,3,32):32
    point.copy(camera.position).addScaledVector(dir,range)
    parent.worldToLocal(point)
    root.position.set(side*(.1+.072*raised),1.08+.315*raised+.012*kick,-.18+.112*raised+.037*kick)
    point.sub(root.position)
    const pitch=Math.atan2(point.y,Math.hypot(point.x,point.z))
    const yaw=Math.atan2(-point.x,-point.z)
    root.rotation.set(MathUtils.lerp(-.38,MathUtils.clamp(pitch,-1.22,1.14),raised)+.082*kick,
      MathUtils.lerp(1.05*side,MathUtils.clamp(yaw,-.56,.56),raised),0,'YXZ')
    for(const [i,h] of hands.entries()){
      const trigger=i===(side>0?1:0)
      point.set(0,trigger?-.073:-.057,trigger?-.244:-.445)
        .applyQuaternion(root.quaternion).add(root.position).toArray(h.at)
      h.pole[0]=(trigger?.86:-.48)*side
      h.weight=hold
    }
    return {hands,raised,side,kick,pitch,hold}
  }
  return {...gun,optic,update,fire(){kick=1},dispose(){
    optic.removeFromParent()
    optic.geometry.dispose()
    optic.material.dispose()
    gun.dispose()
  }}
}

/** SL_24. The sounds of the rifle, made here like those of src/ambience.ts. They start after the player's first key or click. */
export function rifleSounds(volume:()=>number){
  let ctx:AudioContext|undefined,noise:AudioBuffer|undefined
  function open(){
    if(ctx||!volume()||typeof AudioContext==='undefined')return ctx
    ctx=new AudioContext()
    noise=ctx.createBuffer(1,12000,24000)
    const s=noise.getChannelData(0)
    for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1
    return ctx
  }
  function puff(after:number,hz:number,q:number,level:number,life:number){
    const c=open()
    if(!c||!volume())return
    const t=c.currentTime+after,source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
    source.buffer=noise!
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
    gain.gain.setValueAtTime(level*volume()/100,t)
    gain.gain.exponentialRampToValueAtTime(.0001,t+life)
    source.connect(filter).connect(gain).connect(c.destination)
    source.start(t);source.stop(t+life)
  }
  return {
    shot(){puff(0,900,.5,1.1,.16);puff(0,3200,.8,.5,.05);puff(.01,150,.9,1.3,.13)},
    /** The barrel is broken, a pellet goes in and the barrel shuts. */
    reload(seconds:number){puff(seconds*.24,2100,5,.5,.05);puff(seconds*.55,4200,7,.22,.03);puff(seconds*.86,1500,4,.7,.06)},
    /** Heard after the sound has come back over the plaza. */
    strike(metres:number,bird:boolean){
      const after=metres/340
      if(bird){puff(after,520,1.2,.75,.09);for(let i=0;i<4;i++)puff(after+.09+i*.07,1300,.9,.22-.04*i,.06)}
      else puff(after,2700,2.5,.35,.05)
    },
    dispose(){void ctx?.close();ctx=undefined},
  }
}
