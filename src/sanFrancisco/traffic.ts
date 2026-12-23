import {westExit,base,grade} from '../crossStreets/layout'
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {pedestrians} from '../pedestrians'
import type {Block} from '../traversal'
import {district} from './contracts'
import {opened} from '../jerusalen/mode'
import {trafficStart} from '../jerusalen/layout'
import {openedMarina,openedMoralWest} from '../bolivar/mode'
import {ways} from '../marina/plan'
import {moralEnd,moralLine,street as slope} from '../bolivar/layout'

const roadAt=(x:number,z:number)=>openedMarina&&x<-243?slope(x,z):base(x,z)
type Crowd=Pick<ReturnType<typeof pedestrians>,'crossings'|'people'>
type Point={x:number,z:number}
const half=2.14,width=.98,cruise=4.4
const palette=[0x99352c,0xbfc7cd,0x324c62,0xe3ded2]

/** ENV_83. The car leaves at the last rail of Moral and follows the bends west of Santa Catalina. */
const exit=openedMarina?-376:openedMoralWest?moralEnd:westExit
/** ENV_87. The street goes on down to La Marina. There is no gate there: the car stops at the corner and is only taken away far from the player. */
const away=55
const down=(x:number)=>{
  const p=ways.moral,i=Math.max(1,p.findIndex(q=>q[0]<=x)),a=p[i-1]!,b=p[i]!
  return a[1]+(b[1]-a[1])*Math.min(1,(x-a[0])/(b[0]-a[0]))
}
const laneAt=(x:number,z:number)=>{
  if(!openedMoralWest||x>westExit)return z
  const t=Math.min(1,(westExit-x)/25)
  const line=openedMarina&&x<-243?down(x):moralLine(x)
  return z+(line-1.3-z)*t*t*(3-2*t)
}

// REF_06 way 23994451. X decreases, so the driver's right is north (-Z).
// A single car owns the lane. No wall clock, spawning queue or random stream.
export function moralFlow({crossings,people}:Crowd){
  const c=crossings.list.find(c=>c.id==='moral')
  if(!c || c.traffic?.direction.x!==-1 || c.traffic.direction.z!==0)return
  const {road,conflict}=c
  const z=road.z0+1.8,start=(opened?trafficStart:road.x1)+9,end=openedMarina?exit+half+.3:exit-9
  const box:Block={x:start,z,w:half,d:width,c:1,s:0,top:district.section(z).street+1.55}
  let active=false,held=false,delay=3,index=0,speed=0
  function hold(on:boolean){
    if(on!==held)crossings.hold('moral',on)
    held=on
  }
  function reset(){
    hold(false)
    active=false;delay=3;index=0;speed=0;box.x=start;box.z=z
  }
  function update(dt:number,player:Point|null,reduced=false){
    if(!player){reset();return}
    const t=Math.min(.1,dt)
    if(t<=0)return
    if(!active){
      if(reduced)return
      delay-=t
      if(delay>0)return
      active=true;box.x=start;box.z=z;speed=cruise
    }
    const front=box.x-half,rear=box.x+half
    const entering=front>=conflict.x1
    const playerCrossing=player.x>=conflict.x0-.6 && player.x<=conflict.x1+.6 &&
      player.z>=road.z0-.5 && player.z<=road.z1+.5
    // Don't keep a queue of walkers waiting for a player inspecting the car.
    const ahead=player.x<box.x && Math.abs(player.z-laneAt(player.x,z))<width+.65
    const blocked=playerCrossing || (ahead && player.x>conflict.x1)
    hold(front<conflict.x1+6 && rear>conflict.x0-.6 && !(entering && blocked))
    let room=Infinity
    if(entering && front<conflict.x1+7 && (blocked || crossings.state('moral')?.occupied)){
      room=front-conflict.x1-.8
    }
    // Sweep the nose even on the side arms. The walker's capsule handles
    // approaches from the side and rear between successive vehicle ticks.
    if(ahead)room=Math.min(room,front-player.x-.85)
    for(const p of people){
      if(!p.district || p.gone || p.x>=box.x)continue
      const aside=Math.abs(p.z-laneAt(p.x,z))
      if(aside<width+.48 || (p.pushchair && aside<width+1.32)){
        room=Math.min(room,front-p.x-.85)
      }
    }
    if(openedMarina)room=Math.min(room,front-exit)
    const target=Math.min(cruise,Math.sqrt(2*3*Math.max(0,room-.05)))
    speed=Math.max(0,Math.min(speed+2.3*t,Math.max(speed-4*t,target),room/t))
    box.x-=speed*t
    box.z=laneAt(box.x,z)
    box.top=roadAt(box.x,box.z)+1.55
    if(box.x<=end&&(!openedMarina||Math.hypot(player.x-box.x,player.z-box.z)>away)){
      hold(false);active=false;speed=0
      // The way to Villalba takes longer, so the pauses are shorter.
      delay=(openedMoralWest?[8,15,5,12]:[17,26,13,22])[index%4]!
      index++
    }
  }
  return {update,road,z,get vehicle(){return active?box:undefined},get speed(){return speed},
    get paint(){return palette[index%palette.length]!}}
}

// Build a small local hatchback from transverse body sections. Merge the
// trim and rims, leaving only the painted panels and rolling wheels separate.
function batch(){
  const parts:BufferGeometry[]=[]
  function part(g:BufferGeometry,tint:number){
    if(g.index)g=g.toNonIndexed()
    g.deleteAttribute('uv')
    const rgb=new Float32Array(g.attributes.position!.count*3),color=new Color(tint)
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
    g.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(g)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
    part(new BoxGeometry(w,h,d).translate(x,y,z),tint)
  }
  function finish(){
    const mesh=new Mesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.22}))
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
  return {part,box,finish}
}

function hatchback(){
  const body=batch(),trim=batch(),lamps=batch(),root=new Group()
  const black=0x171a20,silver=0xc6cbd1
  // x, base, top, half-width at the sill and roof
  function shell(target:ReturnType<typeof batch>,tint:number,sections:[number,number,number,number,number][]){
    const points:number[]=[]
    const rings=sections.map(([x,b,h,w,r])=>[
      [x,b,-w*.91],[x,b+.075,-w],[x,h-.055,-r-.035],[x,h,-r],
      [x,h,r],[x,h-.055,r+.035],[x,b+.075,w],[x,b,w*.91],
    ])
    for(let i=0;i<rings.length;i++){
      const ring=rings[i]!,next=rings[i+1]
      for(let k=0;k<8;k++){
        const j=(k+1)%8
        if(next)points.push(...ring[k]!,...ring[j]!,...next[k]!,...ring[j]!,...next[j]!,...next[k]!)
        if(k>0 && k<7){
          if(!i)points.push(...ring[0]!,...ring[j]!,...ring[k]!)
          if(!next)points.push(...ring[0]!,...ring[k]!,...ring[j]!)
        }
      }
    }
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(points,3))
    g.computeVertexNormals()
    target.part(g,tint)
  }
  shell(body,0xffffff,[[-2.12,.26,.66,.74,.68],[-1.96,.2,.77,.85,.76],[-1,.19,.91,.86,.8],
    [1.55,.19,.97,.86,.8],[1.99,.22,.94,.82,.76],[2.1,.27,.81,.75,.68]])
  shell(trim,0x304253,[[-1.06,.82,.95,.8,.74],[-.35,.84,1.46,.81,.65],
    [1.19,.88,1.46,.81,.65],[1.91,.87,1.02,.79,.74]])
  body.box(.43,1.47,0,1.61,.065,1.33,0xffffff)
  trim.box(-2.127,.46,0,.025,.22,1.06,black)
  for(const s of [-1,1]){
    lamps.box(2.11,.68,s*.59,.04,.17,.25,0xf13818)
    lamps.box(1.94,.76,s*.798,.26,.115,.058,0xe72c15)
    lamps.box(-2.105,.625,s*.57,.08,.096,.29,0xfff2c3)
    lamps.box(-1.94,.66,s*.805,.19,.069,.054,0xffdda4)
    trim.box(-2.13,.35,s*.57,.04,.06,.19,0x484952)
    trim.box(.13,.913,s*.82,2.12,.027,.035,silver)
    trim.box(0,.232,s*.852,1.99,.063,.04,black)
    trim.box(0,.276,s*.86,1.97,.014,.026,silver)
    for(const x of [-.87,.32,1.23])trim.box(x,.58,s*.85,.012,.62,.027,0x30252b)
    for(const x of [-1.33,1.36]){
      for(let i=0;i<12;i++){
        const a=(i+.5)*Math.PI/12
        trim.part(new BoxGeometry(.043,.1,.04).rotateZ(a).translate(
          x+.35*Math.cos(a),.32+.35*Math.sin(a),s*.864),0x242125)
      }
    }
    trim.box(s*2.14,.428,0,.012,.14,.43,0xf6eddd)
    trim.box(s*2.11,.305,0,.065,.09,1.33,black)
    trim.box(-.62,1.01,s*.88,.22,.115,.18,black)
    trim.box(.35,1.18,s*.757,.103,.57,.07,black)
    for(const x of [.16,1.25]){
      trim.box(x,.85,s*.85,.17,.036,.042,silver)
      trim.box(x+.14,.55,s*.852,.013,.52,.018,0x353539)
    }
    for(const [x,a] of [[-.71,.94],[1.55,-.94]] as const){
      body.part(new BoxGeometry(.091,.91,.078).rotateZ(-a).rotateX(-s*.28).translate(x,1.2,s*.744),0xffffff)
    }
  }
  const paint=body.finish(),details=trim.finish()
  const lights=lamps.finish()
  const lenses=new Mesh(lights.geometry,new MeshBasicMaterial({vertexColors:true}))
  root.add(paint,details,lenses)
  const wheel=batch()
  for(const s of [-1,1]){
    const disc=(r:number,h:number,d:number,color:number)=>wheel.part(
      new CylinderGeometry(r,r,h,20).rotateX(Math.PI/2).translate(0,0,s*d),color)
    disc(.322,.18,.806,0x111215);disc(.222,.015,.9,silver);disc(.18,.012,.91,black)
    for(let i=0;i<5;i++)wheel.part(new BoxGeometry(.045,.37,.015).rotateZ(i*Math.PI/5).translate(0,0,s*.92),silver)
  }
  const front=wheel.finish(),back=front.clone()
  front.position.set(-1.33,.324,0);back.position.set(1.36,.324,0)
  const shadow=new Mesh(new PlaneGeometry(4.08,1.78),new MeshBasicMaterial({color:0x100e17,transparent:true,opacity:.42,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.017
  root.add(front,back,shadow)
  return {root,paint,front,back}
}

export function moralTraffic(crowd:Crowd){
  const simulation=moralFlow(crowd)
  if(!simulation)return
  const flow=simulation
  const root=new Group(),car=hatchback(),{road,z}=flow
  root.name='Calle Moral'
  car.root.visible=false
  root.add(car.root)
  // Recesses behind the playable rails mask arrivals at the map backdrops.
  const ends=batch()
  for(const s of openedMarina?[1]:[-1,1]){
    const x=s===1?(opened?trafficStart:road.x1):exit,z=laneAt(x,flow.z),y=base(x,z)
    ends.box(x+s*3,y-.09,z,6,.17,4,0x48464a)
    for(const k of [-1,1])ends.box(x+s*3,y+1.4,z+k*1.85,6,2.8,.45,0xbcb0a2)
    ends.box(x+s*3,y+3.55,z,6,1.6,4.2,0xd7ccba)
    for(const k of [-1,1]){
      ends.box(x+s*.1,y+1.38,z+k*1.87,.27,2.76,.54,0xcac0af)
      ends.box(x+s*.08,y+.24,z+k*1.87,.34,.48,.61,0x696562)
      ends.box(x+s*.09,y+2.69,z+k*1.87,.37,.15,.67,0xe3d9cb)
    }
    ends.box(x+s*.09,y+2.85,z,.32,.19,4.37,0xd1c7b6)
    ends.box(x+s*.08,y+4.33,z,.36,.16,4.48,0xdfd4c2)
    ends.box(x+s*5.4,y+1.4,z,.08,2.8,3.6,0x020203)
  }
  root.add(ends.finish())
  function update(dt:number,player:Point|null,reduced:boolean){
    flow.update(dt,player,reduced)
    const b=flow.vehicle
    car.root.visible=!!b
    if(!b)return
    car.root.position.set(b.x,roadAt(b.x,b.z),b.z)
    car.root.rotation.y=Math.atan2(laneAt(b.x-1.35,z)-laneAt(b.x+1.35,z),2.7)
    const lift=openedMarina&&b.x<-243?roadAt(b.x+1.35,laneAt(b.x+1.35,z))-roadAt(b.x-1.35,laneAt(b.x-1.35,z)):grade(b.x+1.35)-grade(b.x-1.35)
    car.root.rotation.z=Math.atan2(lift,2.7)
    car.paint.material.color.setHex(flow.paint)
    car.front.rotation.z=car.back.rotation.z=-b.x/.322
  }
  return {root,update,carModel:car.root,get vehicle(){return flow.vehicle}}
}
