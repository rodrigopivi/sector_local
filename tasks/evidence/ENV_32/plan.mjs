// ENV_32 evidence. Run from the repository root:
//   node tasks/evidence/ENV_32/plan.mjs
// Writes plan.svg (whole route), crossing.svg (Moral at 12 px/m with ground
// heights) and summary.json from the default layout. No browser involved.
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {sanFranciscoLayout,defaultProfile}=await server.ssrLoadModule('/src/sanFrancisco/layout.ts')
await server.close()
const L=sanFranciscoLayout()
const here='tasks/evidence/ENV_32/'
const ink='#18324a',teal='#00766b',rust='#b54826',stone='#d9d2c3',walk='#c9bfa8',green='#b8dbc1',brick='#ebc2a9',grey='#9aa5ab'
const f=(v)=>+v.toFixed(2)

function svgDoc(w,h,body){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Arial,sans-serif" fill="${ink}"><rect width="100%" height="100%" fill="#faf8f1"/>\n${body.join('\n')}\n</svg>\n`
}
const poly=(pts,P,stroke,fill='none',w=1,extra='')=>`<polygon points="${pts.map(p=>P(p).map(v=>v.toFixed(1)).join(',')).join(' ')}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" ${extra}/>`
const line=(pts,P,stroke,w=1,extra='')=>`<polyline points="${pts.map(p=>P(p).map(v=>v.toFixed(1)).join(',')).join(' ')}" stroke="${stroke}" stroke-width="${w}" fill="none" ${extra}/>`
const text=(x,y,s,size=13,color=ink,anchor='start')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${s}</text>`

// Whole route at 2 px/m, −Z up, X right, as in REF_06 plan.svg.
{
  const s=2,ox=-60,oz=-70,P=p=>[ (p.x-ox)*s+20, (oz-p.z)*s+60 ]
  const body=[text(20,30,'SAN FRANCISCO    /    ENV_32 layout',22),text(20,50,'X →   −Z ↑   metres in plaza coordinates   •   provisional values in the README',12)]
  const sec=L.sections
  const band=(i,j,fill)=>poly([...sec.map(q=>({x:q.edges[i],z:q.z})),...sec.slice().reverse().map(q=>({x:q.edges[j],z:q.z}))],P,'none',fill)
  body.push(band(0,1,walk),band(1,2,stone),band(2,3,walk))
  for(const c of L.crossings){
    body.push(poly([{x:c.road.x0,z:c.road.z0},{x:c.road.x1,z:c.road.z0},{x:c.road.x1,z:c.road.z1},{x:c.road.x0,z:c.road.z1}],P,'none',stone))
    for(const k of c.closures)body.push(line([{x:k.at,z:k.lo},{x:k.at,z:k.hi}],P,rust,3))
    body.push(text(P({x:c.zone.x1+16,z:c.z})[0],P({x:0,z:c.z})[1]+4,`${c.name}${c.traffic?'  ← one way':''}`,13))
  }
  for(const fr of L.frontages)body.push(poly(fr.footprint,P,ink,'#e9e4d8',.6))
  for(const p of L.planters)body.push(poly([...p.outer,...p.inner.slice().reverse()],P,'none','#c0504d'))
  body.push(poly(L.park.footprint,P,ink,green,.8),poly(L.church.footprint,P,ink,brick,.8))
  body.push(line(L.church.enclosure.map(p=>({x:Math.min(p.x,110),z:Math.max(p.z,-495)})),P,grey,1,'stroke-dasharray="4 3"'))
  for(const w of L.park.walks)body.push(line(w.filter(p=>p.z>=-495),P,grey,3))
  const pathColour={'centre':teal,'forecourt':teal,'park-link':teal}
  for(const p of L.paths)if(pathColour[p.id])body.push(line(p.samples,P,teal,1.5,'stroke-dasharray="6 4"'))
  body.push(line(L.route.filter(v=>v.z<=-127),P,teal,1))
  for(const st of L.stations){
    const [x,y]=P(st)
    body.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${teal}"/>`,text(x-120,y+4,`${st.id}  ${f(st.distance)} m`,11,teal))
  }
  for(const cam of L.cameras){
    const [x,y]=P({x:cam.position[0],z:cam.position[2]})
    body.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${rust}"/>`)
  }
  const gate=L.cameras[0],t=L.church.tower
  body.push(line([{x:gate.position[0],z:gate.position[2]},{x:t.x,z:t.z}],P,rust,.8,'stroke-dasharray="2 3"'))
  body.push(text(20,940,L.attribution+'  •  REF_06 frozen extract 2026-12-17',11))
  writeFileSync(here+'plan.svg',svgDoc(560,960,body))
}

// Moral crossing at 12 px/m with ground heights shaded.
{
  const c=L.crossings[0],s=12,x0=c.zone.x0-16,z1=c.zone.z1+8
  const P=p=>[(p.x-x0)*s+20,(z1-p.z)*s+60]
  const body=[text(20,30,'Moral crossing  •  12 px/m  •  shading = height above the cobbles (0–9.5 cm)',16)]
  const base=L.section(c.z).street
  for(let z=z1;z>c.zone.z0-8;z-=.5)for(let x=x0;x<c.zone.x1+16;x+=.5){
    const h=L.height(x,z)
    if(h===undefined)continue
    const k=Math.round(200-110*(h-base)/defaultProfile.curbHeight)
    const [px,py]=P({x,z})
    body.push(`<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="6" height="6" fill="rgb(${k},${k},${k+18})"/>`)
  }
  for(const k of c.corners){
    const [x,y]=P(k.centre)
    body.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k.radius*s}" stroke="${rust}" fill="none" stroke-dasharray="3 3"/>`)
    const [bx,by]=P(k.building)
    body.push(`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="3" fill="${ink}"/>`,text(bx+(k.side==='left'?-8:8),by+(k.near?-6:14),`${k.id} ${f(k.clearance)} m`,11,ink,k.side==='left'?'end':'start'))
  }
  for(const p of L.planters)if(p.outer.some(o=>o.z<z1 && o.z>c.zone.z0-8))body.push(poly([...p.outer,...p.inner.slice().reverse()],P,'none','#c0504d','1','opacity=".55"'))
  body.push(line([{x:x0+1,z:c.z},{x:c.zone.x1+15,z:c.z}],P,teal,1.5,'marker-end="url(#a)"'))
  body.push('<defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M10 0 L0 5 L10 10 z" fill="#00766b"/></marker></defs>')
  body.push(text(P({x:x0+1,z:c.z})[0],P({x:0,z:c.z})[1]-6,'one way toward decreasing X',12,teal))
  writeFileSync(here+'crossing.svg',svgDoc(Math.ceil((c.zone.x1+16-x0)*s+40),Math.ceil((z1-c.zone.z0+8)*s+80),body))
}

const t=L.church.tower,gate=L.cameras[0]
const summary={
  attribution:L.attribution,
  profile:L.profile,
  stations:L.stations.map(s=>({...s,x:f(s.x),distance:f(s.distance)})),
  sections:Object.fromEntries([-127,-157,-185.3,-250,-307.8,-400,-426.7].map(z=>[z,{edges:L.section(z).edges.map(f),widths:Object.fromEntries(Object.entries(L.section(z).widths).map(([k,v])=>[k,f(v)]))}])),
  crossings:L.crossings.map(c=>({id:c.id,name:c.name,z:c.z,zone:c.zone,traffic:c.traffic,corners:c.corners.map(k=>({id:k.id,clearance:f(k.clearance)})),closures:c.closures.map(k=>({...k,at:f(k.at)}))})),
  narrowest:Object.fromEntries(L.paths.map(p=>[p.id,f(Math.min(...p.samples.map(s=>s.width)))])),
  narrowestBeyondBlend:f(Math.min(...L.paths[0].samples.filter(s=>s.z<=-157).map(s=>s.width))),
  route:L.route.filter((v,i)=>i<3 || v.z<=-426 || L.stations.some(st=>st.z===v.z)).map(v=>({x:f(v.x),z:f(v.z),distance:f(v.distance)})),
  // Largest ground change between neighbours 5 mm apart around each corner.
  cornerContinuity:Object.fromEntries(L.crossings.flatMap(c=>c.corners.map(k=>{
    const P=L.profile,h=.005,sx=k.side==='left'?-1:1,sz=k.near?1:-1
    const [x0,x1]=[k.building.x+sx*.5,k.centre.x-sx*(k.radius+1)].sort((a,b)=>a-b)
    const [z0,z1]=[k.building.z-sz*(P.cross[c.cross].walk+.5),k.centre.z+sz*(k.radius+.5)].sort((a,b)=>a-b)
    let worst=0
    for(let z=z0;z<z1;z+=h)for(let x=x0;x<x1;x+=h){
      const a=L.height(x,z);if(a===undefined)continue
      for(const [u,v] of [[x+h,z],[x,z+h]]){const b=L.height(u,v);if(b!==undefined)worst=Math.max(worst,Math.abs(a-b))}
    }
    return [k.id,{maxStepMm:+(worst*1000).toFixed(3),clearance:f(k.clearance)}]
  }))),
  sightlines:{
    ...Object.fromEntries(L.cameras.map(c=>[c.id,L.sightline(c.position,c.target)])),
    'gate-tower':L.sightline(gate.position,[t.x,t.height,t.z]),
  },
}
writeFileSync(here+'summary.json',JSON.stringify(summary,(k,v)=>v===Infinity?'none':v,1)+'\n')
console.log('ENV_32 plan, crossing and summary written')
