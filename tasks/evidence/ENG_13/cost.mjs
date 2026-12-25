// Milliseconds for one step of the crowd, by turns, for three sizes of crowd and a player who stands, walks and runs; and to set the crowd up.
//   node tasks/evidence/ENG_13/cost.mjs OLD NEW
import {open,town,wanderer} from './measure.mjs'
const all=[];for(const [i,root] of process.argv.slice(2,4).entries())all.push({name:['before','after'][i],M:await open(root)})
const q=(l,f)=>l[Math.floor(f*(l.length-1))]
for(const [size,o] of [['plaza',{district:false}],['with San Francisco',{}],['whole town',town]])for(const [how,v] of [['stands',0],['walks',1.6],['runs',5]]){
  const t={before:[],after:[]};let n
  for(let r=0;r<7;r++)for(const a of r%2?[...all].reverse():all){const s=a.M.crowdSimulation({...o,seed:11}),go=wanderer(s,v);n=s.people.length;for(let i=0;i<1500;i++){const p=go(1/60)??{x:31,y:0,z:-29},b=performance.now();s.update(1/60,p);if(r&&i>300)t[a.name].push(performance.now()-b)}}
  console.log(size.padEnd(20),String(n).padStart(4),('player '+how).padEnd(14),Object.entries(t).map(([k,l])=>{l.sort((a,b)=>a-b);return `${k} middle ${q(l,.5).toFixed(3)} p95 ${q(l,.95).toFixed(3)} p99 ${q(l,.99).toFixed(3)}`}).join('   '))
}
for(const a of all){const l=[];for(let i=0;i<9;i++){const b=performance.now();a.M.crowdSimulation(town);l.push(performance.now()-b)}console.log('set up,',a.name,l.sort((x,y)=>x-y)[4].toFixed(1),'ms')}
process.exit()
