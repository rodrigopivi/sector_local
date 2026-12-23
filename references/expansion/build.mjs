// node references/expansion/build.mjs [OUTPUT_FOLDER]
// Writes numbers.json and plan.svg from the pinned inputs in this folder.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {inside} from '../../tools/geo/extract/map.mjs'
import {length,load,points,read,route} from './network.mjs'
import {landmarks,order,packages} from './plan.mjs'

const here=fileURLToPath(new URL('.',import.meta.url)),out=process.argv[2]
const game=read('game.json'),{photos}=read('photos.json')
const {map,playable,candidates}=load(game.closures,game.park)
const at=points(map)
const r1=v=>Math.round(v*10)/10,ways=new Map(map.ways.map(w=>[w.id,w]))
const buildings=map.ways.filter(w=>w.tags.building||landmarks[w.id]).map(w=>({id:w.id,ring:w.nodes.map(n=>at.get(n))}))
  .map(b=>({...b,x0:Math.min(...b.ring.map(p=>p[0])),x1:Math.max(...b.ring.map(p=>p[0])),
    z0:Math.min(...b.ring.map(p=>p[1])),z1:Math.max(...b.ring.map(p=>p[1]))}))
const compass=([x,z])=>Math.abs(x)>Math.abs(z)?x>0?'east':'west':z>0?'south':'north'
const median=a=>{const s=[...a].sort((p,q)=>p-q);return s.length?r1(s[s.length>>1]):null}

// Distance from the axis to the first mapped outline on one side.
const reach=15,step=2,corner=8
function look(p,n){
  let best
  for(const b of buildings){
    if(p[0]<b.x0-reach||p[0]>b.x1+reach||p[1]<b.z0-reach||p[1]>b.z1+reach)continue
    if(inside(p,b.ring))return {d:0,id:b.id}
    for(let i=1;i<b.ring.length;i++){
      const [a,c]=[b.ring[i-1],b.ring[i]],u=[c[0]-a[0],c[1]-a[1]]
      const det=n[0]*u[1]-n[1]*u[0]
      if(!det)continue
      const w=[a[0]-p[0],a[1]-p[1]],d=(w[0]*u[1]-w[1]*u[0])/det,t=(w[0]*n[1]-w[1]*n[0])/det
      if(d>=0&&d<=reach&&t>=0&&t<=1&&(!best||d<best.d))best={d,id:b.id}
    }
  }
  return best
}
function survey(line){
  const total=length(line),rows=[]
  let base=0
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]],d=length([a,b]),t=[(b[0]-a[0])/d,(b[1]-a[1])/d]
    for(let m=Math.ceil(base/step)*step;m<base+d;m+=step){
      if(m<corner||m>total-corner)continue
      const p=[a[0]+t[0]*(m-base),a[1]+t[1]*(m-base)],n=[-t[1],t[0]]
      rows.push({m,p,sides:[n,[-n[0],-n[1]]].map(v=>({to:compass(v),n:v,hit:look(p,v)}))})
    }
    base+=d
  }
  const gaps=[],overlap=new Set()
  for(const k of [0,1]){
    let run
    for(const row of rows){
      const {hit,to,n}=row.sides[k]
      if(hit){
        run=undefined
        const q=[row.p[0]+n[0]*(hit.d+1),row.p[1]+n[1]*(hit.d+1)]
        const over=buildings.filter(b=>q[0]>=b.x0&&q[0]<=b.x1&&q[1]>=b.z0&&q[1]<=b.z1&&inside(q,b.ring)).map(b=>b.id).sort()
        if(over.length>1)overlap.add(over.join('+'))
      }else if(run)run.to=row.m
      else gaps.push(run={side:to,from:row.m,to:row.m,near:row.p.map(Math.round)})
    }
  }
  const both=rows.flatMap(({sides:[a,b]})=>a.hit&&b.hit?[a.hit.d+b.hit.d]:[])
  const pinch=rows.filter(r=>r.sides.every(s=>s.hit)).sort((a,b)=>a.sides[0].hit.d+a.sides[1].hit.d-b.sides[0].hit.d-b.sides[1].hit.d)[0]
  return {
    outlines:Math.round(100*rows.flatMap(r=>r.sides).filter(s=>s.hit).length/(rows.length*2)),
    wallToWall:{median:median(both),min:both.length?r1(Math.min(...both)):null,
      minAt:pinch?pinch.p.map(Math.round):null,minBetween:pinch?pinch.sides.map(s=>s.hit.id):null},
    gaps:gaps.filter(g=>g.to-g.from>=8),overlap:[...overlap].sort(),
    inside:[...new Set(rows.flatMap(r=>r.sides).filter(s=>s.hit?.d===0).map(s=>s.hit.id))],
  }
}
function flow(c){
  const runs=[]
  for(const {way,forward,d} of c.used){
    const t=way.tags,on=/pedestrian|footway/.test(t.highway)
    const mode=on?'on foot':t.oneway==='yes'?'one-way '+compass(forward?dir(c):dir(c).map(v=>-v)):'two-way or untagged'
    const last=runs.at(-1)
    if(last?.mode===mode)last.metres+=d
    else runs.push({mode,metres:d})
  }
  return runs.map(r=>({...r,metres:r1(r.metres)}))
}
const dir=c=>[c.line.at(-1)[0]-c.line[0][0],c.line.at(-1)[1]-c.line[0][1]]
const segments=candidates.map(c=>{
  const s=survey(c.fresh),near=Object.entries(landmarks).filter(([id])=>{
    const w=ways.get(+id)
    return w&&w.nodes.some(n=>c.fresh.some((p,i)=>i&&gap(at.get(n),c.fresh[i-1],p)<25))
  }).map(([,name])=>name)
  return {id:c.id,name:c.name,between:c.between,group:c.group,from:c.a,to:c.b,
    mapped:r1(length(c.line)),playable:c.old.length?r1(length(c.old)):0,fresh:r1(length(c.fresh)),
    attach:c.fresh[0].map(r1),end:c.fresh.at(-1).map(r1),ways:[...new Set(c.used.map(u=>u.way.id))],
    traffic:flow(c),widthTag:[...new Set(c.used.map(u=>u.way.tags.width).filter(Boolean))],
    gradient:'unknown',...s,landmarks:near,inGame:game.blocked[c.id],
    photos:photos.filter(p=>p.segments.includes(c.id)).length}
})
function gap([x,z],[a,b],[c,d]){
  const u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return Math.hypot(x-a-t*u,z-b-t*v)
}

// Independent circuits of a connected street graph: edges − junctions + parts.
const today=playable.map(p=>({id:p.id,a:p.a,b:p.b,d:length(p.line)}))
const edge=id=>{const c=candidates.find(c=>c.id===id);return {id,a:c.a,b:c.b,d:length(c.line)}}
function circuits(edges){
  const parent=new Map(),find=n=>parent.get(n)===n?n:find(parent.get(n))
  for(const e of edges)for(const n of [e.a,e.b])if(!parent.has(n))parent.set(n,n)
  let extra=0
  for(const e of edges){const [a,b]=[find(e.a),find(e.b)];if(a===b)extra++;else parent.set(a,b)}
  const root=find('NW')
  return {count:extra,connected:edges.every(e=>find(e.a)===root)}
}
// Shortest round trip that uses at least one of the new streets.
function shortest(edges,ids){
  return Math.min(...ids.map(id=>{
    const e=edges.find(e=>e.id===id),best=new Map([[e.a,0]]),open=new Set([e.a])
    while(open.size){
      const n=[...open].reduce((p,q)=>best.get(q)<best.get(p)?q:p)
      open.delete(n)
      for(const f of edges)if(f!==e&&(f.a===n||f.b===n)){
        const m=f.a===n?f.b:f.a,d=best.get(n)+f.d
        if(d<(best.get(m)??Infinity)){best.set(m,d);open.add(m)}
      }
    }
    return e.d+(best.get(e.b)??Infinity)
  }))
}
const fresh=ids=>r1(ids.reduce((s,id)=>s+segments.find(c=>c.id===id).fresh,0))
function assess(base,ids){
  const edges=[...base,...ids.map(edge)],now=circuits(edges)
  if(!now.connected)throw Error('Not connected to today’s city: '+ids)
  const metres=fresh(ids),added=now.count-circuits(base).count,loop=shortest(edges,ids)
  const nodes=new Set(base.flatMap(e=>[e.a,e.b])),parts=segments.filter(s=>ids.includes(s.id))
  return {metres,circuits:added,metresPerCircuit:added?Math.round(metres/added):null,
    shortestLoop:Number.isFinite(loop)?Math.round(loop):null,
    newJunctions:[...new Set(ids.map(edge).flatMap(e=>[e.a,e.b]))].filter(n=>!nodes.has(n)).length,
    outlines:Math.round(parts.reduce((s,p)=>s+p.outlines*p.fresh,0)/metres),
    photos:photos.filter(p=>p.segments.some(s=>ids.includes(s))).length,
    streetsWithoutPhotos:parts.filter(p=>!p.photos).map(p=>p.id)}
}
const compared=packages.map(([id,name,ids])=>({id,name,segments:ids,...assess(today,ids)}))
let base=today,total=0,sum=0
const steps=order.map((ids,i)=>{
  const a=assess(base,ids)
  base=[...base,...ids.map(edge)]
  return {step:i+1,segments:ids,metres:a.metres,circuits:a.circuits,shortestLoop:a.shortestLoop,
    totalMetres:r1(sum+=a.metres),totalCircuits:total+=a.circuits}
})
const hash=name=>createHash('sha256').update(readFileSync(here+name)).digest('hex')
const numbers={attribution:map.attribution,frame:'arequipa-fountain-v1, metres, X right, negative Z towards the Cathedral',
  inputs:{'osm.json':hash('osm.json'),'game.json':hash('game.json'),'photos.json':hash('photos.json')},
  today:{metres:Math.round(playable.reduce((s,p)=>s+length(p.line),0)),circuits:circuits(today).count},
  method:{stationEvery:step,skipAtEnds:corner,lookSideways:reach},segments,packages:compared,order:steps}

// Drawing. One unit per metre, printed at two pixels per metre.
const f=n=>String(Math.round(n*10)/10),path=line=>line.map(p=>p.map(f).join()).join(' ')
const X0=-300,X1=575,Z0=-625,Z1=475,W=X1-X0,H=Z1-Z0,top=54,foot=122
const box=([x,z])=>x>X0-40&&x<X1+40&&z>Z0-40&&z<Z1+40
const colours={jerusalen:'#c2410c',sanfrancisco:'#7c3aed',sanagustin:'#0369a1',lamerced:'#a21caf',alvarezthomas:'#a16207',link:'#4d5b6a'}
const el=(name,attrs,body='')=>'<'+name+Object.entries(attrs).map(([k,v])=>' '+k+'="'+v+'"').join('')+(body===''?'/>':'>'+body+'</'+name+'>')
const text=(x,z,s,extra={})=>el('text',{x:f(x),y:f(z),...extra},s)
const blocks=buildings.filter(b=>b.ring.some(box)).map(b=>el('polygon',{points:path(b.ring),fill:landmarks[b.id]?'#d9a86c':'#e2dacb'}))
const roads=map.ways.filter(w=>w.tags.highway).map(w=>w.nodes.map(n=>at.get(n)).filter(Boolean)).filter(l=>l.some(box))
  .map(l=>el('polyline',{points:path(l)}))
const river=ways.get(23815328)
const mid=line=>{
  let left=length(line)/2
  for(let i=1;i<line.length;i++){
    const d=length([line[i-1],line[i]])
    if(left<=d){const t=left/d,[a,b]=[line[i-1],line[i]];return {p:[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],v:[(b[0]-a[0])/d,(b[1]-a[1])/d]}}
    left-=d
  }
}
const arrows=candidates.flatMap(c=>{
  const [first]=flow(c).filter(t=>t.mode.startsWith('one-way')).sort((a,b)=>b.metres-a.metres)
  if(!first)return []
  const {p,v}=mid(c.fresh),same=compass(v)===first.mode.slice(8),d=same?v:v.map(k=>-k)
  const turn=f(Math.atan2(d[1],d[0])*180/Math.PI),q=[p[0]+v[0]*24,p[1]+v[1]*24]
  return [el('path',{d:'M-6-5 7 0-6 5Z',transform:`translate(${f(q[0])} ${f(q[1])}) rotate(${turn})`,fill:'#fff',stroke:'#1f2933','stroke-width':1.3})]
})
const labels=candidates.map(c=>{
  const {p,v}=mid(c.fresh),up=Math.abs(v[1])>.7
  return el('g',{transform:`translate(${f(p[0]+(up?0:0))} ${f(p[1])})`},
    el('rect',{x:-15,y:-8,width:30,height:16,rx:4,fill:colours[c.group]})+text(0,4.6,c.id,{fill:'#fff','text-anchor':'middle','font-size':12,'font-weight':'bold'}))
})
const marks=game.closures.map(({axis,at:v,lo,hi})=>el('line',axis==='x'?{x1:v,x2:v,y1:lo-2,y2:hi+2}:{y1:v,y2:v,x1:lo-2,x2:hi+2}))
marks.push(el('line',{x1:-2,x2:12,y1:game.park.north,y2:game.park.north}))
const dots=[...new Map([...playable.map(p=>[p.a,p.line[0]]),...playable.filter(p=>p.id!=='mer-2').map(p=>[p.b,p.line.at(-1)]),
  ...candidates.flatMap(c=>[[c.a,c.line[0]],[c.b,c.line.at(-1)]])]).values()].map(([x,z])=>el('circle',{cx:f(x),cy:f(z),r:3.4}))
const missing=segments.flatMap(s=>{
  const c=candidates.find(c=>c.id===s.id),total=length(c.fresh)
  return s.gaps.map(g=>{
    const at=m=>{let left=m;for(let i=1;i<c.fresh.length;i++){const [a,b]=[c.fresh[i-1],c.fresh[i]],d=length([a,b]);if(left<=d||i===c.fresh.length-1){const t=left/d;return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}left-=d}}
    const n={north:[0,-9],south:[0,9],east:[9,0],west:[-9,0]}[g.side]
    return el('polyline',{points:path([at(g.from),at(Math.min(g.to,total))].map(p=>[p[0]+n[0],p[1]+n[1]]))})
  })
})
const names=[
  [-300+8,-61,'San Agustín'],[-262,46,'Bolognesi'],[-222,-195,'Moral'],[-228,-318,'Ugarte'],[-292,-440,'Zela'],[-292,-562,'Puente Grau'],
  [290,-192,'San José'],[290,-314,'Santa Marta'],[290,-437,'Melgar'],[290,-567,'Ayacucho'],[372,-72,'Mercaderes'],
  [250,73,'Santo Domingo'],[-262,190,'Palacio Viejo'],[-262,312,'Consuelo'],[-150,455,'Tristán'],[230,440,'Alto de la Luna'],[215,293,'San Camilo'],
  [82,40,'General Morán'],[4,-194,'Moral'],[4,-317,'Ugarte'],[-28,-440,'Zela'],[4,-128,'Pasaje de la Catedral'],
]
const upright=[
  [-197,-245,'Bolívar'],[-197,95,'Sucre'],[-67,-235,'Santa Catalina'],[80,-240,'San Francisco'],[217,-247,'Jerusalén'],
  [-74,240,'La Merced'],[44,240,'Álvarez Thomas'],[213,0,'San Juan de Dios'],[322,-245,'Rivero'],[318,150,'Piérola'],[446,20,'Perú'],[566,40,'Pizarro'],
]
const places=[[0,4,'Plaza de Armas'],[0,-88,'Cathedral'],[34,-463,'Plaza San Francisco'],[-122,-370,'Santa Catalina'],[-122,-357,'monastery'],
  [106,84,'La Compañía'],[-100,338,'La Merced'],[-128,-36,'San Agustín']]
const legendY=Z1+22,key=(x,row,mark,label)=>el('g',{transform:`translate(${x} ${legendY+row*22})`},mark+text(34,4.5,label))
const line=(stroke,width,extra={})=>el('line',{x1:0,x2:27,y1:0,y2:0,stroke,'stroke-width':width,...extra})
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H+top+foot}" width="${W*2}" height="${(H+top+foot)*2}" font-family="Arial,Helvetica,sans-serif" fill="#1f2933">
<title>Where the playable city could grow next</title>
<rect width="${W}" height="${H+top+foot}" fill="#fbf8f1"/>
<text x="16" y="26" font-size="21" font-weight="bold">Where the playable city could grow next</text>
<text x="16" y="43" font-size="12">REF_11 · plaza metres, fountain at 0, 0 · negative Z towards the Cathedral · codes match the README table</text>
<defs><clipPath id="c"><rect x="${X0}" y="${Z0}" width="${W}" height="${H}"/></clipPath></defs>
<g transform="translate(${-X0} ${top-Z0})">
<g clip-path="url(#c)">
<g stroke="#fbf8f1" stroke-width=".5">${blocks.join('\n')}</g>
<g fill="none" stroke="#b9c1c9" stroke-width="2.4" stroke-linejoin="round">${roads.join('\n')}</g>
<g fill="none" stroke="#dc2626" stroke-width="2.6" stroke-dasharray="3 2.4">${missing.join('\n')}</g>
<g fill="none" stroke="#111827" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${[...playable.map(p=>p.line),...candidates.filter(c=>c.old.length).map(c=>c.old)].map(l=>el('polyline',{points:path(l)})).join('\n')}</g>
<g fill="none" stroke-width="6.5" stroke-dasharray="11 4" stroke-linejoin="round">${candidates.map(c=>el('polyline',{points:path(c.fresh),stroke:colours[c.group]})).join('\n')}</g>
<g fill="#fff" stroke="#1f2933" stroke-width="1.6">${dots.join('')}</g>
<g stroke="#dc2626" stroke-width="4.4">${marks.join('')}</g>
${arrows.join('\n')}
<g font-size="12" paint-order="stroke" stroke="#fbf8f1" stroke-width="3" stroke-linejoin="round">
${names.map(([x,z,s])=>text(x,z,s)).join('')}
${upright.map(([x,z,s])=>text(x,z,s,{transform:`rotate(-90 ${x} ${z})`,'text-anchor':'middle'})).join('')}
<g font-weight="bold" text-anchor="middle" fill="#7a4b12">${places.map(([x,z,s])=>text(x,z,s)).join('')}</g></g>
${labels.join('\n')}
<g font-size="11" font-style="italic" fill="#52606d">${text(-292,-536,'← to the river,')}${text(-292,-523,'later')}${text(-292,-40,'← to the river,')}${text(-292,-27,'later')}</g>
</g>
<g font-size="9.5" fill="#52606d">${[-200,-100,0,100,200,300,400,500].map(x=>el('line',{x1:x,x2:x,y1:Z0,y2:Z0+6,stroke:'#52606d'})+text(x+2,Z0+9,x)).join('')}${[-600,-500,-400,-300,-200,-100,0,100,200,300,400].map(z=>el('line',{x1:X1-6,x2:X1,y1:z,y2:z,stroke:'#52606d'})+text(X1-8,z+3.4,z,{'text-anchor':'end'})).join('')}</g>
<rect x="${X0}" y="${Z0}" width="${W}" height="${H}" fill="none" stroke="#9aa5b1"/>
<g font-size="12.5">
${key(X0+16,0,line('#111827',7),'Playable today')}
${key(X0+16,1,line('#dc2626',4.4),'Rail or wall that closes it today')}
${key(X0+16,2,line('#dc2626',2.6,{'stroke-dasharray':'3 2.4'}),'No building outline on the map, 8 m or more')}
${key(X0+16,3,el('path',{d:'M-6-5 7 0-6 5Z',transform:'translate(14 0)',fill:'#fff',stroke:'#1f2933','stroke-width':1.3}),'Mapped one-way traffic (none = on foot, two-way or untagged)')}
${key(X0+440,0,line(colours.jerusalen,6.5,{'stroke-dasharray':'11 4'}),'Jerusalén and its links')}
${key(X0+440,1,line(colours.sanfrancisco,6.5,{'stroke-dasharray':'11 4'}),'Around Plaza San Francisco')}
${key(X0+440,2,line(colours.sanagustin,6.5,{'stroke-dasharray':'11 4'}),'San Agustín and Bolívar')}
${key(X0+440,3,line('#d9a86c',11),'Mapped landmark')}
${key(X0+655,0,line(colours.lamerced,6.5,{'stroke-dasharray':'11 4'}),'La Merced')}
${key(X0+655,1,line(colours.alvarezthomas,6.5,{'stroke-dasharray':'11 4'}),'Álvarez Thomas')}
${key(X0+655,2,line(colours.link,6.5,{'stroke-dasharray':'11 4'}),'Other links')}
${key(X0+655,3,el('path',{d:'M-23-4v8h50v-8',fill:'none',stroke:'#1f2933','stroke-width':1.4,transform:'translate(0 0)'}),'50 m')}
</g>
<text x="${X0+16}" y="${legendY+92}" font-size="10.5" fill="#52606d">${map.attribution} · retrieved ${map.retrieved} · Heights are not shown because none are measured.</text>
</g></svg>
`
const folder=out??here
if(out)mkdirSync(out,{recursive:true})
writeFileSync(folder+(out?'/':'')+'numbers.json',JSON.stringify(numbers,null,1)+'\n')
writeFileSync(out?out+'/plan.svg':here+'../../tasks/evidence/REF_11/plan.svg',svg)
console.log('today',numbers.today)
console.table(compared.map(({id,metres,circuits,metresPerCircuit,shortestLoop,newJunctions,outlines,photos})=>({id,metres,circuits,metresPerCircuit,shortestLoop,newJunctions,outlines,photos})))
console.table(steps.map(s=>({...s,segments:s.segments.join(' ')})))
console.table(segments.map(s=>({id:s.id,fresh:s.fresh,attach:s.attach.join(),outlines:s.outlines,wall:s.wallToWall.median,min:s.wallToWall.min,gaps:s.gaps.length,overlap:s.overlap.length,inside:s.inside.length,traffic:s.traffic.map(t=>t.mode).join('/'),marks:s.landmarks.join(),photos:s.photos})))
