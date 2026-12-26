// What the spray of the fountain costs per frame, in builds by turns, and whether it shows from streets far away.
//   node tasks/evidence/CORE_52/measure.mjs OUT BEFORE_DIST AFTER_DIST [webgl] [far]      (builds from tools/engine/profile/build.mjs)
import {readFileSync,writeFileSync} from 'node:fs'
import {calmly,serve,launch,open,cpu,sources,about} from '../../../tools/engine/profile/open.mjs';import {spread,sumProfile,round} from '../../../tools/engine/profile/sum.mjs';import {put} from '../../../tools/engine/profile/frames.mjs'
const [out,before,after,mode,only]=process.argv.slice(2),builds={before,after},waits=ms=>new Promise(r=>setTimeout(r,ms))
const places={'plaza, fountain in view':[[0,20],[0,0]],'plaza, looking away':[[20,-20],[6,-72]],'Jerusalén, looking along it':[[187,-110],[188,-160]],'Jerusalén, towards the plaza':[[187,-110],[0,0]]}
const got={},errors=[];let info
for(let round=only==='far'?3:0;round<3;round++)for(const name of round%2?['after','before']:['before','after'])await calmly(async()=>{
  const site=await serve(builds[name]),b=await launch(),resolve=sources(builds[name])
  try{
    info??=await about(b);const s=await open(b,site.url+'?play&quality=high',{webgl:mode==='webgl'}),{page,cdp}=s
    await page.evaluate(()=>{let f;__game.scene.traverse(o=>{if(o.geometry?.attributes.position?.count===24360)f=o});window.__drops=f.geometry.attributes.position})
    for(const [place,[at,look]] of Object.entries(places)){
      await put(page,{at,look});await waits(1500)
      const count=()=>page.evaluate(()=>[__probe.frames.filter(x=>x.parts['drawing calls']!==undefined).length,__drops.version]),o=((got[place]??={})[name]??={work:[],spray:[],placed:[]})
      const from=await page.evaluate(()=>performance.now()),[f0,v0]=await count();await waits(4000);const [f1,v1]=await count()
      o.work.push(...await page.evaluate(t=>__probe.frames.filter(x=>x.at>t&&x.parts['drawing calls']!==undefined).map(x=>x.work),from));o.placed.push((v1-v0)/(f1-f0))
      const stop=await cpu(cdp),[g0]=await count();await waits(4000);const [g1]=await count();o.spray.push((sumProfile(await stop(),resolve).inclusive['src/fountainSpray.ts']??0)/(g1-g0))
    }
    errors.push(...s.errors)
  }finally{await b.close();await site.close()}
},got)
const middle=l=>round([...l].sort((a,b)=>a-b)[l.length>>1],3),table=Object.fromEntries(Object.entries(got).map(([p,o])=>[p,Object.fromEntries(Object.entries(o).map(([n,x])=>[n,{spray:middle(x.spray),work:spread(x.work).median,p95:spread(x.work).p95,placed:middle(x.placed)}]))]))
// From the streets farther than 150 m: the same moment drawn with and without the spray, in the part of the picture where the fountain would be.
const line=(x,z,u,v)=>{const l=Math.hypot(u-x,v-z),n=Math.ceil(l/25);return Array.from({length:n+1},(_,i)=>[x+(u-x)*i/n,z+(v-z)*i/n])}
const streets={'plaza, to check the method':[[0,20],[-30,20]],'Mercaderes':line(138,-64,182,-66),'Jerusalén':line(187,-70,188,-540),'Moral':line(40,-185,180,-185),'Ugarte':line(-50,-309,180,-309),'Zela':line(-50,-430,180,-429),'San Francisco':line(59,-150,59,-540),
  'Santa Catalina':line(-59,-150,-59,-540),'Puente Grau':line(-420,-556,180,-556),'Bolívar':line(-176,-540,-176,45),'Villalba':line(-243,-540,-272,45),'San Agustín':line(-140,-67,-260,-68),'Puente Bolognesi':line(-145,52,-540,52),
  'Avenida La Marina':line(-385,-440,-500,40),'San Juan de Dios':line(183,-40,187,60),'Álvarez Thomas, General Morán':line(140,56,185,56)}
const site=await serve(after),b=await launch(),{page,errors:late}=await open(b,site.url+'?play&quality=high',{webgl:mode==='webgl'})
const far=await page.evaluate(async streets=>{
  const g=__game,tick=()=>new Promise(requestAnimationFrame);let mist;g.scene.traverse(o=>{if(o.geometry?.attributes.position?.count===24360)mist=o})
  const root=mist.parent,c=document.createElement('canvas'),src=g.renderer.domElement;c.width=src.width;c.height=src.height;const x=c.getContext('2d',{willReadFrequently:true})
  // Three draws the scene once per frame of the browser unless told that a new one began.
  const shot=box=>{g.renderer._nodes.nodeFrame.update();g.lighting.render(false);x.drawImage(src,0,0);return x.getImageData(...box).data}
  const differ=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>1)n++;return n}
  const out={};g.residents.root.visible=false
  for(const [name,points] of Object.entries(streets)){
    const o=out[name]={points:0,seen:0,pixels:0,noise:0,where:[]}
    for(const [px,pz] of points)for(const high of [false,true]){
      if(name[0]!=='p'&&Math.hypot(px,pz)<150)continue
      let y=2;window.__frame=m=>{m.position.set(px,y,pz);m.lookAt(0,3,0);m.updateMatrixWorld();return true}
      Object.assign(g.walk.feet,{x:px,z:pz});for(let i=0;i<4;i++)await tick()
      y=high?7.9:Math.min(7.9,g.walk.feet.y+1.9);for(let i=0;i<14;i++)await tick()
      const d=Math.hypot(px,pz,y-3),k=c.height/2/Math.tan(g.camera.fov*Math.PI/360)/d,w=Math.min(c.width/2,Math.ceil(k*5)+8),h=Math.min(c.height/2,Math.ceil(k*5)+8),box=[Math.floor(c.width/2-w),Math.floor(c.height/2-h),2*w,2*h]
      root.visible=true;shot(box);const a=shot(box);root.visible=false;const b=shot(box);root.visible=true;const again=shot(box),n=differ(a,b),e=differ(a,again)
      o.points++;o.noise+=e;if(n>e){o.seen++;o.pixels+=n;o.where.push([Math.round(px),Math.round(pz),+y.toFixed(1),n,e])}
    }
  }
  return out
},streets)
await b.close();await site.close();errors.push(...late)
console.table(Object.entries(table).flatMap(([p,o])=>Object.entries(o).map(([n,x])=>({place:p,build:n,...x}))));console.table(far);console.log(errors)
const kept=only==='far'?JSON.parse(readFileSync(out,'utf8')):{info,table};writeFileSync(out,JSON.stringify({...kept,far,errors},null,1));process.exit(0)
