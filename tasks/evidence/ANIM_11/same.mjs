// Walking, riding and the clip outside its eased ends, every joint: node tasks/evidence/ANIM_11/same.mjs BEFORE_CHECKOUT
import {loadGame,places,stage} from './measure.mjs'
const DT=1/60,all=[]
for(const root of [process.argv[2],'.']){
  const game=await loadGame(root),out={walking:[],riding:[],clip:[]},bike=game.parkedBicycles.find(b=>b.id==='plaza-east'),at=places(game,bike)[8]
  for(const reduced of [false,true]){
    const note=(l,s)=>{const f=s.facts();l.push(...f.own.flatMap(q=>q.toArray()),...f.points.flatMap(p=>p.toArray()),f.yaw)}
    const actor=game.protagonist(),s=stage(game,at,bike.yaw,{reduced})
    for(let i=0,x=0;i<900;i++){const v=[0,1.4,5,8,0,2.2][Math.floor(i/150)];x+=v*DT;actor.root.position.set(5,.055,20-x);actor.pose(DT,v,i%300>280,reduced,i/200);out.walking.push(...[actor.joints.hips,actor.joints.chest,actor.joints.head,...actor.joints.limbs.flatMap(l=>[l.thigh,l.knee,l.shin,l.foot,l.arm,l.elbow])].flatMap(j=>[...j.quaternion.toArray(),...j.position.toArray()]))}
    s.ride.mount(s.feet,s.actor)
    // The first quarter of a second and the last are eased.
    for(let i=1;i<=48;i++){s.step();if(i>15)note(out.clip,s)}
    for(let i=0;i<900;i++){s.step({drive:i<400?1:0,brake:i>500?1:0,steer:i<400?Math.sin(i/40):0,sprint:i>200});note(out.riding,s)}
    if(s.ride.dismount()!=='ok')throw Error('Still moving');for(let i=1;i<33;i++){s.step();note(out.clip,s)}
  }
  all.push(out)
}
for(const k in all[0]){const [a,b]=all.map(o=>o[k]);console.log(k,a.length,'values, largest difference',a.reduce((m,v,i)=>Math.max(m,Math.abs(v-b[i])),0),a.length===b.length)}
