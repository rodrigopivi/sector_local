// Puts the runs of frames.mjs together: median, p95, p99 and worst of the work per frame, and the people's part.   node table.mjs FOLDER OUT
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
const [dir,out]=process.argv.slice(2),all={},mid=l=>[...l].sort((a,b)=>a-b)[l.length>>1]
for(const f of readdirSync(dir)){const m=/^(webgpu|webgl)-(\w+)-(\d)\.json$/.exec(f);if(!m)continue;const d=JSON.parse(readFileSync(dir+'/'+f));for(const [s,o] of Object.entries(d.scenes)){const p=Object.fromEntries(Object.entries(o.parts).map(([k,v])=>[k,v.median]));((all[m[1]]??={})[s]??={})[m[2]]??=[];all[m[1]][s][m[2]].push({run:+m[3],work:o.work,interval:o.interval,people:o.parts.people??o.parts.residents,parts:p,disturbed:d.disturbed,errors:d.errors})}}
for(const r in all)for(const s in all[r])for(const n in all[r][s]){const l=all[r][s][n];console.log(r,s.padEnd(20),n.padEnd(7),'runs',l.length,'work',['median','p95','p99'].map(k=>mid(l.map(x=>x.work[k]))).join(' / '),'/',Math.max(...l.map(x=>x.work.worst??x.work.max)),'people',l.map(x=>x.people?.median).join(' '))}
if(out)writeFileSync(out,JSON.stringify(all,null,0).replace(/\{"run"/g,'\n{"run"'))
