// Do the serenos of M04 tremble? Counts sudden stops and quick turns to and fro in every mood, with random players and no picture. SEEDS=40 node tasks/evidence/SL_45/steady.mjs
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'}),load=n=>server.ssrLoadModule('/src/'+n+'.ts')
const {round,beats,levels}=await load('cities/arequipa/express/rules'),{createTraversal,groundSampler}=await load('traversal'),{portalDimensions}=await load('portalStairs'),{clearance}=await load('pedestrians');await server.close()
const ground=groundSampler(),{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:0,z:30}),SEEDS=+(process.env.SEEDS??40),hz=60,moods={},worst=[]
for(const level of ['normal','hard'])for(let seed=0;seed<SEEDS;seed++){let n=seed*7919+13;const rnd=()=>(n=(n*1103515245+12345)%2147483648)/2147483648
 const [a]=beats[seed%levels[level].serenos],start={x:a.x+(rnd()-.5)*6,z:a.z+(rnd()-.5)*6};if(clearance(start.x,start.z,blocks)<.5)continue
 const p=createTraversal(portalDimensions.bays,portalDimensions.floor,start),r=round(level,ground);r.begin(0,true)
 const past=r.serenos.map(()=>[]);let h=rnd()*6.28,go=1,change=0,flee=99
 for(let t=0;t<50;t+=1/hz){if((change-=1/hz)<=0){change=.5+rnd()*3;h+=(rnd()-.5)*3;go=rnd()<.25?0:1}
  const gone=t>30||(flee-=1/hz)<0;if(!gone)p.step(1/hz,Math.sin(h)*go,Math.cos(h)*go,rnd()<.4);if(!r.running)break
  // Most players get away some seconds after the whistle, so that the serenos search and go back.
  if(r.step(1/hz,gone?{x:0,y:.1,z:20}:p.feet,p.blocks)==='seen'&&flee===99)flee=levels[level].halt+.5+rnd()*4
  for(const [i,s] of r.serenos.entries()){const q=past[i];q.push([s.mood+(s.halting?' halt':''),s.speed>0,s.yaw]);if(q.length>13)q.shift()
   const m=moods[s.mood]??={steps:0,stopStart:0,zigzag:0};m.steps++;if(q.length<13||q.some(e=>e[0]!==q[0][0]))continue
   // In a fifth of a second: more than two changes between moving and standing, or more than two changes of the side they turn to.
   let f=0,z=0,last=0;for(let k=1;k<13;k++){if(q[k][1]!==q[k-1][1])f++;const d=q[k][2]-q[k-1][2];if(Math.abs(d)>.03){if(last&&Math.sign(d)!==last)z++;last=Math.sign(d)}}
   if(f>2)m.stopStart++;if(z>2)m.zigzag++;if((f>2||z>2)&&worst.length<8)worst.push([level,seed,t.toFixed(1),s.mood,i,f,z,s.at.x.toFixed(1),s.at.z.toFixed(1)].join(' '))}}}
console.log(JSON.stringify(moods));for(const w of worst)console.log(w);process.exit(worst.length?1:0)
