// What a trial is judged by. Points are in the world, turns are of each joint in its parent.
import {T,ground} from './player.mjs'
const HAND=new T.Vector3(0,-.335,0),SOLE=[.07,-.1,-.17].map(z=>new T.Vector3(0,-.099,z))
export function facts(h){
  const {joint}=h,at=(b,p)=>b.localToWorld(p?p.clone():new T.Vector3())
  const soles=['L','R'].flatMap(s=>SOLE.map(p=>at(joint['foot'+s],p)))
  const f={time:h.time,points:{hips:at(joint.hips),head:at(joint.head),handL:at(joint.elbowL,HAND),handR:at(joint.elbowR,HAND),footL:at(joint.footL),footR:at(joint.footR)},
    turns:h.list.map(b=>b.quaternion.clone()),lows:[0,3].map(i=>Math.min(...soles.slice(i,i+3).map(p=>p.y-(ground(p)??0)))),root:h.actor.root.position.y}
  if(h.rifle){
    const gun=h.rifle.root,trigger=h.side>0?1:0,hold=i=>at(gun,new T.Vector3(0,i===trigger?-.073:-.057,i===trigger?-.244:-.445))
    f.grip=Math.max(f.points.handL.distanceTo(hold(0)),f.points.handR.distanceTo(hold(1)))
    const muzzle=at(gun),bore=at(gun,new T.Vector3(0,0,-1)).sub(muzzle),view=new T.Vector3();h.camera.getWorldDirection(view)
    const range=view.y<-.01?Math.max(3,Math.min(32,(h.actor.root.position.y-h.camera.position.y)/view.y)):32
    f.bore=bore.angleTo(view.multiplyScalar(range).add(h.camera.position).sub(muzzle))
  }
  return f
}
const mm=x=>+(1e3*x).toFixed(1),deg=x=>+(x*180/Math.PI).toFixed(1)
/** Worst single frame between two times: metres moved, change of speed, and degrees turned. */
export function seam(log,from=0,to=Infinity){
  const o={move:0,where:'',kink:0,turn:0,drop:0,low:Infinity,slide:0}
  for(let i=1;i<log.length;i++){
    const a=log[i-1],b=log[i],c=log[i+1];if(b.time<from||b.time>to)continue
    for(const k in b.points){
      const d=b.points[k].distanceTo(a.points[k]);if(d>o.move){o.move=d;o.where=k}
      if(c)o.kink=Math.max(o.kink,c.points[k].clone().addScaledVector(b.points[k],-2).add(a.points[k]).length())
    }
    b.turns.forEach((q,j)=>{o.turn=Math.max(o.turn,q.angleTo(a.turns[j]))})
    o.drop=Math.max(o.drop,Math.abs(b.points.hips.y-a.points.hips.y));o.low=Math.min(o.low,...b.lows)
    // One foot should always stand still: count what the stiller of those on the ground moves.
    const on=[0,1].filter(j=>b.lows[j]<.01&&a.lows[j]<.01).map(j=>{const k=j?'footR':'footL';return Math.hypot(b.points[k].x-a.points[k].x,b.points[k].z-a.points[k].z)})
    if(on.length)o.slide+=Math.min(...on)
  }
  return {move:mm(o.move),where:o.where,kink:mm(o.kink),turn:deg(o.turn),hips:mm(o.drop),low:mm(o.low),slide:mm(o.slide)}
}
/** Largest distance between the same points in two runs. */
export const apart=(a,b)=>mm(Math.max(...a.map((f,i)=>Math.max(...Object.keys(f.points).map(k=>f.points[k].distanceTo(b[i].points[k]))))))
