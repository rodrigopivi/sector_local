// The same places in two builds with the clock standing still: day, afternoon, night and falling rain, three qualities, both renderers.
//   node tasks/evidence/CORE_47/same.mjs BEFORE AFTER
import {writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import {serve,launch} from '../../../tools/engine/profile/open.mjs'
const builds=process.argv.slice(2,4),out='qa-output/CORE_47/pictures',places=['Pileta','Catedral','Galería municipal'];await mkdir(out,{recursive:true})
const freeze=()=>{let v=419;Math.random=()=>(v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296;const raf=requestAnimationFrame.bind(window);window.nextPaint=()=>new Promise(raf);window.requestAnimationFrame=f=>raf(()=>f(1000));performance.now=()=>1000}
const sites=await Promise.all(builds.map(serve)),b=await launch();let same=0,all=0;const errors=[]
async function tour(site,gl,quality){
  const c=await b.newContext({viewport:{width:960,height:540},deviceScaleFactor:1,reducedMotion:'reduce'}),p=await c.newPage(),shots={}
  p.on('pageerror',e=>errors.push(e.message));if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));await p.addInitScript(freeze)
  await p.goto(site.url+'?quality='+quality);await p.waitForSelector('canvas[data-residents="ready"]',{timeout:90000});await p.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
  const samples=await p.evaluate(()=>__game.renderer.samples)
  for(const [light,rain] of [['Amanecer'],['Tarde'],['Noche'],['Tarde',true],['Noche',true]]){
    await p.evaluate(async([light,rain])=>{
      const press=t=>[...document.querySelectorAll('button')].find(b=>b.textContent===t).click(),w=document.querySelector('.weather')
      if(w.getAttribute('aria-pressed')==='true'){press('Lluvia');while(w.disabled||w.getAttribute('aria-pressed')==='true')await nextPaint()}
      press(light);await nextPaint()
      // Drops fall only when the visitor has not asked for less motion. The clock stands still, so they hang in the air.
      if(rain){const real=matchMedia;window.matchMedia=q=>q.includes('reduced-motion')?{matches:false}:real.call(window,q);w.click();while(w.disabled||w.getAttribute('aria-pressed')!=='true')await nextPaint();window.matchMedia=real}
    },[light,rain])
    for(const place of places){
      await p.evaluate(async place=>{const s=document.querySelector('select');s.selectedIndex=[...s.options].findIndex(o=>o.text===place);for(let i=0;i<4;i++){s.dispatchEvent(new Event('change'));await nextPaint();await nextPaint()}},place)
      let last,now;for(let i=0;i<8;i++){now=await p.screenshot();const h=createHash('sha256').update(now).digest('hex');if(h===last)break;last=h;await p.evaluate(async()=>{document.querySelector('select').dispatchEvent(new Event('change'));await nextPaint();await nextPaint()})}
      shots[[light,rain?'rain':'dry',place].join(' ')]=now
    }
  }
  await c.close();return {samples,shots}
}
for(const gl of [false,true])for(const quality of ['high','medium','low']){
  const [before,after]=await Promise.all(sites.map(s=>tour(s,gl,quality))),name=(gl?'webgl':'webgpu')+' '+quality,wrong=[]
  for(const k in before.shots){all++;if(before.shots[k].equals(after.shots[k]))same++;else wrong.push(k)
    if(!after.shots[k].equals(before.shots[k])||quality==='high')for(const [n,r] of [['before',before],['after',after]])await writeFile(`${out}/${name} ${k} ${n}.png`.replaceAll(' ','-').replace('qa-output-','qa-output/'),r.shots[k])}
  const kinds=new Set(Object.values(after.shots).map(x=>createHash('sha256').update(x).digest('hex'))).size
  console.log(name,'samples',before.samples,'to',after.samples,'different places',kinds,wrong.length?'NOT EQUAL '+wrong:'all equal')
}
console.log(same,'of',all,'pictures are equal',errors);await b.close();for(const s of sites)await s.close()
