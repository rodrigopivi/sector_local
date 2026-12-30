import {BoxGeometry,BufferGeometry,Color,CylinderGeometry,Float32BufferAttribute,Group,MathUtils,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,Vector3,type PerspectiveCamera,type Scene} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {HandTarget,Pair} from '../../../riding'
import {STACK,floorAt,parked,stacks,type Point} from './rules'

/** Boxes and lofts of one colour each, in one mesh. */
function batch(){
  const parts:BufferGeometry[]=[]
  function part(g:BufferGeometry,tint:number){
    const flat=g.index?g.toNonIndexed():g,c=new Color(tint),rgb=new Float32Array(flat.getAttribute('position').count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    flat.deleteAttribute('uv')
    flat.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(flat)
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number)=>part(new BoxGeometry(w,h,d).translate(x,y,z),tint)
  /** x, base, top, half the width at the sill and at the top. */
  function shell(tint:number,sections:[number,number,number,number,number][]){
    const p:number[]=[],rings=sections.map(([x,b,h,w,r])=>[[x,b,-w*.93],[x,b+.08,-w],[x,h-.07,-r-.03],[x,h,-r],[x,h,r],[x,h-.07,r+.03],[x,b+.08,w],[x,b,w*.93]])
    rings.forEach((ring,i)=>{
      const next=rings[i+1]
      for(let k=0;k<8;k++){
        const j=(k+1)%8
        if(next)p.push(...ring[k]!,...ring[j]!,...next[k]!,...ring[j]!,...next[j]!,...next[k]!)
        if(k>0&&k<7){if(!i)p.push(...ring[0]!,...ring[j]!,...ring[k]!);if(!next)p.push(...ring[0]!,...ring[k]!,...ring[j]!)}
      }
    })
    const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3))
    g.computeVertexNormals()
    part(g,tint)
  }
  return {part,box,shell,geometry(){const g=mergeGeometries(parts);for(const q of parts)q.dispose();return g}}
}

/** A tall van without any brand. Its front is −X. `lit` are its lamps, which burn evenly and never blink. */
export function van(paint:number,lit:boolean){
  const body=batch(),lamps=batch(),root=new Group(),black=0x0d0f12,steel=0x565c63
  body.shell(paint,[[-2.42,.42,.98,.84,.78],[-2.28,.34,1.08,.93,.84],[-1.25,.32,1.2,.96,.88],[2.2,.32,1.16,.96,.88],[2.42,.4,1.1,.9,.84]])
  body.shell(0x10161c,[[-1.32,1.1,1.19,.88,.82],[-.72,1.12,1.82,.88,.72],[2.12,1.12,1.82,.88,.74],[2.36,1.08,1.2,.86,.8]])
  body.box(.72,1.855,0,2.9,.075,1.46,paint)
  body.box(-2.43,.72,0,.05,.26,1.1,black);body.box(-2.4,.42,0,.14,.17,1.76,black);body.box(2.4,.42,0,.14,.17,1.76,black)
  for(const s of [-1,1]){
    for(const [x,a] of [[-1.0,.72],[2.24,-.32]] as const)body.part(new BoxGeometry(.1,.84,.07).rotateZ(-a).rotateX(-s*.14).translate(x,1.46,s*.83),paint)
    for(const x of [.22,1.3])body.part(new BoxGeometry(.09,.72,.05).rotateX(-s*.17).translate(x,1.47,s*.82),paint)
    for(const x of [.2,1.32]){body.box(x,.8,s*.965,.012,.7,.02,black);body.box(x-.16,1.0,s*.97,.18,.035,.03,steel)}
    body.box(.45,.36,s*.97,2.2,.09,.06,black)
    body.box(-.82,1.2,s*1.0,.18,.15,.14,black)
    body.box(.75,1.93,s*.6,2.3,.035,.04,steel)
    for(const x of [-1.55,1.55]){
      body.part(new CylinderGeometry(.45,.45,.05,20).rotateX(Math.PI/2).translate(x,.42,s*.945),black)
      body.part(new CylinderGeometry(.38,.38,.2,20).rotateX(Math.PI/2).translate(x,.38,s*.87),0x15171a)
      body.part(new CylinderGeometry(.22,.22,.02,14).rotateX(Math.PI/2).translate(x,.38,s*.975),steel)
    }
    lamps.box(-2.41,.83,s*.68,.07,.15,.28,lit?0xffe9bd:0x8d8f8c)
    lamps.box(2.41,.9,s*.8,.06,.26,.1,lit?0xb8261a:0x5b1712)
  }
  const skin=new MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.25}),glass=new MeshBasicMaterial({vertexColors:true})
  const mesh=new Mesh(body.geometry(),skin),lights=new Mesh(lamps.geometry(),glass)
  mesh.castShadow=mesh.receiveShadow=true
  const dark=new Mesh(new PlaneGeometry(4.9,2),new MeshBasicMaterial({color:0x07080c,transparent:true,opacity:.45,depthWrite:false}))
  dark.rotation.x=-Math.PI/2;dark.position.y=.02
  root.add(mesh,lights,dark)
  root.name='Camioneta'
  return {root,dispose(){root.removeFromParent();for(const m of [mesh,lights,dark]){m.geometry.dispose();m.material.dispose()}}}
}

/** Crates of the market as high as a person, and the van by the wall. */
export function street(scene:Pick<Scene,'add'>,ground:(p:Point)=>number|undefined){
  const b=batch(),wood=[0x8f6236,0xa9743f,0x7c522c],high=STACK.top/4
  for(const [i,s] of stacks.entries()){
    const y=floorAt(ground,s)
    for(let level=0;level<4;level++)for(const side of [-1,1]){
      const x=side*STACK.w/2,lean=((i*7+level*3+side)%5-2)*.008,tint=wood[(i+level+(side+1)/2)%3]!
      const put=(g:BufferGeometry,color:number)=>b.part(g.translate(x+lean,level*high+high/2,0).rotateY(s.yaw).translate(s.x,y,s.z),color)
      put(new BoxGeometry(STACK.w-.05,high-.05,STACK.d*2-.06),0x3b2817)
      for(const k of [-1,0,1])for(const f of [-1,1]){
        put(new BoxGeometry(STACK.w-.02,.125,.03).translate(0,k*.155,f*(STACK.d-.02)),tint)
        put(new BoxGeometry(.03,.125,STACK.d*2-.04).translate(f*(STACK.w/2-.02),k*.155,0),tint)
      }
      for(const f of [-1,1])for(const g of [-1,1])put(new BoxGeometry(.06,high-.02,.05).translate(f*(STACK.w/2-.03),0,g*(STACK.d-.005)),0x6d4524)
    }
  }
  const mesh=new Mesh(b.geometry(),new MeshStandardMaterial({vertexColors:true,roughness:.88}))
  mesh.name='Cajas';mesh.castShadow=mesh.receiveShadow=true
  const car=van(0xb9b4a6,false)
  car.root.position.set(parked.x,floorAt(ground,parked),parked.z);car.root.rotation.y=parked.yaw
  scene.add(mesh);scene.add(car.root)
  return {dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();car.dispose()}}
}

/** A plain pistol. Its origin is the grip and its barrel points along −Z. */
export function pistols(){
  const b=batch(),steel=0x24282d,grip=0x111316
  b.box(0,.062,-.075,.027,.036,.19,steel);b.box(0,.034,-.07,.024,.026,.16,0x33383e)
  b.part(new BoxGeometry(.028,.11,.045).rotateX(-.2).translate(0,-.025,.008),grip)
  b.box(0,.008,-.052,.01,.008,.05,steel);b.box(0,.022,-.076,.01,.03,.007,steel)
  b.box(0,.084,.012,.016,.008,.008,0x8d9299);b.box(0,.084,-.163,.005,.009,.008,0xd8d2c2)
  const geometry=b.geometry(),material=new MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.45})
  return {
    make(){const m=new Mesh(geometry,material);m.name='Pistola';m.castShadow=true;return m},
    /** In the fist of the right forearm of somebody of the crowd, which hangs along −Y. */
    hand(m:Mesh,reach:number){m.position.set(0,-reach,-.02);m.rotation.set(-Math.PI/2,0,0);return m},
    dispose(){geometry.dispose();material.dispose()},
  }
}

/** The pistol of the player, in both hands, along the line of the sight. */
export function held(parent:Group,gun:Mesh){
  parent.add(gun)
  const hands:Pair<HandTarget>=[{at:[0,0,0],pole:[-.7,-1,.15],weight:1},{at:[0,0,0],pole:[.7,-1,.2],weight:1}]
  const point=new Vector3(),dir=new Vector3()
  let kick=0,ready=0,low=0
  return {
    fire(){kick=1},
    /** `down` while it is loaded or a wall is right ahead. */
    update(camera:PerspectiveCamera,dt:number,side:number,down:boolean,reduced:boolean){
      kick=reduced?0:kick*Math.exp(-dt*16)
      ready=reduced?1:Math.min(1,ready+dt/.3)
      low=reduced?Number(down):MathUtils.damp(low,Number(down),12,dt)
      camera.getWorldDirection(dir)
      point.copy(camera.position).addScaledVector(dir,18)
      parent.worldToLocal(point)
      gun.position.set(side*.11,1.4-.24*low+.02*kick,-.53+.16*low+.05*kick)
      point.sub(gun.position)
      const pitch=Math.atan2(point.y,Math.hypot(point.x,point.z)),yaw=MathUtils.clamp(Math.atan2(-point.x,-point.z),-.6,.6)
      gun.rotation.set(MathUtils.clamp(pitch,-1,1)-.55*low+.16*kick,yaw,0,'YXZ')
      for(const [i,h] of hands.entries()){
        const trigger=i===(side>0?1:0)
        point.set(trigger?0:-side*.03,trigger?-.02:-.035,trigger?.03:.012).applyQuaternion(gun.quaternion).add(gun.position).toArray(h.at)
        h.weight=MathUtils.smoothstep(ready,0,1)
      }
      return {hands,raised:.55*(1-low),side:side*.35,kick,pitch,hold:MathUtils.smoothstep(ready,0,1)}
    },
    dispose(){gun.removeFromParent()},
  }
}

/** Thin pale lines that show where a shot went. They fade in a tenth of a second and light nothing. */
export function streaks(scene:Pick<Scene,'add'>){
  const geometry=new BoxGeometry(.014,.014,1),list=Array.from({length:10},()=>{
    const m=new Mesh(geometry,new MeshBasicMaterial({color:0xbfb6a0,transparent:true,opacity:0,depthWrite:false}))
    m.visible=false;m.name='Disparo';scene.add(m)
    return {m,left:0}
  })
  let next=0
  return {
    show(a:Point,b:Point){
      const s=list[next=(next+1)%list.length]!,l=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
      s.m.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);s.m.lookAt(b.x,b.y,b.z);s.m.scale.z=l;s.left=.12;s.m.visible=true
    },
    update(dt:number){for(const s of list)if(s.m.visible){s.left-=dt;s.m.material.opacity=Math.max(0,s.left/.12)*.38;s.m.visible=s.left>0}},
    dispose(){for(const s of list){s.m.removeFromParent();s.m.material.dispose()}geometry.dispose()},
  }
}

/** Shots, engines and what a shot strikes, all made here. */
export function noises(volume:()=>number){
  let ctx:AudioContext|undefined,noise:AudioBuffer|undefined
  function open(){
    if(ctx||!volume()||typeof AudioContext==='undefined')return ctx
    ctx=new AudioContext();noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const s=noise.getChannelData(0)
    for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1
    return ctx
  }
  function burst(type:BiquadFilterType,from:number,to:number,q:number,level:number,life:number,after=0){
    const c=open()
    if(!c||!volume())return
    const t=c.currentTime+after,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
    s.buffer=noise!;s.loop=true;f.type=type;f.Q.value=q
    f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+life)
    g.gain.setValueAtTime(level*volume()/100,t);g.gain.exponentialRampToValueAtTime(.0001,t+life)
    s.connect(f).connect(g).connect(c.destination);s.start(t,Math.random()*.5);s.stop(t+life)
  }
  return {
    shot(metres:number){const l=1/(1+metres*.09);burst('lowpass',3400,190,.6,.8*l,.2);burst('bandpass',1500,500,.7,.4*l,.07);burst('lowpass',700,160,.6,.22*l,.55,.05)},
    strike(metres:number){burst('bandpass',2900,1700,3,.25/(1+metres*.08),.06,.02)},
    hurt(){burst('lowpass',420,90,.8,.75,.16)},
    empty(){burst('bandpass',2600,2300,6,.3,.03)},
    reload(){burst('bandpass',1900,1500,5,.35,.05,.18);burst('bandpass',2500,1900,6,.4,.05,.95);burst('bandpass',1500,1100,5,.4,.06,1.15)},
    engine(seconds:number){burst('lowpass',150,85,2,.8,seconds);burst('bandpass',900,2100,5,.16,.55,seconds*.72)},
    dispose(){void ctx?.close();ctx=undefined},
  }
}
