// The player four ways: as the game does it now, with only the turn onto the
// bicycle eased, with soft seams alone (carry.mjs), and through the graph.
// All play the game's own motions.
import {createServer} from 'vite'
import {createCarry,STEP} from './carry.mjs'
import {createGraph} from './graph.mjs'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/ENG_09/cache-'+process.pid,logLevel:'error'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
export const T=await server.ssrLoadModule('three/webgpu')
const {protagonist,twoBone}=await load('protagonist'),{airRifle}=await load('airRifle'),{createRideControl}=await load('rideControl'),{parkedBicycles}=await load('vehicles/parking'),{groundSampler}=await load('footPlant'),{BODY}=await load('riding')
await server.close()
export const ground=groundSampler()
export const BIKE=parkedBicycles.find(b=>b.plaza==='main'&&b.stand==='kickstand')
export const JOINTS=['root','hips','chest','head',...['L','R'].flatMap(s=>['thigh','knee','shin','foot','arm','elbow'].map(n=>n+s))]

export const PLAYER={
  start:'foot',
  states:{foot:{play:'foot'},ride:{play:'ride'},struck:{play:'struck'}},
  moves:[
    {from:'foot',to:'struck',when:'hit',seconds:.12},
    {from:'struck',to:'foot',when:'recovered',seconds:.3},
    {from:'foot',to:'ride',when:'riding',seconds:.3},
    {from:'ride',to:'foot',when:'!riding',seconds:.25},
  ],
  layers:[{name:'hold',when:'armed',seconds:.25,add:{chest:['lean','twist','tilt'],head:['nod','look','cock']}}],
  last:['hands','feet'],
}
const STRUCK=.55
/** An invented blow, only to have a motion that cuts into others: the trunk goes back, the arms go up. */
function struck(joint,t){
  const k=Math.sin(Math.PI*Math.min(1,t/STRUCK))
  joint.hips.position.y-=.05*k;joint.chest.rotation.x+=.45*k;joint.head.rotation.x-=.2*k
  for(const s of ['L','R']){joint['arm'+s].rotation.x-=.6*k;joint['elbow'+s].rotation.x+=.9*k}
}
const v=new T.Vector3(),w=new T.Vector3(),pole=new T.Vector3(),m=new T.Matrix4(),turn=new T.Quaternion(),up=new T.Quaternion(),SOLE=[.07,-.1,-.17]
/** Lift a shoe that would go into the ground, and bend its leg to reach. */
function shoes(joint){
  joint.root.updateMatrixWorld(true)
  for(const s of ['L','R']){
    const thigh=joint['thigh'+s],shin=joint['shin'+s],foot=joint['foot'+s]
    let sunk=0
    for(const z of SOLE){foot.localToWorld(v.set(0,-.099,z));sunk=Math.max(sunk,(ground(v)??-1e3)-v.y)}
    if(sunk<.001)continue
    foot.getWorldQuaternion(turn);foot.getWorldPosition(v);v.y+=sunk
    m.copy(joint.hips.matrixWorld).invert();v.applyMatrix4(m).sub(thigh.position)
    pole.set(0,0,-1).applyQuaternion(thigh.quaternion)
    const bend=twoBone(v,BODY.thigh,BODY.shin,pole,-1,thigh.quaternion)
    shin.rotation.set(-bend,0,0);joint['knee'+s].rotation.set(-bend/2,0,0)
    shin.updateWorldMatrix(true,false);foot.quaternion.copy(shin.getWorldQuaternion(up).invert()).multiply(turn)
  }
}
export function createPlayer(way,{at,yaw=0,reduced=false}){
  const scene=new T.Scene(),actor=protagonist(),{hips,chest,head,limbs}=actor.joints,ride=createRideControl(scene)
  const joint=Object.fromEntries([['root',actor.root],['hips',hips],['chest',chest],['head',head],...['L','R'].flatMap((s,i)=>['thigh','knee','shin','foot','arm','elbow'].map(n=>[n+s,limbs[i][n]]))]),list=JOINTS.map(n=>joint[n])
  scene.add(actor.root);ride.attach([])
  const read=p=>{list.forEach((b,i)=>{b.position.toArray(p,i*STEP);b.quaternion.toArray(p,i*STEP+3)});return p}
  const write=p=>list.forEach((b,i)=>{b.position.fromArray(p,i*STEP);b.quaternion.fromArray(p,i*STEP+3)})
  const h={actor,joint,list,ride,feet:{x:at.x,y:ground(at),z:at.z},yaw,speed:0,want:0,rifle:null,aim:false,side:1,camera:new T.PerspectiveCamera(),hitAt:-1,time:0}
  // The two motions of the game, as walk.ts runs them.
  const foot=dt=>{
    h.speed+=Math.max(-16*dt,Math.min(16*dt,h.want-h.speed));const d=h.speed*dt;h.feet.x-=Math.sin(h.yaw)*d;h.feet.z-=Math.cos(h.yaw)*d;h.feet.y=ground(h.feet)??h.feet.y
    actor.root.position.set(h.feet.x,h.feet.y,h.feet.z);actor.pose(dt,h.speed,false,reduced,h.speed||h.aim?h.yaw:undefined)
  }
  let controls={drive:0,brake:0,steer:0}
  const pedal=dt=>{
    const out=ride.step(dt,controls,actor,reduced)
    if(out?.feet)Object.assign(h.feet,out.feet)
    else if(out?.off){Object.assign(h.feet,out.off);h.yaw=out.off.yaw;actor.root.position.set(h.feet.x,h.feet.y,h.feet.z);actor.pose(dt,0,false,reduced)}
  }
  const brace=dt=>{
    const {camera:c}=h,sin=Math.sin(h.yaw),cos=Math.cos(h.yaw)
    c.position.set(h.feet.x+1.75*sin+.53*h.side*cos,h.feet.y+1.7,h.feet.z+1.75*cos-.53*h.side*sin);c.rotation.set(-.1,h.yaw,0,'YXZ');c.updateMatrixWorld()
    actor.root.updateMatrixWorld(true)
    return h.rifle.update(c,dt,h.aim,h.side,true,reduced)
  }
  h.mount=()=>ride.mount(h.feet,actor);h.pedal=c=>{controls=c};h.off=()=>{const o=ride.forceOff();Object.assign(h.feet,o);h.yaw=o.yaw}
  h.arm=()=>{h.rifle=airRifle(actor.root)};h.disarm=()=>{h.rifle.dispose();h.rifle=null}
  h.hit=()=>{h.hitAt=h.time}
  // Some motions leave a joint as they found it, so they must find what they left and not the blend.
  const own=new Float64Array(JOINTS.length*STEP);let mixed=false
  const keep=()=>read(own),back=()=>{if(mixed)write(own)}
  const pose=new Float64Array(JOINTS.length*STEP),struckNow=()=>h.hitAt>=0&&h.time-h.hitAt<STRUCK
  let step
  if(way==='game'){
    // Today the game has no motion for a blow. Here it is played without any seam.
    step=dt=>{if(ride.riding)pedal(dt);else{foot(dt);if(struckNow())struck(joint,h.time-h.hitAt);else if(h.rifle)actor.brace(brace(dt))}}
  }else if(way==='turned'){
    // The game as it is, with the first turn eased over the same 0.25 s as the first place. It turns
    // about the body: the root is at the bicycle, 0.7 m away, and turning that swings the rider round it.
    let gap=0,t=1
    const mount=h.mount;h.mount=()=>{const from=actor.root.rotation.y,ok=mount();gap=from-BIKE.yaw;gap-=2*Math.PI*Math.round(gap/2/Math.PI);t=0;return ok}
    step=dt=>{if(!ride.riding){foot(dt);return}pedal(dt);t+=dt;const k=Math.max(0,1-t/.25);const a=gap*k*k*(3-2*k),r=actor.root,p=hips.getWorldPosition(new T.Vector3()),x=r.position.x-p.x,z=r.position.z-p.z
      r.rotation.y+=a;r.position.x=p.x+x*Math.cos(a)+z*Math.sin(a);r.position.z=p.z+z*Math.cos(a)-x*Math.sin(a)}
  }else if(way==='carry'){
    const carry=createCarry(JOINTS.length);let before='foot'
    step=dt=>{
      const now=ride.riding?'ride':struckNow()?'struck':h.rifle?'armed':'foot'
      back()
      if(now==='ride')pedal(dt);else{foot(dt);keep();if(now==='struck')struck(joint,h.time-h.hitAt);else if(h.rifle)actor.brace(brace(dt))}
      if(now==='ride')keep()
      write(carry.over(read(pose),dt,now===before?undefined:now==='struck'?.12:.3));before=now
      mixed=carry.busy||now==='struck'
      if(now==='struck')shoes(joint)
    }
    h.carry=carry
  }else{
    let hands=null
    const facts={},graph=createGraph(PLAYER,JOINTS,{
      foot:(p,t,dt)=>{back();foot(dt);keep();read(p);return t+dt},
      ride:(p,t,dt)=>{back();pedal(dt);keep();read(p);return t+dt},
      struck:(p,t,dt,f)=>{back();foot(dt);keep();struck(joint,t);read(p);f.recovered=t+dt>=STRUCK;return t+dt},
    },{hands:(p,dt,f)=>{write(p);if(f.hold&&hands)actor.brace({hands:hands.map(a=>({...a,weight:f.hold})),raised:0,side:0,kick:0,pitch:0});mixed=true},feet:()=>{if(graph.state==='struck')shoes(joint)}})
    step=dt=>{
      Object.assign(facts,{hit:h.hitAt===h.time,riding:ride.riding,armed:!!h.rifle&&graph.state!=='struck'})
      if(h.rifle){
        actor.root.position.set(h.feet.x,h.feet.y,h.feet.z)
        const b=brace(dt),{raised:r,side:s,kick:k}=b;hands=b.hands
        Object.assign(facts,{lean:r*(-.13+Math.max(-.35,Math.min(.27,b.pitch*.32)))+.043*k,twist:-s*(.18+.22*r),tilt:-s*.065*r,nod:.104*r,look:s*(.18+.22*r),cock:-s*.16*r})
      }
      graph.update(dt,facts)
    }
    h.graph=graph
  }
  h.step=dt=>{step(dt);h.time+=dt;actor.root.updateMatrixWorld(true)}
  actor.root.position.set(h.feet.x,h.feet.y,h.feet.z);actor.reset(yaw)
  // Turn on the spot to the wanted way first, so that every trial starts settled.
  for(let i=0;i<90;i++){actor.root.position.set(h.feet.x,h.feet.y,h.feet.z);actor.pose(1/60,0,false,reduced,yaw)}
  return h
}
