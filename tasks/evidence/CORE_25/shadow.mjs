// On this computer: what does one frame draw, and how much of it is the sun's shadow maps?
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve','qa-output/CORE_25/dist','qa-output/CORE_25/shadow-reports','8460']);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),c=await b.newContext({...devices['iPhone 14 landscape']}),p=await c.newPage()
await p.goto('http://127.0.0.1:8460/?play&quality=low&cap=60&t=play');await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:60000});await p.waitForTimeout(8000)
console.log(JSON.stringify(await p.evaluate(async()=>{const g=window.__game,r=g.renderer,suns=[];g.scene.traverse(o=>{if(o.isLight&&o.castShadow)suns.push(o)})
  const out={};for(const [name,moving] of [['still',false],['moving',true]]){let a=0;window.__frame=c=>{if(moving){a+=.01;c.position.set(0,2,30);c.lookAt(Math.sin(a)*20,1.6,30-Math.cos(a)*20);c.updateMatrixWorld()}return moving};await new Promise(q=>setTimeout(q,1500))
    // Count per camera inside one frame.
    const per={},real=r._renderObjects;r._renderObjects=function(list,cam,...rest){const k=cam.isOrthographicCamera?'shadow or full screen':'view '+(cam.uuid.slice(0,4));per[k]??={objects:0,triangles:0};for(const i of list){per[k].objects++;const geo=i.object.geometry;per[k].triangles+=Math.round((geo.index?geo.index.count:geo.attributes.position.count)/3*(i.object.count??1))}return real.call(this,list,cam,...rest)}
    const from=window.__drew;while(window.__drew<from+20)await new Promise(q=>setTimeout(q,5));r._renderObjects=real;const n=window.__drew-from;for(const v of Object.values(per)){v.objects=Math.round(v.objects/n);v.triangles=Math.round(v.triangles/n)}out[name]=per}
  return {suns:suns.length,...out}}),null,1));await b.close();s.kill()
