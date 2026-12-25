// A player who goes straight at people: from the front, from behind and from the side, walking and running.
//   node tasks/evidence/ENG_13/meet.mjs ROOT [every=2]
import {open,town} from './measure.mjs'
const M=await open(process.argv[2]??'.'),dt=1/60
for(const [name,v] of [['walks',1.6],['runs',5]])for(const [from,turn] of [['in front',0],['behind',Math.PI],['the side',Math.PI/2]]){
  const steps=[],slides=[],inside=[],off=[];let n=0
  const sim=M.crowdSimulation({...town,talk:false}),{people}=sim;for(let i=0;i<600;i++)sim.update(dt,null)
  for(let k=0;k<people.length;k+=+(process.argv[3]??2)){const p=people[k];if(p.role!=='walk'||p.guardian||p.rest||p.pushchair||p.speed<.8)continue
    n++;const a=p.yaw+turn,q={x:p.x-Math.sin(a)*4,z:p.z-Math.cos(a)*4,y:p.y};let hx=Math.sin(a),hz=Math.cos(a),worst=0,slide=0,within=0,kerb=0
    // The player aims at the person until half a second before, and then goes straight on.
    for(let i=0;i<60*8/v;i++){const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(i<60*4/v&&d>.7+v*.5){hx=dx/d;hz=dz/d}
      q.x+=hx*v*dt;q.z+=hz*v*dt;const x=p.x,z=p.z;sim.update(dt,q)
      const s=Math.hypot(p.x-x,p.z-z);worst=Math.max(worst,s);if(s>2.6*dt)slide+=s;if(Math.hypot(p.x-q.x,p.z-q.z)<.45)within+=dt;const w=sim.routes[p.route],c=w.at(p.distance);if(p.district&&Math.abs(M.ground(p.x,p.z)-M.ground(c.x,c.z))>.05)kerb++}
    steps.push(worst);slides.push(slide);inside.push(within);off.push(kerb)}
  const over=(l,v)=>l.filter(x=>x>v).length,mean=l=>l.reduce((a,b)=>a+b,0)/l.length
  console.log(`${name}, from ${from}`.padEnd(22),`${n} people; shoved over 0.5 m: ${over(slides,.5)}, metres on average ${mean(slides).toFixed(2)}; over 10 cm in a frame: ${over(steps,.1)}, most ${(1e3*Math.max(...steps)).toFixed(0)} mm; closer than 45 cm: ${over(inside,0)}; off the paving: ${over(off,0)}, frames ${off.reduce((a,b)=>a+b,0)}`)
}
process.exit()
