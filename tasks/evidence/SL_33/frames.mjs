// Photographs a blow near, tick by tick, by either fighter. WHO=0|1 FROM=stand|crouch STEP=3 node tasks/evidence/SL_33/frames.mjs OUT sweep kick
// AFTER=kick:14 starts the blow from tick 14 of a kick, as a chain does.
import fs from 'node:fs';import {open} from './open.mjs';import {attacks} from '../../../src/game/ring.ts'
const [out,...moves]=process.argv.slice(2),who=+(process.env.WHO??0),step=+(process.env.STEP??3);fs.mkdirSync(out,{recursive:true})
const {page,close}=await open()
try{
  await page.waitForTimeout(500);await page.keyboard.press('e');await page.waitForFunction(()=>window.ring);await page.waitForTimeout(400);await page.keyboard.press('p')
  await page.addStyleTag({content:'.ring-ui{display:none!important}'})
  const F={x:0,y:0,vx:0,vy:0,state:'stand',t:0,serial:1,stun:0,life:90,max:100,meter:50,armour:100,combo:0,dealt:0,height:'high',power:1}
  let serial=50
  const set=(o)=>page.evaluate(([o,F,who])=>{const a={...F,...o,x:who?.7:-.7},b={...F,x:who?-.7:.7};window.fake={phase:'fight',round:0,rival:'zurdo',clock:1,left:0,ended:0,stop:0,slow:0,fighters:who?[b,a]:[a,b],guard:[false,false]};return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))))},[o,F,who])
  for(const move of moves){
    await set({state:process.env.FROM??(move==='sweep'?'crouch':'stand'),serial:++serial});await page.waitForTimeout(450);serial++
    if(process.env.AFTER){const [m,to]=process.env.AFTER.split(':');for(let t=0;t<=+to;t+=2)await set({state:'attack',move:m,t,serial});serial++}
    for(let t=0;t<attacks[move].end;t+=step){await set({state:'attack',move,t,serial});await page.screenshot({path:`${out}/${move}-${String(t).padStart(2,'0')}.jpg`,type:'jpeg',quality:80,clip:{x:who?620:220,y:140,width:440,height:520}})}
  }
}catch(e){console.log('FAIL',e.message.slice(0,300))}finally{await close()}
