// The mapped streets and buildings around General Morán and San Juan de Dios, in plaza metres.
//   node tasks/evidence/REF_16/map.mjs OUT.svg
import {readFileSync,writeFileSync} from 'node:fs'
import {toGround} from '../../../tools/geo/coordinates/frame.mjs'
const map=JSON.parse(readFileSync('references/expansion/osm.json')),at=new Map(map.nodes.map(n=>[n.id,toGround([n.lat,n.lon],'WGS84')]))
const X=[50,216],Z=[-72,84],k=7,px=(x,z)=>`${((x-X[0])*k).toFixed(1)},${((z-Z[0])*k).toFixed(1)}`
let svg=''
for(const w of map.ways){
  const l=w.nodes.map(n=>at.get(n)).filter(Boolean)
  if(!l.some(p=>p[0]>X[0]&&p[0]<X[1]&&p[1]>Z[0]&&p[1]<Z[1]))continue
  const line=l.map(p=>px(...p)).join(' '),[cx,cz]=l.reduce((a,p)=>[a[0]+p[0]/l.length,a[1]+p[1]/l.length],[0,0])
  if(w.tags.building)svg+=`<polygon points="${line}" fill="#ddc" stroke="#333"/><text x="${(cx-X[0])*k}" y="${(cz-Z[0])*k}" font-size="13">${w.id%1e5}</text>`
  else if(w.tags.highway)svg+=`<polyline points="${line}" fill="none" stroke="#c33" stroke-width="2"/>`
  else continue
  console.log(w.tags.building?'building':'street  ',w.id,w.tags.name??'',w.tags.highway??'',w.tags['building:levels']??'',w.tags.oneway??'','|',l.filter(p=>p[0]>40&&p[0]<230&&p[1]>-90&&p[1]<140).map(p=>p.map(v=>v.toFixed(2)).join(',')).join('  '))
}
for(let x=60;x<=210;x+=10)svg+=`<text x="${(x-X[0])*k}" y="12" font-size="12" fill="blue">${x}</text>`
for(let z=-70;z<=80;z+=10)svg+=`<text x="0" y="${(z-Z[0])*k}" font-size="12" fill="blue">${z}</text>`
writeFileSync(process.argv[2],`<svg xmlns="http://www.w3.org/2000/svg" width="${(X[1]-X[0])*k}" height="${(Z[1]-Z[0])*k}" style="background:#fff">${svg}</svg>`)
