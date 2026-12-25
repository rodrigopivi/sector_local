// The town of the test as a plan: node tasks/evidence/MOD_11/draw.mjs OUT.svg
import {readFileSync,writeFileSync} from 'node:fs'
import {buildStreets} from 'world-builder'
const t=readFileSync('tests/mod_11.test.mjs','utf8'),town=eval(t.slice(t.indexOf('const town=')+11,t.indexOf('const plan='))),p=buildStreets(town)
const col=f=>/corner/.test(f)?'#d9b38c':/left|right/.test(f)?'#e8dcc8':/stairs/.test(f)?'#c98':/bridge/.test(f)?'#a97':/\+/.test(f)?'#99a':'#bbc'
const at=([x,,z])=>`${((x+52)*12).toFixed(1)},${((z+64)*12).toFixed(1)}`
const poly=[...p.floors].sort((a,b)=>a.corners[0][1]-b.corners[0][1]).map(f=>`<polygon points="${f.corners.map(at).join(' ')}" fill="${col(f.feature)}" stroke="#555" stroke-width=".4"/>`)
const nodes=new Map(p.nodes.map(n=>[n.id,n.at])),ways=p.paths.map(w=>{const [a,b]=[w.from,w.to].map(i=>at(nodes.get(i)).split(','));return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${w.kind==='crossing'?'#06c':w.kind==='stairs'?'#c00':'#080'}" stroke-width="1.5"/>`})
writeFileSync(process.argv[2],`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1360 1260" width="1360" height="1260"><rect width="1360" height="1260" fill="#fff"/>${poly.join('')}${ways.join('')}</svg>`)
