// Finishes M01 in the game and presses Continue. DONE=0|1|2 missions in the save. node tasks/evidence/SL_28/next.mjs
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
const n=+(process.env.DONE??2)
// Only for this check: Shift+K counts as a hit, so that nobody has to aim at eight birds.
const hook={name:'hit',enforce:'pre',transform(c,id){if(!/arequipa\/cleanPlaza\.ts$/.test(id))return
  const at="    if(e.code==='KeyZ')trigger()";if(c.split(at).length!==2)throw Error('hook');return c.replace(at,at+"\n    if(e.code==='KeyK'&&job){const flock=job.flock,i=flock.birds.findIndex(b=>b.state==='ground');if(i>=0)settle({kind:'bird',bird:i,at:{x:flock.birds[i]!.x,y:.1,z:flock.birds[i]!.z}} as any)}")}}
const server=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']});let code=0
try{
 const c=await b.newContext({viewport:{width:1280,height:720}}),{cityId,version,seed}=data
 if(n)await c.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},['sectorlocal.campaign.v1.arequipa',JSON.stringify({cityId,version,seed,completed:data.missions.slice(0,n).map(m=>({id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}))})])
 const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>console.log('ERR',e.message))
 await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?campaign=opening${n===1?'&replay=M01':''}`)
 const title=()=>p.locator('.brief').innerText().then(t=>t.replace(/\n+/g,' | ').slice(0,90))
 await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled');console.log(n,'in the save. First:',await title())
 await p.keyboard.press('e');await p.waitForSelector('.clean-plaza[data-state=active]',{state:'attached'})
 for(let i=0;i<40&&await p.getAttribute('.clean-plaza','data-state')==='active'&&!/lista|cleared|Listo/i.test(await title());i++){await p.keyboard.press('k');await p.waitForTimeout(250)}
 await p.waitForSelector('.clean-plaza[data-state=done] .accept:visible');await p.waitForTimeout(600);console.log('Done:',await title())
 await Promise.all([p.waitForNavigation(),p.keyboard.press('e')]);await p.waitForSelector('.clean-plaza[data-state=offer] .accept:enabled')
 const last=await title();console.log('After Continue:',last,p.url().split('/?')[1]);console.log(/2 \//.test(last)?'OK: mission 2':'WRONG: mission 1 again')
}catch(e){console.log('FAIL',e.message.slice(0,300));code=1}finally{await b.close();await server.close();process.exit(code)}
