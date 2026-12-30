// Random players of M04 who wander, stop, run and hide around every beat, without a picture. [LEVEL=hard] SEEDS=60 node tasks/evidence/SL_44/fuzz.mjs
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'}),load=n=>server.ssrLoadModule('/src/'+n+'.ts')
const {round,beats,levels,apart}=await load('cities/arequipa/express/rules'),{createTraversal,groundSampler}=await load('traversal'),{portalDimensions}=await load('portalStairs'),{clearance}=await load('pedestrians');await server.close()
const ground=groundSampler(),{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:0,z:30}),SEEDS=+(process.env.SEEDS??60),bad=[]
const sum={}
for(const level of process.env.LEVEL?[process.env.LEVEL]:['easy','normal','hard']){const t=sum[level]={runs:0,seen:0,lost:0,caught:0,arrived:0,longest:0,quickest:99,away:0}
 for(let seed=0;seed<SEEDS;seed++){let n=seed*7919+13;const rnd=()=>(n=(n*1103515245+12345)%2147483648)/2147483648
  const count=levels[level].serenos,[a]=beats[seed%count],start={x:a.x+(rnd()-.5)*4,z:a.z+(rnd()-.5)*4};if(clearance(start.x,start.z,blocks)<.5)continue
  const p=createTraversal(portalDimensions.bays,portalDimensions.floor,start),r=round(level,ground);r.begin(0,true);t.runs++
  let h=rnd()*6.28,go=1,sprint=false,change=0,began,time=0,back=0,note=(s,x)=>bad.push([level,seed,time.toFixed(1),s,x].join(' '))
  for(;time<75;time+=1/30){if((change-=1/30)<=0){change=.5+rnd()*3;h+=(rnd()-.5)*3;go=rnd()<.25?0:1;sprint=rnd()<.4}
   const gone=time>45 // then the player leaves for good, and everybody must go back
   if(!gone)p.step(1/30,Math.sin(h)*go,Math.cos(h)*go,sprint);const f=gone?{x:0,y:.1,z:20}:p.feet
   if(!r.running){r.begin(0,false,60);for(const s of r.serenos)if(s.mood==='chase')s.reset();began=undefined}
   const e=r.step(1/30,f,p.blocks);if(e==='seen'){t.seen++;began??=time}if(e==='caught'){t.caught++;t.quickest=Math.min(t.quickest,time-began)}if(e==='arrived')t.arrived++;if(e==='lost'){t.lost++;if(!r.chased()){t.longest=Math.max(t.longest,time-(began??time));began=undefined}}
   for(const s of r.serenos){if(![s.at.x,s.at.y,s.at.z,s.yaw,s.sure].every(Number.isFinite))note('not a number',s.beat)
    if(s.mood!=='beat'&&clearance(s.at.x,s.at.z,blocks)<.05){note('in a wall '+s.mood,s.beat+' '+s.at.x.toFixed(1)+','+s.at.z.toFixed(1));break}}
   if(bad.length>12)break}
  for(const s of r.serenos){const d=apart(s.at,count);t.away=Math.max(t.away,d);if(s.mood!=='beat'||d>.6)note('not back: '+s.mood,s.beat+' '+d.toFixed(1))}}}
console.log(JSON.stringify(sum,(k,v)=>typeof v==='number'?+v.toFixed(2):v));for(const b of bad.slice(0,15))console.log('BAD',b);process.exit(bad.length?1:0)
