// Shadows as the player sees them against shadows drawn anew for the same moment, while walking, turning and riding.
//   node tasks/evidence/CORE_46/pictures.mjs DIST [webgl] [shots=16]
import {mkdir,writeFile} from 'node:fs/promises';import {serve,launch,open} from '../../../tools/engine/profile/open.mjs';import {begin,end} from '../../../tools/engine/profile/frames.mjs'
const [dist,...f]=process.argv.slice(2),webgl=f.includes('webgl'),shots=+(f.find(x=>x.startsWith('shots='))?.slice(6)??16),out='qa-output/CORE_46/pictures-'+(webgl?'webgl':'webgpu');await mkdir(out,{recursive:true})
const scenes={'walking, plaza':{at:[31,-29],look:[-40,-29],keys:['w']},'turning, plaza':{at:[20,-20],look:[6,-72],turn:true},'walking, Jerusalén':{at:[187,-110],look:[188,-160],keys:['w']},'riding, plaza':{bike:true,look:[-40,-29],keys:['w']}}
const site=await serve(dist),b=await launch(),{page,errors}=await open(b,site.url+'?play&quality=high',{webgl,context:{viewport:{width:1280,height:720},deviceScaleFactor:1}})
for(const [name,scene] of Object.entries(scenes)){
  await begin(page,scene)
  const r=await page.evaluate(async({shots,turn})=>{
    const g=__game,e=g.renderer.domElement,k=document.createElement('canvas');k.width=e.width;k.height=e.height;const x=k.getContext('2d',{willReadFrequently:true}),out=[]
    const grab=()=>{x.drawImage(e,0,0);return x.getImageData(0,0,k.width,k.height)}
    // Three draws a shadow map once in each frame. Pretend that the next one has begun.
    const tick=()=>g.renderer._nodes.nodeFrame.update(),off=(a,b)=>{let n=0,sum=0;for(let i=0;i<a.data.length;i+=4){const v=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]));sum+=v;if(v>24)n++}return [sum/(a.data.length/4),100*n/(a.data.length/4)]}
    let layers=0;const real=g.renderer._renderObjects;g.renderer._renderObjects=function(l,cam,...a){if(cam.isOrthographicCamera&&l.length>1)layers++;return real.call(this,l,cam,...a)}
    let left=shots,skip=0,seen=0,frames=0,worst=-1,best=null
    await new Promise(done=>{window.__after=()=>{if(turn)g.walk.orbit(9,0);frames++;seen+=layers;layers=0;if(++skip%13||!left)return
      const kept=grab();tick();g.lighting.render(false);const again=grab();tick();layers=0;g.lighting.render(true);const n=layers;layers=0;const full=grab(),d=off(kept,full);out.push({noise:off(kept,again)[1],off:d[1],mean:d[0],anew:n})
      if(d[1]>worst){worst=d[1];x.putImageData(kept,0,0);const a=k.toDataURL('image/png');x.putImageData(full,0,0);best=[a,k.toDataURL('image/png')]}
      if(!--left){window.__after=undefined;done()}}})
    g.renderer._renderObjects=real;return {out,perFrame:seen/frames,best}
  },{shots,turn:!!scene.turn})
  await end(page,scene);if(scene.bike){await page.keyboard.press('e');await page.waitForTimeout(1500)}
  const top=k=>Math.max(...r.out.map(o=>o[k])).toFixed(3)
  console.log(name,'| layers drawn a frame',r.perFrame.toFixed(2),'| drawn anew',r.out[0].anew,'| % of pixels off by more than 24, worst',top('off'),'| same picture twice',top('noise'),'| mean',top('mean'))
  for(const [i,w] of ['kept','full'].entries())await writeFile(`${out}/${name.replace(', ','-')}-${w}.png`,Buffer.from(r.best[i].split(',')[1],'base64'))
}
console.log(errors);await b.close();await site.close()
