// Sitting on the plaza bench: the game's own sitting (GEN_44) beside the same clip run by the graph.
// node tasks/evidence/ENG_09/sit.mjs OUT
import {readFileSync,writeFileSync} from 'node:fs'
import {T,SEATS,stage,facts} from '../GEN_44/scene.mjs'
import {createGraph} from './graph.mjs'
import {STEP,ease} from './carry.mjs'
import {sample} from '../../../tools/generative/clips/clip.mjs'
const out=process.argv[2]??'qa-output/ENG_09',DT=1/60,seat=SEATS.find(s=>s.id==='plaza.bench'),START=.5
const SIT={
  start:'stand',
  states:{stand:{play:'own'},down:{play:'down',clock:'sit'},up:{play:'up',clock:'sit'}},
  moves:[
    {from:'stand',to:'down',when:'sit',seconds:.3},
    {from:'down',to:'up',when:'!sit',seconds:0},
    {from:'up',to:'down',when:'sit',seconds:0},
    {from:'up',to:'stand',when:'upright',seconds:.3},
  ],
  last:['feet'],
}
/** script: seconds after the start at which the wish to sit changes: [[0,true],[t,false],...] */
async function run(way,script,seconds,seated){
  let clip;const probe=await stage({at:{x:seat.x,z:seat.z}}),{plan}=probe.plan(seat.id),h=await stage({at:plan.stand,yaw:plan.yaw,alter:c=>clip=c})
  for(let i=0;i<60;i++)h.step(DT)
  const bones=h.bones,list=['hips','chest','head',...['L','R'].flatMap(s=>['thigh','shin','foot','arm','elbow'].map(n=>n+s))],log=[]
  const {by}=h,read=p=>list.forEach((n,i)=>{by[n].position.toArray(p,i*STEP);by[n].quaternion.toArray(p,i*STEP+3)}),write=p=>list.forEach((n,i)=>{by[n].position.fromArray(p,i*STEP);by[n].quaternion.fromArray(p,i*STEP+3)})
  let step
  if(way==='game'){
    h.reservation=h.ledger.reserve(seat.id,'keeper.pilot');h.sitting.begin(h.reservation,plan)
    while(h.sitting.state.phase!=='down')h.step(DT)
    step=want=>{if(!want)h.sitting.rise();h.step(DT)}
  }else{
    // Same path as GEN_44's pose(). The seated height and arms are taken from the game's run, which measured them on the clothes.
    const A=sample(clip,START).pose.hips,Z=sample(clip,clip.seconds).pose.hips,settled=clip.markers.find(m=>m.name==='settled')?.at??clip.seconds
    const q=new T.Quaternion(),v=new T.Vector3(),goal=new T.Vector3(),feet=['L','R'].map(s=>({s,at:by['foot'+s].getWorldPosition(new T.Vector3()),turn:by['foot'+s].getWorldQuaternion(new T.Quaternion())}))
    const clipPose=(p,t)=>{
      h.step(DT)
      const {pose}=sample(clip,t),k=(A[1]-pose.hips[1])/(A[1]-Z[1]),down=Math.max(0,Math.min(1,k)),set=(n,to)=>by[n].quaternion.copy(to)
      goal.copy(seated.hips);by.root.worldToLocal(goal);const s=by.hips.position
      s.set(s.x+(goal.x-s.x)*down+pose.hips[0]-Z[0]*down,s.y+(goal.y-s.y)*Math.min(k,1),s.z+(goal.z-s.z)*Math.min(pose.hips[2]/Z[2],1.04))
      const of=n=>q.fromArray(pose.turns[n]);set('hips',of('hips'))
      for(const n of ['chest','head'])by[n].quaternion.premultiply(of(n))
      const rest=ease((t-1)/1.6)
      for(const s of ['L','R']){set('thigh'+s,of('thigh'+s));for(const n of ['arm','elbow'])by[n+s].quaternion.copy(of(n+s)).slerp(seated[n+s],rest)}
      read(p)
    }
    const graph=createGraph(SIT,list,{
      own:(p,t)=>{h.step(DT);read(p);return t},
      down:(p,t,dt,f)=>{t=Math.min(clip.seconds,Math.max(START,t+dt));clipPose(p,t);f.upright=false;return t},
      up:(p,t,dt,f)=>{t=Math.max(START,t-dt*(t>settled?3:.95));clipPose(p,t);f.upright=t<=START;return t},
    },{feet:p=>{write(p);if(graph.state==='stand'&&!graph.busy)return
      by.hips.updateWorldMatrix(true,true);let drop=0
      const reach=(by.shinL.position.length()+by.footL.position.length())*by.root.scale.y*.999
      for(const f of feet){by['thigh'+f.s].getWorldPosition(v);drop=Math.max(drop,v.y-f.at.y-Math.sqrt(Math.max(0,reach**2-(v.x-f.at.x)**2-(v.z-f.at.z)**2)))}
      by.hips.position.y-=drop/by.root.scale.y;by.hips.updateMatrixWorld(true)
      for(const f of feet)reachFoot(by,f,by.root.scale.y)
      by.hips.updateMatrixWorld(true)}})
    step=want=>{graph.update(DT,facts2(want))};const f2={};const facts2=want=>{f2.sit=want;h.state=graph.state;return f2}
  }
  for(let i=0,time=0,next=0,want=true;time<seconds;i++,time+=DT){
    while(script[next]?.[0]<=time+1e-9)want=script[next++][1]
    step(want);const f=facts(h,seat);f.phase=way==='game'?f.phase:h.state;f.t=time;f.turns=bones.map(b=>b.quaternion.clone());f.hands=['L','R'].map(s=>by['elbow'+s].localToWorld(new T.Vector3(0,-.33,0)));log.push(f)
  }
  h.actor.root.updateMatrixWorld(true)
  const pose={hips:by.hips.getWorldPosition(new T.Vector3())};for(const s of ['L','R'])for(const n of ['arm','elbow'])pose[n+s]=by[n+s].quaternion.clone()
  return {log,pose,h}
}
const X=new T.Vector3(1,0,0)
/** GEN_44's leg solve, copied because it is not exported to scripts. */
function reachFoot(by,{s,at,turn},scale){
  const thigh=by['thigh'+s],shin=by['shin'+s],foot=by['foot'+s],w=thigh.getWorldPosition(new T.Vector3()),q=thigh.getWorldQuaternion(new T.Quaternion()),a=shin.position.length()*scale,b=foot.position.length()*scale
  const y=w.sub(at),l=Math.max(Math.abs(a-b)+1e-4,Math.min((a+b)*.99999,y.length()));y.normalize()
  const x=X.clone().applyQuaternion(q);x.addScaledVector(y,-x.dot(y)).normalize();const z=new T.Vector3().crossVectors(x,y)
  const bend=Math.acos((l*l-a*a-b*b)/(2*a*b)),lead=Math.acos(Math.min(1,(a*a+l*l-b*b)/(2*a*l)))
  const world=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).multiply(q.setFromAxisAngle(X,lead))
  thigh.quaternion.copy(thigh.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(world);shin.quaternion.setFromAxisAngle(X,-bend);foot.quaternion.copy(world.multiply(shin.quaternion).invert()).multiply(turn)
}
const mm=x=>+(1e3*x).toFixed(1)
function judge(log){
  let hips=0,hand=0,turn=0,slip=0,gap=Infinity,low=0,kink=0
  log.forEach((f,i)=>{gap=Math.min(gap,f.gap);low=Math.max(low,...f.low.map(Math.abs));slip=Math.max(slip,...f.soles.map((s,j)=>Math.hypot(s.x-log[0].soles[j].x,s.z-log[0].soles[j].z)))
    if(!i)return;const b=log[i-1],c=log[i+1];hips=Math.max(hips,f.hips.distanceTo(b.hips));f.hands.forEach((p,j)=>{hand=Math.max(hand,p.distanceTo(b.hands[j]));if(c)kink=Math.max(kink,c.hands[j].clone().addScaledVector(p,-2).add(b.hands[j]).length())});f.turns.forEach((q,j)=>{turn=Math.max(turn,q.angleTo(b.turns[j]))})})
  return {hips:mm(hips),hand:mm(hand),kink:mm(kink),turn:+(turn*180/Math.PI).toFixed(1),slip:mm(slip),sole:mm(low),lowestAboveSeat:mm(gap),endHeight:mm(log.at(-1).hips.y)}
}
const cases={'sit and rise':[[[0,true],[4,false]],7.5],...Object.fromEntries([.2,.5,1,1.5,2.2].map(t=>[`rise after ${t} s`,[[[0,true],[t,false]],t+3.5]])),'rise after 1 s, sit again at 1.4 s':[[[0,true],[1,false],[1.4,true]],6]}
const results={},{pose}=await run('game',[[0,true]],5)
for(const [n,[script,seconds]] of Object.entries(cases))results[n]={game:judge((await run('game',script,seconds)).log),graph:judge((await run('graph',script,seconds,pose)).log)}
writeFileSync(out+'/sit.json',JSON.stringify(results,null,1).replace(/\n\s{3,}/g,' ').replace(/\n  \}/g,'}')+'\n')
for(const [n,r] of Object.entries(results)){console.log(n);for(const w in r)console.log('  ',w.padEnd(6),JSON.stringify(r[w]))}
