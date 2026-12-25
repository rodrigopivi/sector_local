// GEN_56. The questions of ENG_04 to the old search and to the new one with its options, 60 squares at a time as the residents ask.
//   git show f3ceb58:src/residents/navigation.ts > qa-output/GEN_56/old.ts; node tasks/evidence/GEN_56/routes.mjs qa-output/GEN_56/old.ts
import assert from 'node:assert/strict';import {createServer} from 'vite';import {town,judge} from './town.mjs'
const C=await town(),v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/GEN_56/cache2',logLevel:'silent'})
const old=await v.ssrLoadModule('/'+process.argv[2]),V=await v.ssrLoadModule('/src/cities/arequipa/visitor.ts'),mid=a=>a.sort((x,y)=>x-y)[a.length>>1],r=x=>+x.toFixed(1)
const ask=(nav,a,b,avoid)=>{let t=performance.now(),p;const s=nav.search(a,b,avoid),parts=[performance.now()-t];do{t=performance.now();p=s.advance(60);parts.push(performance.now()-t)}while(p===undefined);const last=parts.pop();return {p,all:parts.reduce((x,y)=>x+y,last),worst:Math.max(...parts),last,asks:parts.length}}
const kinds={before:n=>old.createNavigation(n),'now, defaults':n=>C.N.createNavigation(n),'steps and distance':n=>C.N.createNavigation(n,{climb:.2,most:2e5}),'and cost':n=>C.N.createNavigation(n,{climb:.2,most:2e5,cost:C.cost})}
for(const [name,[a,b]] of Object.entries(C.asked)){const rows={};for(const [kind,make] of Object.entries(kinds)){
  const first=[],again=[];for(let i=0;i<5;i++){const nav=make({ground:C.ground,clear:C.clear,bounds:C.bounds});first.push(ask(nav,a,b));again.push(ask(nav,a,b))}
  const {p}=first[0],j=p&&judge(C,[a,...p]);rows[kind]={metres:j?.length??'no way',step:j?.step,road:p&&C.on([a,...p],'cobbles'),lawn:p&&C.on([a,...p],'grass'),turns:j?.turns,room:j?.room,squares:60*first[0].asks,'first, ms':r(mid(first.map(q=>q.all))),'again, ms':r(mid(again.map(q=>q.all))),'worst part, ms':r(mid(first.map(q=>q.worst))),'last part, ms':r(mid(again.map(q=>q.last)))}
}console.log(name);console.table(rows)}
// In the plaza, where the residents live: the same answer in every number.
const {ground,clear,navigation,paving}=V.plaza(),was=old.createNavigation({ground,clear,bounds:V.bounds}),spots=[...V.entries,...V.stops,...paving.filter((_,i)=>i%9===0)],t={was:[],now:[]};let n=0,found=0,seed=7
const random=()=>(seed=seed*48271%2147483647)/2147483647,pick=()=>spots[Math.floor(random()*spots.length)]
for(let i=0;i<3000;i++){const a=pick(),b=pick(),avoid=i%3?[]:[pick(),pick()].map(p=>({...p,r:.85})),x=ask(was,a,b,avoid),y=ask(navigation,a,b,avoid);assert.deepEqual(y.p,x.p);assert.equal(y.asks,x.asks);n++;if(x.p){found++;t.was.push(x.last);t.now.push(y.last)}
  const c={x:a.x+random(),z:a.z+random()},d={x:a.x+12*random()-6,z:a.z+12*random()-6};assert.equal(navigation.walkable(c,d),was.walkable(c,d));assert.deepEqual(navigation.near(c),was.near(c))}
for(const k in t)t[k].sort((a,b)=>a-b);console.log(n,'questions in the plaza,',found,'with a way: all answers and the number of parts are the same. Last part, median and p99, before',r(t.was[found>>1]),r(t.was[Math.floor(found*.99)]),'now',r(t.now[found>>1]),r(t.now[Math.floor(found*.99)]),'ms')
await v.close();await C.close();process.exit()
