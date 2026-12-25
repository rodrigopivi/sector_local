// The ways people really went, seen from above, before and after.   node tasks/evidence/ENG_13/plan.mjs OLD OUT.jpg
import {writeFileSync} from 'node:fs'
import {open,town} from './measure.mjs'
import {chromium} from '../../../tools/chrome.mjs'
const versions=[['Before',await open(process.argv[2])],['After',await open('.')]],W=600,H=330,out=[]
const spots=[['Morán, south pavement',138.9,61.2,9,'moran-south'],['Chili, south pavement',-440.1,-552,9,'chili-south-3'],['Jerusalén, past Moral',109,-303,9,'jerusalen-norte-plaza']]
const text=(x,y,s,size=14,more='')=>`<text x="${x}" y="${y}" font-size="${size}" font-family="Helvetica,Arial" ${more}>${s}</text>`
function box(b,X,Z,k){const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[X(b.x+b.c*i*b.w+b.s*j*b.d),Z(b.z-b.s*i*b.w+b.c*j*b.d)].map(v=>v.toFixed(1)).join(','));return `<polygon points="${c.join(' ')}" fill="#9a948c"/>`}
versions.forEach(([name,M],col)=>{
  const sim=M.crowdSimulation({...town,seed:11}),on=spots.map(s=>sim.people.filter(p=>p.route===s[4])),tracks=on.map(l=>l.map(()=>[])),turns=on.map(l=>l.map(()=>0)),dirs=on.map(l=>l.map(p=>[p.dir,p.distance])),still=on.map(l=>l.map(()=>0))
  for(let i=0;i<30*600;i++){sim.update(1/30,null);on.forEach((l,s)=>l.forEach((p,k)=>{const d=dirs[s][k],r=sim.routes[p.route],mid=Math.min(d[1],r.total-d[1]);if(p.dir!==d[0]&&mid>1.5){turns[s][k]++}dirs[s][k]=[p.dir,p.distance];if(i%6===0)tracks[s][k].push([p.x,p.z]);if(p.travel<.05&&p.wait<=0&&p.pause<=0&&!p.talk)still[s][k]+=1/30}))}
  spots.forEach(([title,x,z,half,key],s)=>{
    const k=W/2/half,X=v=>(v-x)*k+W/2,Z=v=>(v-z)*k+H/2,g=[`<rect width="${W}" height="${H}" fill="#f1ede4"/>`,...sim.blocks.filter(b=>Math.hypot(b.x-x,b.z-z)<half*1.5+Math.hypot(b.w,b.d)).map(b=>box(b,X,Z,k))]
    const r=sim.routes[key];g.push(`<polyline points="${Array.from({length:Math.ceil(r.total)*2+1},(_,i)=>r.at(i/2)).map(q=>X(q.x).toFixed(1)+','+Z(q.z).toFixed(1)).join(' ')}" fill="none" stroke="#555" stroke-dasharray="5 5"/>`)
    tracks[s].forEach((l,i)=>{g.push(`<polyline points="${l.map(q=>X(q[0]).toFixed(1)+','+Z(q[1]).toFixed(1)).join(' ')}" fill="none" stroke="${['#1769aa','#2e8b57','#b8860b','#7b3fa0'][i]}" stroke-width="2.5" opacity=".75"/>`)
      if(still[s][i]>20){const q=l.at(-1);const c=l.reduce((m,v)=>{const key=v.map(n=>n.toFixed(1)).join();m[key]=(m[key]??0)+1;return m},{}),[a]=Object.entries(c).sort((a,b)=>b[1]-a[1]);const [u,w]=a[0].split(',').map(Number);if(Math.abs(u-x)<half&&Math.abs(w-z)<half*H/W)g.push(`<circle cx="${X(u)}" cy="${Z(w)}" r="14" fill="none" stroke="#c22" stroke-width="4"/>`)}})
    const n=turns[s].reduce((a,b)=>a+b,0),t=still[s].reduce((a,b)=>a+b,0)
    g.push(`<rect width="${W}" height="26" fill="#fff" opacity=".9"/>`,text(8,18,`${name}: ${title}. In 10 minutes, all together: ${n} turns back, ${t.toFixed(0)} s standing`,14))
    out.push(`<g transform="translate(${col*(W+10)},${s*(H+10)})"><svg width="${W}" height="${H}">${g.join('')}</svg></g>`)
  })
  // One person, and a player who runs at them from the front and from behind.
  const half=5,k=W/2/half/1.4
  const g=[`<rect width="${W}" height="${H}" fill="#f1ede4"/>`]
  ;[0,Math.PI].forEach((turn,row)=>{
    const s=M.crowdSimulation({...town,talk:false,seed:11});for(let i=0;i<600;i++)s.update(1/60,null)
    const p=s.people.find(p=>p.route==='park-aisle-3'||p.route?.startsWith('park-')&&p.speed>1&&!p.pushchair),a=p.yaw+turn,q={x:p.x-Math.sin(a)*4,z:p.z-Math.cos(a)*4,y:p.y},ux=-Math.sin(p.yaw),uz=-Math.cos(p.yaw),x0=p.x,z0=p.z;let hx,hz
    const at=(x,z)=>[((x-x0)*ux+(z-z0)*uz)*k+W*.42,H*(.32+row*.4)+((x-x0)*-uz+(z-z0)*ux)*k],A=[],B=[]
    for(let i=0;i<96;i++){const d=Math.hypot(p.x-q.x,p.z-q.z);if(d>3.2&&i<48){hx=(p.x-q.x)/d;hz=(p.z-q.z)/d}q.x+=hx*5/60;q.z+=hz*5/60;s.update(1/60,q);if(i%6===0){A.push(at(p.x,p.z));B.push(at(q.x,q.z))}}
    B.forEach(([x,y],i)=>g.push(`<circle cx="${x}" cy="${y}" r="${.22*k}" fill="none" stroke="#c22" stroke-width="1.5" opacity="${.35+.6*i/16}"/>`));A.forEach(([x,y],i)=>g.push(`<circle cx="${x}" cy="${y}" r="${.22*k}" fill="#1769aa" opacity="${.25+.7*i/16}"/>`))
    g.push(text(8,H*(.32+row*.4)-52,row?'from behind':'from the front',13,'fill="#555"'))
  })
  g.push(`<rect width="${W}" height="26" fill="#fff" opacity=".9"/>`,text(8,18,`${name}: a player (red) runs at a person (blue), ten times a second`,15))
  out.push(`<g transform="translate(${col*(W+10)},${3*(H+10)})"><svg width="${W}" height="${H}">${g.join('')}</svg></g>`)
})
const w=W*2+10,h=(H+10)*4,browser=await chromium.launch({channel:'chrome'})
try{const page=await browser.newPage({viewport:{width:w,height:h}});await page.setContent(`<body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${out.join('')}</svg>`);writeFileSync(process.argv[3],await page.screenshot({type:'jpeg',quality:80}))}finally{await browser.close()}
process.exit()
