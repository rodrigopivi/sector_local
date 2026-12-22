// How often does spinning the camera as play begins stop the page, with and without him?
//   node tasks/evidence/GEN_52/spin.mjs [ROUNDS]     development server, WebGPU
import {chromium} from 'playwright-core';import {createServer} from 'vite'
const rounds=+(process.argv[2]??5),s=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:'qa-output/GEN_52/cache-gpu',logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),n={with:[0,0],without:[0,0]},stacks=new Set()
const drag=async(p,dx)=>{await p.mouse.move(550,350);await p.mouse.down();await p.mouse.move(550+dx,350,{steps:12});await p.mouse.up()}
async function one(kind){const p=await b.newPage({viewport:{width:1100,height:700}});let bad=0;p.on('pageerror',e=>{if(/setPipeline/.test(e.message)){bad=1;stacks.add((e.stack??'').split('\n').slice(1,9).map(l=>l.trim().replace(/https?:\/\/[^/]+/,'').replace(/\?[^:]*/,'')).join(' < '))}})
  if(kind==='without')await p.route('**/arequipa/visitor.ts*',r=>r.abort())
  await p.goto(s.resolvedUrls.local[0]+'?play');await p.waitForFunction(()=>window.__aqpDebug?.state().player,null,{timeout:30000});await drag(p,450);await drag(p,450);await p.waitForTimeout(2500);n[kind][0]+=bad;n[kind][1]++;await p.close()}
for(let i=0;i<rounds;i++)await Promise.all(['with','without','with','without'].map(one))
console.log(JSON.stringify({failedOfStarts:n}));for(const x of [...stacks].slice(0,3))console.error(x);await b.close();await s.close()
