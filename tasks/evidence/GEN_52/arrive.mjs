// Real starts with real keys: when does he wave, how far away, and is he on screen?
//   node tasks/evidence/GEN_52/arrive.mjs OUT [gpu|gl]
import {chromium} from 'playwright-core';import {createServer} from 'vite';import {mkdirSync} from 'node:fs'
const [out,mode='gpu']=process.argv.slice(2);mkdirSync(out,{recursive:true})
const s=await createServer({server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:'qa-output/GEN_52/cache-'+mode,logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
const drag=async(p,dx)=>{await p.mouse.move(550,350);await p.mouse.down();await p.mouse.move(550+dx,350,{steps:12});await p.mouse.up()}
const cases={
  waits:async()=>{},
  looksRight:async p=>drag(p,330),
  looksBack:async p=>{await drag(p,450);await drag(p,450)},
  walksAtOnce:async p=>{await p.keyboard.down('w');await p.waitForTimeout(6000);await p.keyboard.up('w')},
  turnsAndLooksBack:async p=>{await drag(p,450);await p.waitForTimeout(3500);await drag(p,-450)},
  wanders:async p=>{for(let i=0;i<4;i++){await p.keyboard.down('w');await p.waitForTimeout(2500);await p.keyboard.up('w');await drag(p,i%2?-260:200);await p.waitForTimeout(1200)}},
}
async function one(name){
  const p=await b.newPage({viewport:{width:1100,height:700}}),r={mode,name,errors:[]};p.on('pageerror',e=>r.errors.push(e.message))
  if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  try{
    await p.goto(s.resolvedUrls.local[0]+'?play');const t0=Date.now()
    await p.waitForFunction(()=>window.__aqpDebug?.state().player,null,{timeout:30000})
    await p.evaluate(()=>{const l=window.__log={};const f=()=>{const v=window.__visitor;if(v?.shown){const r=v.actor.root.position,s=v.visitor.state,a=window.__aqpDebug.state().player,c=window.__camera,q=r.clone();q.y+=1.2;q.project(c)
      const on=q.z<1&&Math.abs(q.x)<1,d=+Math.hypot(r.x-a.x,r.z-a.z).toFixed(1);l.cameInAt??=d;l.place??=[+r.x.toFixed(1),+r.z.toFixed(1)];l.seconds??=+(performance.now()/1000).toFixed(1);if(!l.was&&on)l.poppedIn=l.last&&Math.hypot(r.x-l.last.x,r.z-l.last.z)>.5||l.poppedIn||false;l.was=on;l.last={x:r.x,z:r.z}
      if(s.met&&!l.wave)l.wave={gap:d,onScreen:on}}requestAnimationFrame(f)};f()})
    const moving=cases[name](p);if(name==='waits'){await p.waitForFunction(()=>window.__log.place);await p.waitForTimeout(300);await p.screenshot({path:`${out}/first-${mode}.png`})}await p.waitForFunction(()=>window.__log.wave,null,{timeout:70000});r.waveAfter=+((Date.now()-t0)/1000).toFixed(1)
    await p.waitForTimeout(1100);await p.screenshot({path:`${out}/${name}-${mode}.png`});await moving
  }catch(e){r.errors.push(e.message.slice(0,200))}
  const {cameInAt,poppedIn,wave,place,seconds}=await p.evaluate(()=>window.__log??{});Object.assign(r,{seconds,place,cameInAt,poppedIn,...wave});console.log(JSON.stringify(r));await p.close()
}
await Promise.all(['waits','looksRight','looksBack'].map(one));await Promise.all(['walksAtOnce','wanders','turnsAndLooksBack'].map(one))
await b.close();await s.close()
