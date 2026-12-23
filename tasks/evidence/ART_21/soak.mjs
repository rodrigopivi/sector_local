// Long random run of the planner over the real crowd: node tasks/evidence/ART_21/soak.mjs [minutes] [seed]
import {attach,C,R,zones} from './street.mjs'
const minutes=+(process.argv[2]??20),seed=+(process.argv[3]??1),{TALK}=C
const reach=(z,p)=>Math.hypot(Math.max(z.x0-p.x,0,p.x-z.x1),Math.max(z.z0-p.z,0,p.z-z.z1))
const native=Math.random
let random=0
Math.random=()=>{random++;return native()}
let bad=0
{
  for(const talking of [false,true]){
    const sim=R.crowdSimulation({west:true,seed:10+seed}),run=attach(sim,{seed,limit:talking?3:0})
    const {people}=sim,groups=new Map(),out={seed,talking,spots:run.street.spots.length,groups:0,trios:0,families:0,reasons:{},closest:9,insideGroup:9,near:0,jump:0,turn:0,wall:9,adultChild:0,longestStill:0,crossing:0,slowestPlan:0,meanMs:0}
    let last=people.map(p=>({x:p.x,z:p.z,yaw:p.yaw})),still=people.map(()=>0),touching=new Set(),cost=0
    const dt=1/30,n=Math.round(minutes*60/dt),examples=[]
    for(let i=0;i<n;i++){
      const before=performance.now(),{poses,released}=run.step(dt),spent=performance.now()-before
      cost+=spent;out.slowestPlan=Math.max(out.slowestPlan,spent)
      for(const q of released)out.reasons[q.reason]=(out.reasons[q.reason]??0)+1
      for(const g of run.talks.active)if(!groups.has(g.id)){
        groups.set(g.id,g);out.groups++;out[g.spot.slice(0,2)]=(out[g.spot.slice(0,2)]??0)+1
        const ps=g.members.map(id=>run.byId.get(id))
        if(ps.filter(p=>p.look.age>=13).length===3)out.trios++
        if(ps.some(p=>p.guardian))out.families++
      }
      const freed=new Set(released.map(q=>q.id)),pairs=new Set()
      people.forEach((p,k)=>{
        const q=last[k],mine=poses.has(p.id) || freed.has(p.id),moved=Math.hypot(p.x-q.x,p.z-q.z)
        if(mine){
          out.jump=Math.max(out.jump,moved)
          const rate=Math.abs(Math.atan2(Math.sin(p.yaw-q.yaw),Math.cos(p.yaw-q.yaw)))/dt
          if(rate>4 && examples.length<6)examples.push([(i*dt).toFixed(1),p.id,poses.get(p.id)?.phase??'freed',p.route??'companion','turn',rate.toFixed(1)].join(' '))
          out.turn=Math.max(out.turn,rate)
          out.wall=Math.min(out.wall,R.clearance(p.x,p.z,sim.blocks))
          if(zones.some(z=>z.kind==='crossing' && reach(z,p)===0))out.crossing++
          if(p.guardian)out.adultChild=Math.max(out.adultChild,Math.hypot(p.x-p.guardian.x,p.z-p.guardian.z))
          for(const o of people){
            if(o===p || o.gone)continue
            const d=Math.hypot(o.x-p.x,o.z-p.z),both=poses.has(o.id)
            out[both?'insideGroup':'closest']=Math.min(out[both?'insideGroup':'closest'],d)
            if(d<.45){const key=[p.id,o.id].sort().join();pairs.add(key);if(!touching.has(key)){out.near++;if(examples.length<6)examples.push([(i*dt).toFixed(1),p.id,o.id,poses.get(p.id)?.phase,poses.get(o.id)?.phase??o.role,p.route,d.toFixed(2)].join(' '))}}
          }
        }
        // The crowd's own closest pass, for comparison.
        if(!talking && p.district && p.role==='walk' && !p.guardian)for(const o of people)
          if(o!==p && o.district && o.role==='walk' && o.guardian!==p)out.closest=Math.min(out.closest,Math.hypot(o.x-p.x,o.z-p.z))
        // Standing still, outside a talk, a seat or a shop window.
        still[k]=p.role==='walk' && !p.rest && !p.guardian && moved<.0005?still[k]+dt:0
        if(p.district && still[k]>out.longestStill){out.longestStill=still[k];out.stillWho=p.id+' '+p.route}
        last[k]={x:p.x,z:p.z,yaw:p.yaw}
      })
      touching=pairs
    }
    out.meanMs=cost/n
    out.people=people.length;out.ended=run.talks.active.length
    for(const k of ['closest','insideGroup','jump','turn','wall','adultChild','longestStill','slowestPlan','meanMs'])out[k]=+out[k].toFixed(3)
    out.speed=+(out.jump/dt).toFixed(2)
    console.log(JSON.stringify(out));if(examples.length)console.log('  close:',examples.join('\n         '))
    bad+=out.crossing
  }
}
console.log('Math.random calls',random,'crossing frames',bad)
