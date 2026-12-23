// node references/expansion/jerusalen/build.mjs [OUTPUT_FOLDER]
// Writes jerusalen.json and plan.svg. Metres in the plaza frame (GEO_02):
// X right, negative Z away from the plaza past the Cathedral.
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {toGround} from '../../../tools/geo/coordinates/frame.mjs'
import {inside} from '../../../tools/geo/extract/map.mjs'

const url=n=>new URL(n,import.meta.url),read=n=>JSON.parse(readFileSync(url(n)))
const map=read('osm.json'),game=read('game.json'),out=process.argv[2]
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,pt=p=>p.map(r2)
const at=new Map(map.nodes.map(n=>[n.id,toGround([n.lat,n.lon],'WGS84')]))
const way=id=>map.ways.find(w=>w.id===id),line=id=>way(id).nodes.map(n=>at.get(n))
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const length=l=>l.slice(1).reduce((s,p,i)=>s+dist(l[i],p),0)
const outlines=map.ways.filter(w=>w.tags.building&&w.nodes[0]===w.nodes.at(-1)).map(w=>({id:w.id,tags:w.tags,ring:w.nodes.map(n=>at.get(n))}))

// Position and direction at a distance along a line.
function along(l,m){
  for(let i=1;i<l.length;i++){
    const d=dist(l[i-1],l[i])
    if(m<=d||i===l.length-1){
      const t=[(l[i][0]-l[i-1][0])/d,(l[i][1]-l[i-1][1])/d]
      return {p:[l[i-1][0]+t[0]*m,l[i-1][1]+t[1]*m],t}
    }
    m-=d
  }
}
function wall(p,n,reach){
  let best
  for(const {id,ring} of outlines)for(let i=1;i<ring.length;i++){
    const [a,b]=[ring[i-1],ring[i]],u=[b[0]-a[0],b[1]-a[1]],det=n[0]*u[1]-n[1]*u[0]
    if(!det)continue
    const w=[a[0]-p[0],a[1]-p[1]],d=(w[0]*u[1]-w[1]*u[0])/det,t=(w[0]*n[1]-w[1]*n[0])/det
    if(d>=0&&d<=reach&&t>=0&&t<=1&&(!best||d<best.d))best={d,id}
  }
  return best
}
// Drop points that lie within 12 cm of a straight wall.
function simplify(l){
  if(l.length<3)return l
  const [a,b]=[l[0],l.at(-1)],d=dist(a,b)
  let far=0,k=0
  l.forEach((p,i)=>{const e=d?Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/d:0;if(e>far){far=e;k=i}})
  return far>.12?[...simplify(l.slice(0,k+1)),...simplify(l.slice(k)).slice(1)]:[a,b]
}
const step=.25
const JE=line(426129060),MO=line(23994451)
const moral=MO.slice(0,MO.findIndex(p=>Math.abs(p[0]-66)<.2)+1)
const J=JE,M=[...moral].reverse()
// Clear lines of sight across the other street are not fronts.
const plans={
  JE1:{name:'Jerusalén, Mercaderes to Moral',axis:J,from:4,to:J=>length(J)-7,sides:{W:['west',-1],E:['east',1]}},
  MOE:{name:'Moral, San Francisco to Jerusalén',axis:M,from:6.5,to:M=>length(M)-3,sides:{P:['plaza side',1],F:['far side',-1]}},
}
const nodesWith=t=>map.nodes.filter(n=>n.tags&&t(n.tags))
const segments={}
for(const [id,s] of Object.entries(plans)){
  const sides={}
  for(const [code,[label,sign]] of Object.entries(s.sides)){
    const rows=[]
    for(let m=s.from;m<=s.to(s.axis);m+=step){
      const {p,t}=along(s.axis,m),n=[-t[1]*sign,t[0]*sign]
      const h=wall(p,n,10)
      rows.push({m,d:h?.d,id:h?.id,q:h&&[p[0]+n[0]*h.d,p[1]+n[1]*h.d]})
    }
    const runs=[]
    for(const w of rows){
      const last=runs.at(-1)
      if(last&&last.id===w.id)last.rows.push(w)
      else runs.push({id:w.id,rows:[w]})
    }
    while(runs[0]&&!runs[0].id)runs.shift()
    while(runs.at(-1)&&!runs.at(-1).id)runs.pop()
    // A sudden step in depth is the side wall of a neighbour, not a front.
    for(const {rows} of runs)for(const [i,j] of [[0,1],[-1,-2]])while(rows.length>2&&Math.abs(rows.at(i).d-rows.at(j).d)>.5)i?rows.pop():rows.shift()
    let k=0
    const fronts=runs.filter(r=>r.id).map(({id:osm,rows})=>{
      const b=outlines.find(o=>o.id===osm),ds=rows.map(r=>r.d)
      return {code:code+ ++k,outline:osm,from:r1(rows[0].m),to:r1(rows.at(-1).m),line:simplify(rows.map(r=>r.q)).map(pt),
        fromAxis:[r1(Math.min(...ds)),r1(Math.max(...ds))],levels:b.tags['building:levels']??null,heightTag:b.tags.height??null,name:b.tags.name??null}
    })
    const gaps=runs.filter(r=>!r.id).map(({rows})=>({from:r1(rows[0].m-step),to:r1(rows.at(-1).m+step),length:r1(rows.length*step+step)})).filter(g=>g.length>=.5)
    sides[code]={label,fronts,gaps}
  }
  segments[id]={name:s.name,mappedLength:r1(length(s.axis)),axis:s.axis.map(pt),sides}
}
// Address and business points, given to the nearest side within 25 m of the axis.
const project=(l,q)=>{
  let base=0,best
  for(let i=1;i<l.length;i++){
    const [a,b]=[l[i-1],l[i]],d=dist(a,b),t=[(b[0]-a[0])/d,(b[1]-a[1])/d]
    const m=Math.min(d,Math.max(0,(q[0]-a[0])*t[0]+(q[1]-a[1])*t[1])),p=[a[0]+t[0]*m,a[1]+t[1]*m],e=dist(p,q)
    if(!best||e<best.e)best={e,m:base+m,side:Math.sign(t[0]*(q[1]-p[1])-t[1]*(q[0]-p[0]))}
    base+=d
  }
  return best
}
const street={JE1:/^(calle )?jerusal[eé]n$/i,MOE:/^(calle )?moral$/i}
for(const [id,s] of Object.entries(segments))s.places=nodesWith(t=>street[id].test(t['addr:street']??'')||!t['addr:street']&&t.name&&(t.shop||t.amenity||t.office||t.tourism)).map(n=>{
  const q=at.get(n.id),h=project(plans[id].axis,q),code=Object.entries(plans[id].sides).find(([,v])=>v[1]===h.side)?.[0]
  return {node:n.id,number:n.tags['addr:housenumber']??null,side:code,at:r1(h.m),xz:q.map(r1),name:n.tags.name??null,
    kind:n.tags.shop??n.tags.amenity??n.tags.tourism??n.tags.office??null,checked:n.tags.check_date??null,off:h.e}
}).filter(p=>p.off<18&&p.at>4&&p.at<length(plans[id].axis)-2&&(id!=='MOE'||+(p.number??0)<200)).sort((a,b)=>a.at-b.at).map(({off,...p})=>p)
const equipment=nodesWith(t=>/^(traffic_signals|crossing)$/.test(t.highway??'')||t.man_made==='surveillance').flatMap(n=>{
  const q=at.get(n.id),near=[J,M].some(l=>project(l,q).e<8)
  return near?[{node:n.id,xz:q.map(r1),kind:n.tags.highway??n.tags.man_made,kerb:n.tags.kerb??null,marked:n.tags['crossing:markings']??(n.tags.crossing==='marked'?'yes':null)}]:[]
})

// Tie-ins. Length still to open, measured on the mapped axis from each rail.
const mRail=game.mercaderes.rail,eRail=game.moral.rail
const meets=(l,k,v)=>{let base=0;for(let i=1;i<l.length;i++){const [a,b]=[l[i-1],l[i]],t=(v-a[k])/(b[k]-a[k]);if(t>=0&&t<=1)return base+t*dist(a,b);base+=dist(a,b)}}
const mJ=meets(J,1,mRail.at),mM=meets(M,0,eRail.at)
const freshJ=length(J)-mJ,freshM=length(M)-mM
const look=(p,n)=>{const h=wall(p,n,14);return h?[p[0]+n[0]*h.d,p[1]+n[1]*h.d]:null}
// Mapped width beside each rail.
const tie={
  JE1:{at:pt(along(J,mJ).p),railWidth:r2(mRail.hi-mRail.lo),gameWalls:[mRail.lo,mRail.hi],mappedWalls:[-1,1].map(s=>r2(look([J[0][0]+.3,mRail.at],[s,0])[0]))},
  MOE:{at:pt(along(M,mM).p),railWidth:r2(eRail.hi-eRail.lo),gameWalls:[eRail.hi,eRail.lo],mappedWalls:[1,-1].map(s=>r2(look([eRail.at,M[0][1]],[0,s])[1]))},
}
for(const t of Object.values(tie)){t.mappedWidth=r2(Math.abs(t.mappedWalls[0]-t.mappedWalls[1]));t.shift=t.gameWalls.map((g,i)=>r2(t.mappedWalls[i]-g))}
// Closures for the two streets that stay shut, 12 m past the junction centre line walls.
const north=-202,eastX=208
const nAxis=line(419750905),sAxis=line(62002254)
const nx=along(nAxis,meets(nAxis,1,north)).p,sx=along([...sAxis].reverse(),meets([...sAxis].reverse(),0,eastX)).p
const closures=[
  {id:'jerusalen-2',street:'Jerusalén after Moral',axis:'z',at:north,lo:r2(look(nx,[-1,0])[0]),hi:r2(look(nx,[1,0])[0])},
  {id:'san-jose',street:'San José',axis:'x',at:eastX,lo:r2(look(sx,[0,-1])[1]),hi:r2(look(sx,[0,1])[1])},
].map(c=>({...c,width:r1(c.hi-c.lo),status:'proposal'}))
// Outline corners around the crossing with Moral.
const corner=(id,x,z)=>{const o=outlines.find(b=>b.id===id).ring;return pt(o.reduce((p,q)=>Math.hypot(q[0]-x,q[1]-z)<Math.hypot(p[0]-x,p[1]-z)?q:p))}
const corners={
  'Mercaderes, west':corner(509994714,180,-69),'Mercaderes, east':corner(328275271,193,-72),
  'Moral, plaza side west':corner(402181806,184,-177),'Moral, plaza side east':corner(409187502,196,-178),
  'Moral, far side west':corner(405342480,184,-194),'Moral, far side east':corner(534024836,190,-188),
}
// Widths between fronts where both sides are mapped.
const widths=Object.fromEntries(Object.entries(plans).map(([id,s])=>{
  const start=id==='JE1'?mJ:mM,rows=[]
  for(let m=start;m<=s.to(s.axis);m+=1){
    const {p,t}=along(s.axis,m),a=wall(p,[-t[1],t[0]],10),b=wall(p,[t[1],-t[0]],10)
    if(a&&b)rows.push({m:r1(m),width:r1(a.d+b.d)})
  }
  const w=rows.map(r=>r.width).sort((a,b)=>a-b)
  return [id,{narrowest:w[0],middle:w[w.length>>1],widest:w.at(-1),narrowestAt:rows.find(r=>r.width===w[0]).m,stations:rows.length}]
}))
// Proposed kerbs. Road widths are today's: 5 m at the Mercaderes corner, 6 m on Moral.
const offset=(l,d,a,b)=>{
  const ms=[a];let base=0
  for(let i=1;i<l.length;i++){base+=dist(l[i-1],l[i]);if(base>a+.1&&base<b-.1)ms.push(base)}
  return [...ms,b].map(m=>{const {p,t}=along(l,m);return pt([p[0]-t[1]*d,p[1]+t[0]*d])})
}
// The mapped cycle lane reaches 2.65 m east of the axis near Moral.
const half=game.mercaderes.roadHalf,eastHalf=2.7,crossRoad=[-187.8,-181.8]
const endJ=length(J)-7
const kerbs={
  JE1:{west:offset(J,-half,mJ,endJ),east:offset(J,eastHalf,mJ,endJ),road:r1(half+eastHalf)},
  MOE:{plaza:[[eRail.at,game.moral.axis[1]+game.moral.roadHalf],[eRail.at+10,crossRoad[1]],[180,crossRoad[1]]].map(pt),
    far:[[eRail.at,game.moral.axis[1]-game.moral.roadHalf],[eRail.at+10,crossRoad[0]],[180,crossRoad[0]]].map(pt),road:6},
}
const least=(id,code,kerbAt)=>r1(Math.min(...segments[id].sides[code].fronts.flatMap(f=>f.line.map(p=>kerbAt(f,p)).filter(Number.isFinite))))
const sidewalks={
  JE1:{west:least('JE1','W',(f,p)=>p[1]<mRail.at?project(J,p).e-half:NaN),east:least('JE1','E',(f,p)=>p[1]<mRail.at?project(J,p).e-eastHalf:NaN)},
  MOE:{plaza:least('MOE','P',(f,p)=>p[0]>eRail.at+10?p[1]-crossRoad[1]:NaN),far:least('MOE','F',(f,p)=>p[0]>eRail.at+10?crossRoad[0]-p[1]:NaN)},
}
// Heights.
const a=game.mercaderes.height.road,b=game.moral.height.road,cross=game.grades['Moral between Santa Catalina and San Francisco']
const heights={status:'game estimate, not measured',mercaderesRail:a,moralRail:b,difference:r2(b-a),route:r1(freshJ+freshM),
  evenGrade:Math.round((b-a)/(freshJ+freshM)*1e5)/1e5,jerusalenOnlyGrade:Math.round((b-a)/freshJ*1e5)/1e5,
  proposal:'all of the rise on Jerusalén, Moral level',today:game.grades,
  ifMoralKeptItsCrossSlope:{note:'Thought experiment only. Moral falls west of San Francisco in the game. If it rose at the same rate to Jerusalén:',
    cornerHeight:r2(b+cross*freshM),jerusalenGrade:Math.round((b+cross*freshM-a)/freshJ*1e4)/1e4}}
const tags=(id,...k)=>Object.fromEntries(k.map(x=>[x,way(id).tags[x]??null]))
const hash=n=>createHash('sha256').update(readFileSync(url(n))).digest('hex')
const data={attribution:map.attribution,retrieved:map.retrieved,frame:'arequipa-fountain-v1, metres, X right, negative Z away from the plaza past the Cathedral',
  inputs:{'osm.json':hash('osm.json'),'game.json':hash('game.json')},
  mapped:{
    JE1:{...segments.JE1,traffic:{towards:'Moral (−Z)',...tags(426129060,'oneway','lanes','surface','bus','hgv','maxspeed')},
      cycleway:{line:line(1171478799).map(pt),...tags(1171478799,'width','surface')},widths:widths.JE1},
    MOE:{...segments.MOE,traffic:{towards:'San Francisco (−X)',...tags(23994451,'oneway','lanes','surface','maxspeed')},widths:widths.MOE},
    corners,equipment},
  game:{...game,tie,open:{JE1:r1(freshJ),MOE:r1(freshM)}},
  estimated:{heights},
  proposed:{note:'Road and sidewalk widths copied from streets already in the game. Replace them when photographs or paces are available.',
    kerbs,narrowestSidewalk:sidewalks,closures},
  unknown:['real heights and slopes','sidewalk and roadway widths','kerb heights and ramps','door and shop thresholds','front lines across the gaps','street lamps, poles and signs','what each side looks like beyond the linked photographs'],
}

// Plan, seven pixels per metre.
const K=7,X0=54,X1=226,Z0=-214,Z1=-52,W=(X1-X0)*K,H=(Z1-Z0)*K,top=64,foot=172
const P=([x,z])=>[(x-X0)*K,(z-Z0)*K+top].map(v=>Math.round(v*10)/10),path=l=>l.map(p=>P(p).join()).join(' ')
const poly=(l,a)=>`<polyline points="${path(l)}" ${a}/>`
const label=(p,s,a='')=>{const [x,y]=P(p);return `<text x="${x}" y="${y}" ${a}>${s}</text>`}
const upright=(p,s,a='')=>{const [x,y]=P(p);return `<text x="${x}" y="${y}" transform="rotate(-90 ${x} ${y})" ${a}>${s}</text>`}
const rail=c=>c.axis==='x'?[[c.at,c.lo],[c.at,c.hi]]:[[c.lo,c.at],[c.hi,c.at]]
const arrow=(p,deg)=>{const [x,y]=P(p);return `<path d="M-13-8 13 0-13 8-8 0Z" transform="translate(${x} ${y}) rotate(${deg})" fill="#1f2933"/>`}
const all=Object.values(segments).flatMap(s=>Object.values(s.sides))
const gapLines=Object.entries(segments).flatMap(([,s])=>Object.values(s.sides).flatMap(({fronts,gaps})=>gaps.map(g=>{
  const p=fronts.findLast(f=>f.to<=g.from+.3),n=fronts.find(f=>f.from>=g.to-.3);return [p.line.at(-1),n.line[0]]})))
const mid=f=>{const l=f.line;return along(l,length(l)/2).p}
const push={W:[-2.6,0],E:[2.6,0],P:[0,2.6],F:[0,-2.6]}
const fronts=all.flatMap(s=>s.fronts)
const badge=f=>{const m=mid(f),o=push[f.code[0]],[x,y]=P([m[0]+o[0],m[1]+o[1]]);return `<g transform="translate(${x} ${y})"><rect x="-14" y="-10" width="28" height="20" rx="5" fill="#0f5e59"/><text y="5" fill="#fff" text-anchor="middle" font-size="14" font-weight="bold">${f.code}</text></g>`}
const key=(x,y,mark,s)=>`<g transform="translate(${x} ${y})">${mark}<text x="44" y="5">${s}</text></g>`
const bar=(a)=>`<path d="M0 0H34" fill="none" ${a}/>`
const L=top+H+28
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${top+H+foot}" width="${W}" height="${top+H+foot}" font-family="Arial,Helvetica,sans-serif" fill="#1f2933">
<title>Jerusalén and Moral east, first two blocks</title>
<rect width="100%" height="100%" fill="#fbf8f1"/>
<text x="18" y="30" font-size="24" font-weight="bold">Jerusalén and Moral east, the first two blocks to open</text>
<text x="18" y="51" font-size="14">REF_15 · plaza metres · codes match the README · the plaza lies towards the bottom left</text>
<clipPath id="c"><rect y="${top}" width="${W}" height="${H}"/></clipPath>
<g clip-path="url(#c)">
<g fill="#e4dccd" stroke="#c4b9a4">${outlines.map(o=>`<polygon points="${path(o.ring)}"/>`).join('')}</g>
<g fill="none" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="7 5">${[...Object.values(kerbs.JE1),...Object.values(kerbs.MOE)].filter(Array.isArray).map(l=>poly(l,'')).join('')}</g>
<g fill="none" stroke="#15803d" stroke-width="10" stroke-opacity=".28">${poly(line(1171478799),'')}</g>
<g fill="none" stroke="#5b6672" stroke-width="1.6" stroke-dasharray="14 4 3 4">${[J,MO.slice(0,7),nAxis.slice(0,3),sAxis.slice(-6),line(110815337).slice(0,4),line(532762161),line(1186024101)].map(l=>poly(l,'')).join('')}</g>
<g fill="none" stroke="#0f5e59" stroke-width="5">${fronts.map(f=>poly(f.line,'')).join('')}</g>
<g fill="none" stroke="#dc2626" stroke-width="3.5" stroke-dasharray="3 5">${gapLines.map(l=>poly(l,'')).join('')}</g>
<g fill="none" stroke="#111827" stroke-width="4">${[...Object.values(game.mercaderes.walls),...Object.values(game.moral.walls)].map(l=>poly(l,'')).join('')}</g>
<g stroke="#dc2626" stroke-width="7">${[mRail,eRail].map(c=>poly(rail(c),'')).join('')}</g>
<g stroke="#ea580c" stroke-width="7" stroke-dasharray="12 5">${closures.map(c=>poly(rail(c),'')).join('')}</g>
${equipment.map(e=>{const [x,y]=P(e.xz);return e.kind==='traffic_signals'?`<circle cx="${x}" cy="${y}" r="7" fill="#facc15" stroke="#1f2933"/>`:e.kind==='crossing'?`<path d="M${x-6} ${y-6}h12v12h-12z" fill="#fff" stroke="#1f2933"/>`:''}).join('')}
${arrow([184.2,-150],-90)}${arrow([184.2,-108],-90)}${arrow([160,-184.2],180)}${arrow([112,-184.2],180)}
${fronts.map(badge).join('')}
<g font-size="16" font-weight="bold" paint-order="stroke" stroke="#fbf8f1" stroke-width="4">
${upright([187.7,-139],'Jerusalén','text-anchor="middle"')}${label([136,-182.3],'Moral','text-anchor="middle"')}${label([213,-183.6],'San José','text-anchor="middle"')}${label([206,-62.5],'Mercaderes','text-anchor="middle"')}${upright([64.4,-150],'San Francisco','text-anchor="middle"')}
</g>
<g font-size="13" fill="#7a4b12" text-anchor="middle" font-weight="bold">${label([206,-85],'SUNAT')}${label([85.5,-160],'Archbishop’s')}${label([85.5,-157.6],'palace')}${label([169.5,-201],'Caja Sullana')}${label([171.7,-81],'Mifarma')}</g>
<g font-size="13" fill="#b91c1c" text-anchor="end" font-weight="bold" paint-order="stroke" stroke="#fbf8f1" stroke-width="4">${label([179,-83.4],'rail today')}</g>
<g font-size="13" fill="#b91c1c" font-weight="bold" paint-order="stroke" stroke="#fbf8f1" stroke-width="4">${label([91.2,-182.5],'rail today')}</g>
<g font-size="13" fill="#c2410c" font-weight="bold" paint-order="stroke" stroke="#fbf8f1" stroke-width="4">${label([191,-205.6],'stays shut')}${label([209.4,-186.6],'stays shut')}</g>
<g font-size="12" fill="#52606d">${[60,80,100,120,140,160,180,200,220].map(x=>{const [u]=P([x,0]);return `<path d="M${u} ${top}v8" stroke="#52606d"/><text x="${u+3}" y="${top+12}">${x}</text>`}).join('')}${[-200,-180,-160,-140,-120,-100,-80,-60].map(z=>{const [,v]=P([0,z]);return `<path d="M0 ${v}h8" stroke="#52606d"/><text x="11" y="${v+4}">${z}</text>`}).join('')}</g>
</g>
<rect y="${top}" width="${W}" height="${H}" fill="none" stroke="#9aa5b1"/>
<g font-size="14.5">
${key(18,L,bar('stroke="#0f5e59" stroke-width="5"'),'Building front, mapped')}
${key(18,L+26,bar('stroke="#dc2626" stroke-width="3.5" stroke-dasharray="3 5"'),'Gap in the map, front unknown')}
${key(18,L+52,bar('stroke="#5b6672" stroke-width="1.6" stroke-dasharray="14 4 3 4"'),'Street line, mapped')}
${key(18,L+78,bar('stroke="#15803d" stroke-width="10" stroke-opacity=".28"'),'Cycle lane 1.5 m, mapped')}
${key(360,L,bar('stroke="#111827" stroke-width="4"'),'Wall in the game today')}
${key(360,L+26,bar('stroke="#dc2626" stroke-width="7"'),'Rail to remove')}
${key(360,L+52,bar('stroke="#ea580c" stroke-width="7" stroke-dasharray="12 5"'),'Rail to add, proposal')}
${key(360,L+78,bar('stroke="#1d4ed8" stroke-width="2" stroke-dasharray="7 5"'),'Kerb, proposal only')}
${key(680,L,'<path d="M-13-8 13 0-13 8-8 0Z" transform="translate(17 0)" fill="#1f2933"/>','One-way traffic, mapped')}
${key(680,L+26,'<circle cx="17" r="7" fill="#facc15" stroke="#1f2933"/>','Traffic lights, mapped')}
${key(680,L+52,'<path d="M11-6h12v12h-12z" fill="#fff" stroke="#1f2933"/>','Pedestrian crossing, mapped')}
${key(680,L+78,`<path d="M0-4v8h${10*K}v-8" fill="none" stroke="#1f2933" stroke-width="2"/>`,'').replace('<text x="44" y="5">','<text x="80" y="5">10 m')}
</g>
<text x="18" y="${L+116}" font-size="12" fill="#52606d">${map.attribution} · retrieved ${map.retrieved}</text>
<text x="18" y="${L+134}" font-size="12" fill="#52606d">Not a survey. Heights are not shown because none are measured.</text>
</svg>
`
if(out)mkdirSync(out,{recursive:true})
writeFileSync(out?out+'/jerusalen.json':url('jerusalen.json'),JSON.stringify(data,null,1)+'\n')
writeFileSync(out?out+'/plan.svg':url('../../../tasks/evidence/REF_15/plan.svg'),svg)
if(!out){
  for(const [id,s] of Object.entries(segments)){
    console.log(id,s.mappedLength,data.game.open[id],JSON.stringify(widths[id]),JSON.stringify(tie[id]))
    for(const [c,v] of Object.entries(s.sides)){console.table(v.fronts.map(f=>({...f,line:f.line.map(p=>p.map(r1).join()).join(' ')})));console.log('gaps',JSON.stringify(v.gaps))}
    console.log(s.places.map(p=>[p.side,p.number,p.name??p.kind,p.at].join(' ')).join('; '))
  }
  console.log(corners,closures,sidewalks,heights,equipment)
}
