// Top-down drawing of one real conversation: node tasks/evidence/ART_21/draw.mjs
import {writeFileSync} from 'node:fs'
import {attach,R,stage,streetFor} from './street.mjs'
const COLOURS=['#a8432f','#1f6f8b','#6b7d2a','#8a5a9c']
/** Play seeds until each kind of group has finished, keeping every member's track. */
function record(kinds,prepare=()=>{}){
  const found=kinds.map(()=>null)
  for(let seed=1;seed<9 && found.includes(null);seed++){
    const sim=R.crowdSimulation({west:true})
    prepare(sim)
    const run=attach(sim,{seed,limit:3}),seen=new Map()
    for(let i=0;i<30*600 && found.includes(null);i++){
      const {poses,released}=run.step(1/30)
      for(const g of run.talks.active){
        if(!seen.has(g.id))seen.set(g.id,{...g,left:new Set(g.members),track:new Map(g.members.map(id=>[id,[]])),people:g.members.map(id=>run.byId.get(id))})
        for(const id of g.members)seen.get(g.id).track.get(id).push({t:i/30-g.start,...poses.get(id)})
        seen.get(g.id).begin=g.begin
      }
      for(const q of released)for(const g of seen.values())if(g.left.delete(q.id) && !g.left.size && q.reason==='finished')
        kinds.forEach((want,k)=>{if(!found[k] && want(g))found[k]={g,run}})
    }
  }
  if(found.includes(null))throw Error('Missing group '+found.indexOf(null))
  return found
}
const street=streetFor(R.crowdSimulation({west:true}))
function panel({g,run},title,ox){
  const spot=run.street.spots.find(s=>s.id===g.spot),r=run.street.routes[spot.route],q=r.at(spot.distance),S=52,W=460,mid=360
  // Along the street runs up the page, to the right of the route is right.
  const map=(x,z)=>{const dx=x-q.x,dz=z-q.z;return [ox+W/2-30+(dx*-q.tz+dz*q.tx)*S,mid-(dx*q.tx+dz*q.tz)*S]}
  const out=[],text=(x,y,s,o='')=>out.push(`<text x="${x}" y="${y}" ${o}>${s}</text>`)
  text(ox+20,30,title,'font-weight="600" font-size="16"')
  text(ox+20,50,`${spot.route}, ${spot.distance} m along. Talk ${g.length.toFixed(0)} s, ${g.turns.length} turns`,'fill="#555"')
  // Solid ground too close to a wall or prop, sampled every 10 cm.
  for(let u=-4;u<4.2;u+=.1){
    let kind='',from=0
    for(let v=-5.2;v<5.7;v+=.1){
      const x=q.x-q.tz*u+q.tx*v,z=q.z+q.tx*u+q.tz*v,c=street.clear(x,z)
      const now=v>5.6?'':c<=0?'#8d8579':Math.abs(street.ground(x,z)-street.ground(q.x,q.z))>.06?'#dcd6ca':''
      if(now===kind)continue
      const [px,py]=map(q.x-q.tz*u+q.tx*v,q.z+q.tx*u+q.tz*v)
      if(kind && px>ox+14 && px<ox+W-14)out.push(`<rect x="${(px-2.8).toFixed(1)}" y="${py.toFixed(1)}" width="5.6" height="${(from-py).toFixed(1)}" fill="${kind}"/>`)
      kind=now;from=py
    }
  }
  const a=r.at(spot.distance-5),b=r.at(spot.distance+5),w=(r.maxSide??.9)*2*S
  const [ax,ay]=map(a.x,a.z),[bx,by]=map(b.x,b.z)
  out.push(`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#e9c46a" stroke-opacity=".45" stroke-width="${w}"/>`)
  g.people.forEach((p,i)=>{
    const c=COLOURS[i],track=g.track.get(p.id),still=track.find(f=>f.t>g.begin+1)
    for(const [part,dash] of [[track.filter(f=>f.phase==='approach'),''],[track.filter(f=>f.phase==='leave'),'5 4']]){
      const pts=part.map(f=>map(f.x,f.z)).filter(([,y])=>y>75 && y<640).map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')
      out.push(`<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="${dash}"/>`)
    }
    const [x,y]=map(still.x,still.z),[fx,fy]=map(still.x-Math.sin(still.yaw)*.36,still.z-Math.cos(still.yaw)*.36),k=p.look.age<13?.7:1
    out.push(`<circle cx="${x}" cy="${y}" r="${.23*S*k}" fill="${c}"/><line x1="${x}" y1="${y}" x2="${fx}" y2="${fy}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`)
    text(x,y+4,String(i+1),'fill="#fff" text-anchor="middle" font-size="12"')
  })
  // Who speaks when, over nods.
  const long=g.length,X=t=>ox+40+t/long*(W-70)
  g.people.forEach((p,i)=>{
    const y=682+i*24
    text(ox+20,y+4,String(i+1),`fill="${COLOURS[i]}" font-weight="600"`)
    out.push(`<line x1="${X(0)}" y1="${y}" x2="${X(long)}" y2="${y}" stroke="#ddd"/>`)
    for(const t of g.turns)if(t.speaker===p.id)out.push(`<rect x="${X(t.start)}" y="${y-6}" width="${X(t.end)-X(t.start)}" height="12" rx="3" fill="${COLOURS[i]}"/>`)
    const track=g.track.get(p.id)
    track.forEach((f,k)=>{if(f.nod>.9 && track[k-1]?.nod<=f.nod && track[k+1]?.nod<f.nod)out.push(`<circle cx="${X(f.t-g.begin)}" cy="${y}" r="3" fill="none" stroke="${COLOURS[i]}" stroke-width="1.5"/>`)})
  })
  return out.join('\n')
}
const adults=g=>g.people.filter(p=>p.look.age>=13).length
const [pair,family]=record([
  g=>/catalina|convent/.test(g.spot) && g.people.length===2,
  g=>g.people.some(p=>p.look.age<13),
])
// Three single walkers rarely meet where there is room, so this one is staged.
const [trio]=record([g=>g.people.length===3 && adults(g)===3],sim=>stage(sim,'sf-centre-2',[[36,1],[58,-1],[38.6,1]]))
const panels=[panel(pair,'Pair on Santa Catalina',0),panel(family,'Pair with a child',460),panel(trio,'Trio, starting places staged',920)]
writeFileSync(new URL('conversation.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1380 810" font-family="system-ui,sans-serif" font-size="13" fill="#222"><rect width="1380" height="810" fill="#fff"/>
${panels.join('\n')}
<text x="20" y="795" fill="#555">Seen from above, 52 px to the metre. Yellow is the walking lane, dark grey is solid, light grey is another level. Solid lines arrive and dashed lines leave. Bars are turns and rings are nods.</text></svg>\n`)
