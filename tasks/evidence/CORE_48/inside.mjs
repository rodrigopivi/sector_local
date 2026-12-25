// Where the time goes while Three writes shader texts: functions by their own time and by all time beneath them.
//   node tasks/evidence/CORE_48/inside.mjs DIST [webgl]       (DIST from tools/engine/profile/build.mjs)
import {serve,launch,open,cpu,sources,calmly} from '../../../tools/engine/profile/open.mjs'
const [dist,mode]=process.argv.slice(2),site=await serve(dist),resolve=sources(dist)
const profile=await calmly(async()=>{const b=await launch()
  try{const {page,cdp}=await open(b,'about:blank',{webgl:mode==='webgl',ready:false}),stop=await cpu(cdp)
    await page.goto(site.url+'?play&quality=high',{waitUntil:'commit'});await page.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:120000});return await stop()}finally{await b.close()}})
await site.close()
const nodes=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();for(const n of profile.nodes)for(const c of n.children??[])up.set(c,n.id)
const name=new Map(profile.nodes.map(n=>{const r=resolve(n.callFrame);return [n.id,r.file.replace(/.*three\/(src|build)\//,'')+' '+r.name+' '+(n.callFrame.functionName||'')]}))
const own=new Map(),all=new Map();let total=0
profile.samples.forEach((id,i)=>{
  const ms=profile.timeDeltas[i]/1000,path=[];for(let k=id;k;k=up.get(k))path.push(name.get(k))
  const at=path.findIndex(n=>/getForRender/.test(n));if(at<0)return
  total+=ms;own.set(path[0],(own.get(path[0])??0)+ms);for(const n of new Set(path.slice(0,at)))all.set(n,(all.get(n)??0)+ms)
})
const top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>v.toFixed(0).padStart(6)+'  '+k).join('\n')
console.log('total',total.toFixed(0));console.log('own time\n'+top(own,45));console.log('with everything beneath\n'+top(all,60))
