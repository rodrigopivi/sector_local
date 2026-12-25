// Starts of two builds in turns.
//   node tasks/evidence/ENG_08/start.mjs BEFORE AFTER OUT [webgl] [pairs=5]     (builds from tools/engine/profile/build.mjs)
import {writeFileSync} from 'node:fs'
import {calmly,serve,launch,open,quiet,machine,about} from '../../../tools/engine/profile/open.mjs'
const [before,after,out,...f]=process.argv.slice(2),webgl=f.includes('webgl'),pairs=+(f.find(x=>x.startsWith('pairs='))?.slice(6)??5)
await quiet();const sites={before:await serve(before),after:await serve(after)},runs={before:[],after:[]};let info
const once=async way=>{
  const b=await launch()
  try{
    info??=await about(b)
    const {page,errors}=await open(b,'about:blank',{webgl,ready:false});await page.goto(sites[way].url+'?play&quality=high',{waitUntil:'commit'})
    await page.waitForFunction(()=>window.__game?.residents.ready&&__probe.marks['residents=ready'],null,{timeout:120000})
    const r=await page.evaluate(()=>{const at=n=>performance.getEntriesByType('mark').find(e=>e.name===n)?.startTime,first=__probe.frames.find(x=>x.at>at('city-ready')&&x.work>1)
      return {control:first.at+first.work,streets:at('city-stage-5')-at('city-stage-4'),longest:Math.max(...__probe.long.map(l=>l[1])),residents:__probe.marks['residents=ready']}})
    return {...r,power:machine().power,errors}
  }finally{await b.close()}
}
for(let i=0;i<pairs;i++)for(const way of i%2?['after','before']:['before','after']){const r=await calmly(()=>once(way));runs[way].push(r);console.log(way,JSON.stringify(r))}
const mid=(l,k)=>l.map(r=>r[k]).sort((a,b)=>a-b)[l.length>>1],sum=Object.fromEntries(Object.entries(runs).map(([w,l])=>[w,Object.fromEntries(['control','streets','longest','residents'].map(k=>[k,Math.round(mid(l,k))]))]))
writeFileSync(out,JSON.stringify({what:'start-up, medians in ms',info,sum,runs},null,1));console.log(JSON.stringify(sum));for(const s of Object.values(sites))await s.close()
