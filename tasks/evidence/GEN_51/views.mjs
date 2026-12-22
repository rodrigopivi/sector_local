// In-game pictures from a development server: node tasks/evidence/GEN_51/views.mjs OUT [gpu|gl] [high|low]
// The resident's own long walks are fast-forwarded. Everything pictured runs live.
import {chromium} from 'playwright-core';import {createServer} from 'vite';import {mkdirSync} from 'node:fs'
const [out,mode='gpu',tier='high']=process.argv.slice(2);mkdirSync(out,{recursive:true})
const expose={name:'expose-walk',enforce:'pre',transform(code,id){if(/\/src\/walk\.ts/.test(id)&&code.includes('registerWalk({'))return code.replace('registerWalk({','registerWalk(window.__walkDev={')
  if(/arequipa\/start\.ts/.test(id)&&code.includes('lighting.render(moved||framing)'))return code.replace('lighting.render(moved||framing)','window.__walk=walk;window.__frame?.(camera);lighting.render(true)')}}
const s=await createServer({plugins:[expose],server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:`qa-output/GEN_51/views-${mode}-${tier}`,logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),p=await b.newPage({viewport:{width:1100,height:700}}),errors=[]
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,300))})
if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
try{
  await p.goto(s.resolvedUrls.local[0]+`?play&quality=${tier}&walkAudit`)
  await p.waitForFunction(()=>window.__visitor?.shown,null,{timeout:40000})
  await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
  // Skip ahead until a state holds; the crowd stands still meanwhile, the player is far away.
  const skip=(what,most=400)=>p.evaluate(([what,most])=>{const v=window.__visitor,ok=()=>{const s=v.visitor.state;return what==='walk'?s.doing==='walk'&&s.speed>1:what==='sit'?s.doing==='sit':s.doing===what}
    for(let t=0;t<most*60;t++){if(ok())return true;v.visitor.update(1/60,null,[])}return false},[what,most])
  // The player at a distance, on a side (radians from the way the resident faces), looking at them.
  const stand=(d,side)=>p.evaluate(([d,side])=>{const v=window.__visitor,r=v.actor.root.position,a=v.visitor.state.yaw+side,x=r.x-Math.sin(a)*d,z=r.z-Math.cos(a)*d;window.__walkDev.place(x,z,Math.atan2(x-r.x,z-r.z));return [x,z]},[d,side])
  // A close camera on the resident, d metres away on a side, with the player hidden or not.
  const close=(d,side,high,player)=>p.evaluate(([d,side,high,player])=>{const v=window.__visitor,r=v.actor.root.position,a=v.visitor.state.yaw+side
    window.__walk.character.visible=player;const at=[r.x-Math.sin(a)*d,r.y+high,r.z-Math.cos(a)*d];window.__frame=c=>{c.position.set(...at);c.lookAt(r.x,r.y+.85,r.z);c.updateMatrixWorld()}},[d,side,high,player])
  const shot=async(n,...views)=>{for(const [i,w] of views.entries()){await close(...w);await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}${i+1}-${mode}-${tier}.png`})}await p.evaluate(()=>{window.__frame=null;window.__walk.character.visible=true})},state=()=>p.evaluate(()=>{const s=window.__visitor.visitor.state;return [s.doing,+s.speed.toFixed(2),s.seat,s.seated].join(' ')})
  const say=async n=>console.log(mode,tier,n,await state())
  await skip('walk');await stand(4.6,.9);await p.waitForTimeout(700);await shot('walk',[3.2,1.2,1.3,false],[3.4,.4,1.4,false]);await say('walk')
  await skip('pause');await stand(2.6,.5);await p.waitForFunction(()=>window.__visitor.visitor.state.doing==='greet',null,{timeout:15000}).catch(()=>errors.push('no greeting'));await p.waitForTimeout(2300);await shot('greet',[4.2,1.3,1.6,true],[2.6,.1,1.5,false]);await say('greet')
  await p.evaluate(()=>window.__walkDev.place(0,38,0));await skip('sit',900);await p.waitForTimeout(500);await stand(3.4,.7);await p.waitForTimeout(9000);await shot('sit',[2.9,.6,1.3,false],[2.6,1.5,1.1,false]);await say('sit')
}catch(e){errors.push(e.message)}
console.log(mode,tier,'errors',JSON.stringify(errors));await b.close();await s.close()
