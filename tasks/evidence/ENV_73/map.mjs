import {readFileSync,writeFileSync} from 'node:fs';import {toGround} from '../../../tools/geo/coordinates/frame.mjs'
const map=JSON.parse(readFileSync('references/expansion/osm.json')),at=new Map(map.nodes.map(n=>[n.id,toGround([n.lat,n.lon],'WGS84')]))
const X=[88,214],Z=[-462,-300],near=l=>l.some(p=>p[0]>X[0]&&p[0]<X[1]&&p[1]>Z[0]&&p[1]<Z[1])
const f=l=>l.map(p=>p.map(v=>v.toFixed(2)).join(',')).join('  ')
let svg='';const P=l=>l.map(p=>((p[0]-80)*7).toFixed(1)+','+((p[1]+465)*7).toFixed(1)).join(' ')
for(const w of map.ways){const l=w.nodes.map(n=>at.get(n));if(!near(l))continue
 if(w.tags.building){svg+=`<polygon points="${P(l)}" fill="#ddc" stroke="#333"/>`;const c=l.reduce((a,p)=>[a[0]+p[0]/l.length,a[1]+p[1]/l.length],[0,0]);svg+=`<text x="${(c[0]-80)*7}" y="${(c[1]+465)*7}" font-size="13">${w.id%1e5}</text>`
  const e=l.filter(p=>p[0]>170&&p[0]<212&&p[1]< -300&&p[1]> -462||p[1]> -450&&p[1]< -415&&p[0]>80);if(e.length)console.log('B',w.id%1e5,w.tags.name??'',w.tags['building:levels']??'','|',f(e))}
 else if(w.tags.highway){svg+=`<polyline points="${P(l)}" fill="none" stroke="#c33" stroke-width="2"/>`;console.log('H',w.id,w.tags.name,w.tags.highway,w.tags.oneway??'',w.tags.width??'',w.tags.lanes??'','|',f(l.filter(p=>p[0]>60&&p[0]<240&&p[1]<-170&&p[1]>-450)))}
 else console.log('O',w.id,JSON.stringify(w.tags).slice(0,120))}
for(let i=90;i<=210;i+=10)svg+=`<text x="${(i-80)*7}" y="12" font-size="11" fill="blue">${i}</text>`;for(let i=-460;i<=-300;i+=10)svg+=`<text x="0" y="${(i+465)*7}" font-size="11" fill="blue">${i}</text>`
writeFileSync('qa-output/ENV_73/map.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="980" height="1160" style="background:#fff">${svg}</svg>`)
