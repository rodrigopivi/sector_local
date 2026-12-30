// Plays M03 with real keys or taps: a loss and a second try, pause, three knockouts, the save, return and replay.
// START=replay begins from a finished campaign and the replay address.
// MODE=desktop|phone [LEVEL=easy|normal|hard] [OUT=folder] node tasks/evidence/SL_33/play.mjs
import {tunes} from '../SL_63/tunes.mjs'
import fs from 'node:fs';import assert from 'node:assert/strict';import {open,bar,key} from './open.mjs'
const again=process.env.START==='replay',touch=process.env.MODE==='phone',name=touch?'phone':'desktop',out=process.env.OUT??'qa-output/play/';fs.mkdirSync(out,{recursive:true})
const t0=Date.now(),log=(...a)=>console.log(name,((Date.now()-t0)/1000).toFixed(1),...a);let code=0
const {page,errors,close}=await open({touch,level:process.env.LEVEL??'normal',lang:touch?'en':'es',calm:touch,...again?{done:3,query:'&replay=M03'}:{}})
const cdp=await page.context().newCDPSession(page)
try{
  const shot=k=>page.screenshot({path:`${out}${name}-${k}.jpg`,type:'jpeg',quality:80}),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).completed,key)
  const phase=s=>page.waitForFunction(s=>document.querySelector('.ring-ui').dataset.phase===s,s,{timeout:90000}),press=(k,s)=>touch?page.locator('.ring-ui '+s).tap():page.keyboard.press(k)
  await page.waitForTimeout(700);await shot('offer');await press('e','.go');await phase('intro');await page.waitForTimeout(500);await shot('intro');await phase('fight')
  // Fingers and keys, both held as a person holds them.
  const keys={left:'a',right:'d',up:'w',down:'s',punch:'j',kick:'k',heavy:'l',guard:'Space',fury:'i'},down=new Set(),boxes={}
  if(touch)for(const k of Object.keys(keys))boxes[k]=await page.locator(`[data-move=${k}]`).boundingBox()
  const touches=()=>[...down].map(k=>({x:boxes[k].x+boxes[k].width/2,y:boxes[k].y+boxes[k].height/2,id:Object.keys(keys).indexOf(k)+1}))
  async function hold(k,on){if(on===down.has(k))return;if(on)down.add(k);else down.delete(k)
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',touchPoints:touches()});else await page.keyboard[on?'down':'up'](keys[k])}
  const tap=async k=>{await hold(k,true);await hold(k,false)},still=async()=>{for(const k of [...down])await hold(k,false)}
  await press('p','.pause');await phase('paused');const a=await page.evaluate(()=>window.ring.f.clock);await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>window.ring.run.read().clock),a);await shot('pause');await press('e','.go');await phase('fight')
  if(!touch&&!again){const s=Date.now();await phase('lost');log('stood still, lost after',(Date.now()-s)/1000);await shot('lost');assert.equal((await read()).length,2);await press('e','.go');await phase('fight')}
  await page.evaluate(()=>{window.samples=[]});const seen=new Set(),begun=Date.now();let tries=0,round=0
  for(;;){
    const f=await page.evaluate(()=>{const f=window.ring.run.read();return {p:document.querySelector('.ring-ui').dataset.phase,r:f.round,stop:f.stop,f:f.fighters.map(q=>({...q}))}})
    if(f.p==='won'||Date.now()-begun>200000)break
    if(f.r!==round){round=f.r;log('round',round+1)}
    if(f.p==='lost'){log('lost to',f.r+1);await still();if(++tries>5)throw Error('too many losses');await press('e','.go');await phase('fight');continue}
    if(f.p!=='fight'){await still();const k='ko'+f.r;if(f.p==='ko'&&!seen.has(k)){seen.add(k);await page.waitForTimeout(620);await shot(k)}await page.waitForTimeout(30);continue}
    const [me,he]=f.f,d=he.x-me.x,danger=(he.state==='attack'&&he.t>3||he.state==='jump')&&d<1.8&&me.state!=='attack'
    await hold('guard',danger);await hold('down',danger&&he.move==='sweep'||!danger&&me.move==='cross')
    await hold('right',!danger&&d>1.05)
    if(!danger){
      if(me.meter>=100&&d<1.35){await tap('fury');if(!seen.has('fury')){seen.add('fury');await page.waitForTimeout(420);await shot('fury')}}
      else if(me.move==='cross')await tap('heavy')
      else if(he.state==='air'&&d<1.2)await tap('punch')
      else if(d<1.45)await tap(d>1.2?'kick':'punch')
    }
    const k=me.move??he.move;if(k&&f.stop&&seen.size<14&&!seen.has(k)){seen.add(k);await shot('hit-'+k)}
    await page.waitForTimeout(18)
  }
  await still();await phase('won');log('won, losses on the way',tries,'after',(Date.now()-begun)/1000);await page.waitForTimeout(500);await shot('won')
  log('draws',await page.evaluate(()=>{const a=window.samples,d=a.slice(1).map((s,i)=>s[0]-a[i][0]).sort((x,y)=>x-y);return {n:a.length,median:+d[d.length>>1].toFixed(1),p99:+d[Math.floor(d.length*.99)].toFixed(1),submit:+(a.reduce((s,f)=>s+f[1],0)/a.length).toFixed(2)}}))
  const saved=await read();assert.deepEqual(saved[2].evidence,['round1','round2','round3']);
  // SL_36. Nothing marks a mission that is won: not in the plaza, not on the map, not after loading again.
  const marked=()=>page.evaluate(async()=>{const {marks}=await import('/src/cities/arequipa/minimap.ts');return {map:marks.size,pin:!document.querySelector('.mission-pin').hidden,card:!(document.querySelector('.ring-ui')?.hidden??true)}})
  // Since SL_40 the next mission has its own mark.
  const clear={card:false},shown=async()=>({card:(await marked()).card}),loaded=()=>page.waitForFunction(()=>document.querySelector('.express')&&document.querySelector('.mission-pin'))
  assert.match(await page.locator('.ring-ui .offer p').innerText(),/no hay más misiones|No more missions|otro trabajo|Another job/)
  await press('e','.go');await page.waitForTimeout(700);await shot('return');log('tune of victory',JSON.stringify(await tunes(page)));assert.deepEqual(await shown(),clear)
  await page.keyboard.press('e');await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>document.body.classList.contains('in-ring')),false)
  assert.ok(!page.url().includes('replay'));await page.reload();await loaded();await page.waitForTimeout(3000);assert.deepEqual(await shown(),clear);await shot('reload')
  await page.goto(page.url()+'&replay=M03');await bar(page);assert.deepEqual(await shown(),{card:true})
  assert.match(await page.locator('.ring-ui .go').innerText(),/Repetir|Replay/);await press('e','.go');await phase('fight');if(touch){await page.locator('.ring-ui .pause').tap();await page.locator('.ring-ui .out').tap()}else await page.keyboard.press('q')
  await page.waitForTimeout(700);assert.deepEqual(await shown(),clear);assert.ok(!page.url().includes('replay'));assert.deepEqual(await read(),saved);assert.deepEqual(errors,[]);log('ok: save, return, replay, leave')
}catch(e){log('FAIL',e.message.slice(0,400));code=1}finally{await close();process.exit(code)}
