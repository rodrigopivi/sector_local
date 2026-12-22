// Plan of actual section edges. Suppress sidewalk fills at the junctions,
// where only the relief samples describe the flares and lowered curbs.
export function plan({streets,junctions}){
  const paths=[]
  const colour=y=>'hsl('+Math.round(204-167*(y+.61)/1.72)+' 54% 43%)'
  const pair=([x,,z])=>x.toFixed(2)+','+z.toFixed(2)
  for(const {rows} of streets){
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1].vertices,b=rows[i].vertices
      const path=[a[0],a.at(-1),b.at(-1),b[0]].map(pair).join(' ')
      paths.push(`<polygon points="${path}" fill="${colour(Math.min(...a.map(p=>p[1])))}" stroke="${colour(Math.min(...a.map(p=>p[1])))}"/>`)
    }
  }
  const dot=(x,z)=>`<circle cx="${x}" cy="${z}" r="2.15" fill="#fff" stroke="#17394a" stroke-width=".6"/>`
  const labels=junctions.map(({id,centres:[[x,y,z],[u,v,w]]})=>
    `${dot(x,z)}${dot(u,w)}<text x="6" y="${w-9}" text-anchor="middle">${id.toUpperCase()}</text>
    <text x="-67" y="${z+1.6}" text-anchor="end">${(Math.abs(y)<.005?0:y).toFixed(2)} m</text>
    <text x="82" y="${w+1.6}">${v.toFixed(2)} m</text>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-112 -544 224 461" width="672" height="1383" font-family="Arial,sans-serif" font-size="5" fill="#17394a">
<rect x="-112" y="-544" width="224" height="461" fill="#faf6eb"/>
<text x="-102" y="-527" font-size="10" font-weight="bold">Arequipa · Tramo norte</text>
<text x="-102" y="-516">GEO_05   /   Cotas provisionales respecto al piso de la pileta</text>
<g stroke-width=".35" stroke-linejoin="round">${paths.join('\n')}</g>
${labels.join('\n')}
<text x="-57" y="-117" text-anchor="middle">Santa Catalina</text><text x="65" y="-117" text-anchor="middle">San Francisco</text>
<path d="M-102 -105v3h50v-3" stroke="#17394a" stroke-width=".6" fill="none"/>
<text x="-47" y="-101">50 m</text><text x="16" y="-101">Azul · bajo / Ocre · alto</text>
<text x="-102" y="-90" font-size="4.3">© OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright</text>
</svg>\n`
}
