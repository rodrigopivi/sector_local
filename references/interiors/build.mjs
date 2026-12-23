// Joins the game reading, the map and the proposed café into one data file, checks the plan and draws it.
// node references/interiors/build.mjs [DATA.json PLAN.svg]
import {readFileSync,writeFileSync} from 'node:fs'
import {toGround} from '../../tools/geo/coordinates/frame.mjs'
import {cafe} from './cafe.mjs'
const here=n=>new URL(n,import.meta.url),read=n=>JSON.parse(readFileSync(here(n)))
const [data=here('interiors.json'),svg=here('../../tasks/evidence/REF_10/cafe.svg')]=process.argv.slice(2)
const game=read('game.json'),osm=read('osm.json')
const r=(v,d=2)=>+v.toFixed(d)+0
const at=new Map(osm.nodes.map(([id,lat,lon])=>[id,toGround([lat,lon],'WGS84')]))
const outline=id=>osm.ways.find(w=>w.id===id).nodes.map(n=>at.get(n)).filter(Boolean)
const box=id=>{const p=outline(id),x=p.map(q=>q[0]),z=p.map(q=>q[1]);return {x:[r(Math.min(...x),1),r(Math.max(...x),1)],z:[r(Math.min(...z),1),r(Math.max(...z),1)]}}
const size=b=>({...b,wide:r(b.x[1]-b.x[0],1),deep:r(b.z[1]-b.z[0],1)})
const strip=outline(403163808),north=outline(432927923)
const map={
  cafe:{building:box(532796440),backWing:size({x:[6.8,13.7],z:[-134.7,-130]})},
  shop:{number119:size(box(611318381)),number121:size(box(611318382))},
  courtyard:{house:box(534115321),first:size(box(404859083)),second:size(box(584470987))},
  hotel:{// three outlines close a courtyard
    streetWing:box(405340987),northWing:box(405340988),southWing:box(610260890),
    courtyard:size({x:[r(outline(405340987)[1][0],1),r(outline(405340988)[4][0],1)],z:[r(outline(405340987)[2][1],1),r(outline(405340987)[1][1],1)]})},
  convent:{path:outline(74103828).map(p=>p.map(v=>r(v,1))),
    // between the two outlines that face each other across the visitor path
    gap:(()=>{
      const edge=x=>{const [a,b]=strip.filter(p=>p[1]>-308).sort((p,q)=>p[0]-q[0]).filter((_,i,l)=>!i||i===l.length-1);return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}
      const wide=north.filter(p=>p[0]<-76&&p[0]>-88&&p[1]<-301).map(p=>p[1]-edge(p[0]))
      return {x:[-87.8,r(Math.max(...strip.map(p=>p[0])),1)],wide:[r(Math.min(...wide),1),r(Math.max(...wide),1)]}
    })()},
}
// The proposed wing must sit inside the mapped outline.
{
  const wing=outline(532796440).filter(p=>p[1]<-134).map(p=>p[0])
  const [a,b]=[Math.min(...wing),Math.max(...wing)],o=cafe.room
  if(o.x0-cafe.wall<a-.25||o.x1+cafe.wall>b+.25||o.z0-cafe.wall<Math.min(...outline(532796440).map(p=>p[1]))-.05)throw Error('Café leaves the mapped wing')
}
// Walk check: grow every obstacle by the player's radius and flood the floor from the door.
const {room:R,door:D,counter:C,shelf:S,set:T}=cafe,rad=game.player.radius
const seats=cafe.tables.map(([x,z])=>({x0:x-T.across/2,x1:x+T.across/2,z0:z-T.long/2,z1:z+T.long/2}))
const blocks=[C,S,...seats]
const free=(x,z)=>{
  const inReveal=z>R.z1-rad&&Math.abs(x-D.x)<=D.width/2-rad&&z<D.line+.5
  if(!inReveal&&!(x>=R.x0+rad&&x<=R.x1-rad&&z>=R.z0+rad&&z<=R.z1-rad))return false
  return blocks.every(b=>Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.z0-z,0,z-b.z1))>=rad)
}
const step=.05,key=(i,j)=>i+','+j,seen=new Set([key(0,0)]),queue=[[0,0]]
while(queue.length){
  const [i,j]=queue.pop()
  for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
    if(seen.has(key(a,b))||!free(D.x+a*step,D.line+b*step))continue
    seen.add(key(a,b));queue.push([a,b])
  }
}
const reach=(x,z,d)=>[...seen].some(k=>{const [i,j]=k.split(',').map(Number);return Math.hypot(D.x+i*step-x,D.line+j*step-z)<=d})
if(!reach(cafe.service.x,cafe.service.z,.1))throw Error('No way to the service point')
cafe.tables.forEach(([x,z])=>{if(!reach(x,z,1))throw Error('No way to the table at '+x+','+z)})
if(!reach(D.x,D.line,.1))throw Error('No way out')
if(D.leavesAt-D.leaf<R.z1)throw Error('The leaves swing into the room')
const mid=seats.filter(s=>s.x0>8.5),west=seats.filter(s=>s.x0<8.5)
const checks={
  areaM2:r((R.x1-R.x0)*(R.z1-R.z0),1),
  landing:{deep:r(R.z1-Math.max(...mid.map(s=>s.z1))),wide:r(C.x0-west[0].x1)},
  aisles:{tables:r(mid[0].x0-west[0].x1),counter:r(C.x0-mid[0].x1),back:r(Math.min(...seats.map(s=>s.z0))-R.z0)},
  playerWidth:2*rad,
  leavesClearRoomBy:r(D.leavesAt-D.leaf-R.z1),
  gapOutside:(()=>{const n=game.passage.nearDoor,l=Math.max(...n.filter(t=>t.x<D.x).map(t=>t.x+t.w/2)),h=Math.min(...n.filter(t=>t.x>D.x).map(t=>t.x-t.w/2));return r(h-l)})(),
  sceneryInTheWay:game.sites.cafe.visible,
  depthBeforeScenery:r(R.z1-Math.max(...Object.values(game.sites.cafe.visible).map(v=>v.z[1]))),
}
// Rough geometry, triangles drawn. Ranges are judgement, set against the game's own pieces.
const y=game.yardsticks
const cost={note:'Estimates, not measurements. Yardsticks are counted in the game.',yardsticks:y,
  cafe:{newGeometry:[3000,5000],repeatedFurniture:cafe.tables.length*y.tableAndTwoChairs+2*y.placeSetting,drawCalls:[3,5]},
  shop:{newGeometry:[4000,6000],drawCalls:[2,3]},courtyard:{newGeometry:[12000,25000],drawCalls:[2,4]},
  hotel:{newGeometry:[15000,25000],drawCalls:[4,6]},convent:{alreadyBuilt:y.conventPortalPassageAndCourt,newGeometry:[5000,8000],drawCalls:[1,2]}}
writeFileSync(data,JSON.stringify({
  note:'mapped: OpenStreetMap, errors of a metre or more. game: read from the game code. proposed: invented here. Heights are never measured.',
  attribution:osm.attribution,units:'metres, plaza frame, +X right, −Z away from the plaza, +Y up',
  mapped:map,game:game.sites,proposed:{cafe,checks},cost},null,1)+'\n')

// ---- plan ----
const k=62,X0=3.2,Z0=-136.2,W=1190,H=1070,X1=16.9,ox=30,oy=92
const X=x=>r(ox+(x-X0)*k,1),Y=z=>r(oy+(z-Z0)*k,1)
const out=[],add=s=>out.push(s)
const rect=(x0,x1,z0,z1,c,more='')=>add(`<rect class="${c}" x="${X(x0)}" y="${Y(z0)}" width="${r((x1-x0)*k,1)}" height="${r((z1-z0)*k,1)}"${more}/>`)
const text=(x,z,s,c='',anchor='middle')=>add(`<text class="${c}" x="${X(x)}" y="${Y(z)}" text-anchor="${anchor}">${s}</text>`)
const line=(x0,z0,x1,z1,c)=>add(`<line class="${c}" x1="${X(x0)}" y1="${Y(z0)}" x2="${X(x1)}" y2="${Y(z1)}"/>`)
function dimX(x0,x1,z,label,above=true){
  line(x0,z,x1,z,'dim');for(const x of [x0,x1])line(x,z-.09,x,z+.09,'dim')
  text((x0+x1)/2,z+(above?-.1:.27),label,'d')
}
function dimZ(z0,z1,x,label,right=true){
  line(x,z0,x,z1,'dim');for(const z of [z0,z1])line(x-.09,z,x+.09,z,'dim')
  text(x+(right?.1:-.1),(z0+z1)/2+.07,label,'d',right?'start':'end')
}
const w=cafe.wall
rect(3.2,X1,-126.4,-125,'stone')                                         // today's front, solid
rect(D.x-D.width/2,D.x+D.width/2,-126.4,-125,'floor')
rect(R.x0-w,R.x1+w,R.z0-w,R.z1,'wall')
rect(R.x0,R.x1,R.z0,R.z1,'floor')
rect(3.2,X1,-125,-121.2,'lane')
const v=game.sites.cafe.visible['src/streets.ts']
add(`<path class="mapped" clip-path="url(#c)" d="M${outline(532796440).map(p=>X(p[0])+' '+Y(p[1])).join('L')}"/>`)
rect(3.2,X1,v.z[0],v.z[1],'far')
// other doors in the same front
for(const o of game.sites.cafe.openings)if(o.x!==D.x&&o.x<16){line(Math.max(3.2,o.x-o.width/2),-125.02,o.x+o.width/2,-125.02,'shut');text(Math.max(3.6,o.x),-125.2,'shut','s')}
for(const t of game.passage.nearDoor)if(t.x>3&&t.x<17){
  const x0=Math.max(3.2,t.x-t.w/2),x1=Math.min(X1,t.x+t.w/2)
  rect(x0,x1,t.z-t.d/2,t.z+t.d/2,'out')
}
text(5.4,-123.08,'table','s');text(8.8,-123.08,'table','s');text(15.6,-123.08,'table','s')
// door leaves, open and their sweep
for(const s of [-1,1]){
  const h=D.x+s*D.width/2,z=D.leavesAt
  add(`<path class="sweep" d="M${X(h-s*D.leaf)} ${Y(z)}A${r(D.leaf*k,1)} ${r(D.leaf*k,1)} 0 0 ${s>0?0:1} ${X(h)} ${Y(z-D.leaf)}"/>`)
  line(h-s*.03,z,h-s*.03,z-D.leaf,'leaf')
}
rect(C.x0,C.x1,C.z0,C.z1,'wood');rect(S.x0,S.x1,S.z0,S.z1,'wood')
line(cafe.staffDoor.x0,R.z0-w/2,cafe.staffDoor.x1,R.z0-w/2,'shut')
for(const [i,[x,z]] of cafe.tables.entries()){
  rect(x-.4,x+.4,z-.4,z+.4,'wood')
  for(const s of [-1,1])add(`<circle class="wood" cx="${X(x)}" cy="${Y(z+s*.7)}" r="${r(.21*k,1)}"/>`)
  text(x,z+.08,String(i+1),'n')
}
add(`<circle class="service" cx="${X(cafe.service.x)}" cy="${Y(cafe.service.z)}" r="${r(.16*k,1)}"/>`)
add(`<path class="walk" d="M${X(10.5)} ${Y(-121.5)}L${X(10.5)} ${Y(-127.4)}L${X(11.05)} ${Y(-129.35)}"/>`)
// dimensions
dimX(R.x0,R.x1,R.z0-.62,r(R.x1-R.x0).toFixed(2))
dimZ(R.z0,R.z1,R.x0-.62,r(R.z1-R.z0).toFixed(2),false)
dimZ(-126.4,-125,R.x0-.62,'1.40',false)
dimX(8.01,9.19,-131.35,checks.aisles.tables.toFixed(2))
dimX(10.01,C.x0,-131.35,checks.aisles.counter.toFixed(2))
dimX(C.x1,S.x0,-131.35,r(S.x0-C.x1).toFixed(2))
dimX(west[0].x1,C.x0,-127.7,checks.landing.wide.toFixed(2),false)
dimX(D.x-D.width/2,D.x+D.width/2,-124.72,'',false);text(9.5,-124.68,D.width.toFixed(2),'d','end')
dimX(9.84,14.56,-122.25,checks.gapOutside.toFixed(2),false)
// words
text(9.35,-126.9,'Landing, kept clear','s')
text(8.8,-133.95,'Public area, fictional room','s')
add(`<text class="s" transform="translate(${X(11.95)} ${Y(-132.6)}) rotate(-90)" text-anchor="middle" dy="4">Counter</text>`)
add(`<text class="s" transform="translate(${X(13.2)} ${Y(-132.4)}) rotate(-90)" text-anchor="middle" dy="4">Shelves</text>`)
text(4.95,-130.9,'Background','s');text(4.95,-131.15+.55,'houses today','s')
text(13.2,-121.45,'Pasaje de la Catedral','b','start')
text(3.45,-125.6,'Today’s front, solid','s','start')
// side panel
const px=905;let py=112
const row=(s,c='p')=>{add(`<text class="${c}" x="${px}" y="${py}">${s}</text>`);py+=c==='h'?24:20}
const key2=(c,s)=>{add(`<rect class="${c}" x="${px}" y="${py-12}" width="24" height="14"/>`);add(`<text class="p" x="${px+34}" y="${py}">${s}</text>`);py+=24}
row('How sure','h')
key2('stone','Today’s front, from the game');key2('mapped','Mapped building outline');key2('floor','Proposed, fictional')
key2('far','Scenery to move first');py+=12
row('Door','h');row('X 10.50, Z −125.00');row('Faces the Cathedral (+Z)');row('Two leaves of 0.92 m, opening');row('inward inside the thick wall');py+=12
row('Heights, metres','h');row('Passage floor 0.035 (game)');row('Room floor 0.12 (proposed),');row('level with today’s door sill');row('Ceiling 5.00 (proposed)');row('Nothing here is measured');py+=12
row('Room','h');row(`${checks.areaM2} m², 5 tables, 10 seats`);row(`Narrowest public aisle ${checks.aisles.tables.toFixed(2)} m`);row(`Player is ${checks.playerWidth.toFixed(2)} m wide`);py+=12
row('Marks','h')
add(`<circle class="service" cx="${px+12}" cy="${py-5}" r="9"/><text class="p" x="${px+34}" y="${py}">Waiter’s service point</text>`);py+=24
add(`<line class="shut" x1="${px}" y1="${py-5}" x2="${px+24}" y2="${py-5}"/><text class="p" x="${px+34}" y="${py}">Door that stays shut</text>`);py+=24
add(`<line class="walk" x1="${px}" y1="${py-5}" x2="${px+24}" y2="${py-5}"/><text class="p" x="${px+34}" y="${py}">Way in and out</text>`)
const bar=H-26
add(`<line class="dim" x1="${ox}" y1="${bar}" x2="${ox+2*k}" y2="${bar}"/><text class="d" x="${ox+2*k+10}" y="${bar+4}">2 m</text>`)
add(`<path class="arrow" d="M${ox+250} ${bar+8}v-26m-6 9l6 -9l6 9"/><text class="d" x="${ox+264}" y="${bar+4}">away from the plaza (−Z)</text>`)
writeFileSync(svg,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t s">
<title id="t">Pilot café plan, Pasaje de la Catedral</title>
<desc id="s">Fictional room of 6.20 by 7.95 metres behind the door at X 10.5, Z minus 125.</desc>
<style>
svg{background:#fbf8f2;font-family:Helvetica,Arial,sans-serif;fill:#2b2723}
.stone{fill:#cfc3ae}.wall{fill:#7d6f60}.floor{fill:#fff;stroke:#b9ab97;stroke-width:1}.lane{fill:#ece5d8}
.mapped{fill:none;stroke:#2f6f8f;stroke-width:2.5;stroke-dasharray:9 5}
.far{fill:#c8503c;fill-opacity:.17;stroke:#c8503c;stroke-width:1.5;stroke-dasharray:4 4}
.wood{fill:#d9b98a;stroke:#8a6a3f;stroke-width:1}.out{fill:#ddd3c0;stroke:#9c8f7a;stroke-width:1}
.shut{stroke:#a3342a;stroke-width:4;fill:none}.leaf{stroke:#5b3b22;stroke-width:5}.sweep{fill:none;stroke:#5b3b22;stroke-width:1;stroke-dasharray:3 3}
.service{fill:#3d8b5f}.walk{fill:none;stroke:#3d8b5f;stroke-width:3;stroke-dasharray:2 6;stroke-linecap:round}
.dim{stroke:#2b2723;stroke-width:1.2}.arrow{fill:none;stroke:#2b2723;stroke-width:1.6}
text{font-size:14px}.d{font-size:13px;font-weight:600}.s{font-size:13px;fill:#574d42}.n{font-size:13px;font-weight:600}.b{font-size:15px;font-weight:600}
.h{font-size:15px;font-weight:700}.p{font-size:14px}.title{font-size:23px;font-weight:700}
</style>
<rect width="${W}" height="${H}" fill="#fbf8f2"/>
<text class="title" x="${ox}" y="40">Pilot café, plan</text>
<text class="p" x="${ox}" y="64">A fictional café behind an existing door of Pasaje de la Catedral. Metres. Map lines © OpenStreetMap contributors.</text>
<clipPath id="c"><rect x="${X(3.2)}" y="${Y(-136)}" width="${r((X1-3.2)*k,1)}" height="${r(15*k,1)}"/></clipPath>
${out.join('\n')}
</svg>
`)
console.log(JSON.stringify(checks,null,1))
