// What the rain costs: dry, rain without drops, rain with drops. Time of the graphics chip and work of the processor per frame.
import {serve,launch,open} from '../../../tools/engine/profile/open.mjs';import {spread,covered} from '../../../tools/engine/profile/sum.mjs';import {put} from '../../../tools/engine/profile/frames.mjs';import {writeFileSync} from 'node:fs'
const [dist,mode]=process.argv.slice(2),webgl=mode==='webgl',site=await serve(dist),b=await launch(),got={},order=['dry','rain, no drops','rain']
const {page,errors}=await open(b,site.url+'?play&quality=high&measure',{webgl})
const set=async wet=>{await page.evaluate(async wet=>{const b=document.querySelector('.weather')??[...document.querySelectorAll('button')].find(b=>b.textContent==='Lluvia');if((b.getAttribute('aria-pressed')==='true')!==wet)b.click()},wet);await page.waitForTimeout(wet?7000:5000)}
const drops=on=>page.evaluate(on=>{const d=__game.scene.getObjectByName('Lluvia');if(!d)return ['no drops yet'];on?d.layers.enable(0):d.layers.disableAll();return [d.visible,d.geometry.drawRange.count]},on)
for(const [place,at,look,keys] of [['standing',[20,-20],[6,-72],[]],['walking',[31,-29],[-40,-29],['w']]])for(let round=0;round<3;round++){
  for(const s of round%2?[...order].reverse():order){
    await set(s!=='dry');const seen=await drops(s!=='rain, no drops');await put(page,{at,look});for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(1200)
    const r=await page.evaluate(async()=>{const from=performance.now();if(__probe.read){__probe.gpu.length=0;window.__after=()=>__probe.read()}await new Promise(q=>setTimeout(q,4000));window.__after=undefined
      return {gpu:__probe.gpu??[],work:__probe.frames.filter(x=>x.at>from&&x.parts['drawing calls']!==undefined).map(x=>x.work)}})
    for(const k of keys)await page.keyboard.up(k)
    const o=(got[place+', '+s]??={gpu:[],work:[],seen});for(const {passes} of r.gpu)o.gpu.push(covered(passes.map(p=>[p[1],p[2]])));o.work.push(...r.work)
  }
}
const out=Object.fromEntries(Object.entries(got).map(([k,o])=>[k,{gpu:o.gpu.length?spread(o.gpu):null,work:spread(o.work),seen:o.seen}]))
for(const [k,o] of Object.entries(out))console.log(mode,k.padEnd(26),'chip',o.gpu?.median,o.gpu?.p95,'work',o.work.median,o.work.p95,o.seen.join(' '));console.log(errors)
writeFileSync((process.env.OUT??'.')+'/rain-'+mode+'.json',JSON.stringify(out,null,1));await b.close();await site.close();process.exit(0)
