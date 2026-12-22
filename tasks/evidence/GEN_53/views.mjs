// Pictures of each person walking, greeting and sitting:  node tasks/evidence/GEN_53/views.mjs OUT [gpu|gl] [high|low]
// Long walks are fast-forwarded. Everything pictured runs live, one page per person.
import {chromium} from 'playwright-core';import {createServer} from 'vite';import {mkdirSync} from 'node:fs'
const [out,mode='gpu',tier='high']=process.argv.slice(2);mkdirSync(out,{recursive:true})
const expose={name:'expose',enforce:'pre',transform(code,id){if(/\/src\/walk\.ts/.test(id)&&code.includes('registerWalk({'))return code.replace('registerWalk({','registerWalk(window.__walkDev={')
  if(/arequipa\/start\.ts/.test(id)&&code.includes('lighting.render(moved||framing)'))return code.replace('lighting.render(moved||framing)','window.__walk=walk;window.__frame?.(camera);lighting.render(true)')}}
const s=await createServer({plugins:[expose],server:{port:0,host:'127.0.0.1',hmr:false,watch:null,fs:{strict:false}},cacheDir:`qa-output/GEN_53/views-${mode}`,logLevel:'error'});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
async function one(n){
  const p=await b.newPage({viewport:{width:900,height:700}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,200))})
  if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  try{
    await p.goto(s.resolvedUrls.local[0]+`?play&quality=${tier}&walkAudit`);await p.waitForFunction(n=>window.__visitors?.[n]?.shown,n,{timeout:60000});await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
    const skip=(what,most=900)=>p.evaluate(([n,what,most])=>{const v=window.__visitors[n],ok=()=>{const s=v.visitor.state;return what==='walk'?s.doing==='walk'&&s.speed>.9:what==='sit'?s.seated:s.doing===what};for(let t=0;t<most*60;t++){if(ok())return true;v.visitor.update(1/60,null,[])}return false},[n,what,most])
    const stand=(d,side)=>p.evaluate(([n,d,side])=>{const v=window.__visitors[n],r=v.actor.root.position,a=v.visitor.state.yaw+side,x=r.x-Math.sin(a)*d,z=r.z-Math.cos(a)*d;window.__walkDev.place(x,z,Math.atan2(x-r.x,z-r.z))},[n,d,side])
    const shot=async(name,d,side,high)=>{await p.evaluate(([n,d,side,high])=>{const v=window.__visitors[n],r=v.actor.root.position,a=v.visitor.state.yaw+side;window.__walk.character.visible=false;const at=[r.x-Math.sin(a)*d,r.y+high,r.z-Math.cos(a)*d];window.__frame=c=>{c.position.set(...at);c.lookAt(r.x,r.y+.85,r.z);c.updateMatrixWorld()}},[n,d,side,high]);await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}-${name}-${mode}.png`});await p.evaluate(()=>{window.__frame=null})}
    await skip('walk');await stand(15,.9);await p.waitForTimeout(700);await shot('walk',3,1,1.3)
    await skip('pause');await stand(3,.5);await p.waitForFunction(n=>window.__visitors[n].visitor.state.doing==='greet',n,{timeout:20000}).catch(()=>errors.push('no greeting'));await p.waitForTimeout(2200);await shot('greet',2.7,.2,1.5)
    await p.evaluate(()=>window.__walkDev.place(0,38,0));await skip('sit');await stand(3.4,.7);await p.waitForTimeout(8000);await shot('sit',2.8,.7,1.3)
  }catch(e){errors.push(e.message.slice(0,200))}
  console.log(mode,n,await p.evaluate(n=>window.__visitors?.[n]?.actor.id,n),JSON.stringify(errors));await p.close()
}
await Promise.all([one(1),one(2),one(3)]);await b.close();await s.close()
