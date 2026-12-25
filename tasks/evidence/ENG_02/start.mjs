// Start of the game with the ground cut by the page and by a worker, in turns, from one build.
//   node tasks/evidence/ENG_02/start.mjs DIST OUT [webgl] [pairs=5]
import {writeFileSync} from 'node:fs'
import {calmly,serve,launch,open,quiet,machine,about} from '../../../tools/engine/profile/open.mjs'
const [dist,out,...f]=process.argv.slice(2),webgl=f.includes('webgl'),pairs=+(f.find(x=>x.startsWith('pairs='))?.slice(6)??5)
await quiet();const site=await serve(dist),runs={page:[],worker:[]};let info
const once=async way=>{
  const b=await launch()
  try{
    info??=await about(b)
    const {page,errors}=await open(b,'about:blank',{webgl,ready:false})
    await page.goto(site.url+'?play&quality=high'+(way==='worker'?'&ground=worker':''),{waitUntil:'commit'})
    await page.waitForFunction(()=>window.__game?.residents.ready&&__probe.marks['residents=ready'],null,{timeout:120000})
    const r=await page.evaluate(()=>{const at=n=>performance.getEntriesByType('mark').find(e=>e.name===n)?.startTime,first=__probe.frames.find(x=>x.at>at('city-ready')&&x.work>1)
      return {control:first.at+first.work,streets:at('city-stage-5')-at('city-stage-4'),ground:JSON.parse(document.body.dataset.ground),longest:Math.max(...__probe.long.map(l=>l[1])),residents:__probe.marks['residents=ready']}})
    return {...r,power:machine().power,errors}
  }finally{await b.close()}
}
for(let i=0;i<pairs;i++)for(const way of i%2?['worker','page']:['page','worker']){const r=await calmly(()=>once(way));runs[way].push(r);console.log(way,JSON.stringify(r))}
const mid=(l,k)=>l.map(k).sort((a,b)=>a-b)[l.length>>1],sum=Object.fromEntries(Object.entries(runs).map(([w,l])=>[w,Object.fromEntries([['control',r=>r.control],['streets',r=>r.streets],['waited',r=>r.ground.waited],['page',r=>r.ground.page],['longest',r=>r.longest]].map(([n,k])=>[n,Math.round(mid(l,k))]))]))
writeFileSync(out,JSON.stringify({what:'start-up, medians in ms',info,sum,runs},null,1));console.log(JSON.stringify(sum));await site.close()
