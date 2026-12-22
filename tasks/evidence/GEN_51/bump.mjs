// The real player walks straight at the standing resident: node tasks/evidence/GEN_51/bump.mjs [gpu|gl]
import {chromium} from 'playwright-core';import {createServer} from 'vite'
const mode=process.argv[2]??'gpu'
const expose={name:'expose-walk',enforce:'pre',transform(code,id){if(/\/src\/walk\.ts/.test(id)&&code.includes('registerWalk({'))return code.replace('registerWalk({','registerWalk((window as any).__walkDev={')}}
const s=await createServer({plugins:[expose],server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:'qa-output/GEN_51/bump-'+mode,logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),p=await b.newPage({viewport:{width:960,height:600}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
const out={mode}
try{
  await p.goto(s.resolvedUrls.local[0]+'?play&quality=low&walkAudit');await p.waitForFunction(()=>window.__visitor?.shown,null,{timeout:40000})
  await p.evaluate(()=>{const v=window.__visitor;v.visitor.reset({x:14.2,z:13.9});window.__walkDev.place(14.2,17.4,0)})
  await p.waitForTimeout(300)
  await p.evaluate(()=>{window.__least=9;const f=()=>{const a=window.__walkDev.player.feet,r=window.__visitor.actor.root.position;window.__least=Math.min(window.__least,Math.hypot(a.x-r.x,a.z-r.z));requestAnimationFrame(f)};f()})
  await p.keyboard.down('w');await p.waitForTimeout(3500);await p.keyboard.up('w')
  Object.assign(out,await p.evaluate(()=>{const a=window.__walkDev.player.feet,r=window.__visitor.actor.root.position;return {closest:+window.__least.toFixed(2),doing:window.__visitor.visitor.state.doing,player:[+a.x.toFixed(2),+a.z.toFixed(2)],resident:[+r.x.toFixed(2),+r.z.toFixed(2)]}}))
  // Backing away must work: nobody is trapped.
  await p.keyboard.down('s');await p.waitForTimeout(1500);await p.keyboard.up('s');out.backedTo=await p.evaluate(()=>{const a=window.__walkDev.player.feet;return [+a.x.toFixed(2),+a.z.toFixed(2)]})
}catch(e){errors.push(e.message)}
console.log(JSON.stringify({...out,errors}));await b.close();await s.close()
