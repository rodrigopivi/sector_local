// Photographs every blow at the tick of its contact, and the reactions. node tasks/evidence/SL_33/poses.mjs OUT
import fs from 'node:fs';import {open} from './open.mjs'
const out=process.argv[2]??'qa-output/poses/';fs.mkdirSync(out,{recursive:true})
const {page,close}=await open()
try{
  await page.waitForTimeout(500);await page.keyboard.press('e');await page.waitForFunction(()=>window.ring);await page.waitForTimeout(400);await page.keyboard.press('p')
  await page.addStyleTag({content:'.ring-ui{display:none!important}'})
  const F={x:0,y:0,vx:0,vy:0,state:'stand',t:0,serial:1,stun:0,life:90,max:100,meter:50,armour:100,combo:0,dealt:0,height:'high',power:1}
  const at=(move,t)=>({state:'attack',move,t}),list=[
    ['stance',{},{},1.3],['jab',at('jab',6),{state:'hurt',height:'high',stun:14,t:3},1.1],['cross',at('cross',7),{state:'hurt',height:'high',stun:17,t:3},1.12],['hook-back',at('hook',4.8),{},1.05],['hook',at('hook',9),{state:'hurt',height:'high',stun:19,t:3},1.05],
    ['body',at('body',7),{state:'hurt',height:'mid',stun:15,t:3},1.05],['upper-back',at('upper',5.4),{},.95],['upper',at('upper',11),{state:'air',t:6,y:.35},.95],['kick',at('kick',10),{state:'hurt',height:'mid',stun:20,t:3},1.4],
    ['round-back',at('round',7.2),{},1.3],['round',at('round',13),{state:'air',t:3,y:.05},1.35],['round-out',at('round',23),{state:'air',t:8,y:.2},1.6],['sweep',at('sweep',11),{state:'air',t:3,y:.05},1.3],['heavy-back',at('heavy',10.8),{state:'stand',guard:1},1.3],['heavy',at('heavy',19),{state:'stagger',stun:60,t:5},1.2],
    ['flying',{...at('flying',9),y:.55},{state:'crouch',guard:1},1.1],['guard',{state:'stand',guard:1},at('cross',7),1.15],['down',{state:'stand'},{state:'down',t:20},1.6],['rise',{state:'crouch'},{state:'rise',t:9},1.4],['kick-up',at('kick',5.4),{},1.35],['sweep-back',at('sweep',6),{},1.3],['sweep-out',at('sweep',19),{state:'down',t:9},1.5],['foe-sweep',{state:'block',height:'low',stun:14,t:3},at('sweep',11),1.35],['foe-round',{state:'block',height:'high',stun:14,t:3},at('round',13),1.35],['foe-heavy',{state:'hurt',height:'mid',stun:20,t:3},at('heavy',19),1.2],['foe-kick',{state:'block',height:'mid',stun:14,t:3},at('kick',10),1.35]]
  for(const [name,a,b,d] of list){
    await page.evaluate(([a,b,F,d,n])=>{const mk=(o,x)=>({...F,...o,x,serial:n});window.fake={phase:'fight',round:n%3,rival:'zurdo',clock:1,left:0,ended:0,stop:0,slow:0,fighters:[mk(a,-d/2),mk(b,d/2)],guard:[!!a.guard,!!b.guard]}},[a,b,F,d,100+list.findIndex(l=>l[0]===name)])
    await page.waitForTimeout(420);await page.screenshot({path:`${out}${name}.jpg`,type:'jpeg',quality:75,clip:{x:290,y:60,width:700,height:600}})
  }
}catch(e){console.log('FAIL',e.message.slice(0,300))}finally{await close()}
