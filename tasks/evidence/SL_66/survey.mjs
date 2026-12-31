// SL_66. Which places of the plaza can be seen from the roof of the Portal de la Municipalidad. Writes a map: # hidden, letters show what hides them.
import {createServer} from 'vite';import {chromium} from '../../../tools/chrome.mjs'
const hook={name:'see',enforce:'pre',transform(c,id){if(!/arequipa\/start\.ts$/.test(id))return
  return "import {Raycaster as __R,Vector3 as __V} from 'three/webgpu'\n"+c.replace("lighting.render(moved?'moving':false)",";(window as any).__game??={scene,camera,residents,walk,R:__R,V:__V};lighting.render(moved?'moving':false)")}}
const s=await createServer({logLevel:'error',plugins:[hook],server:{host:'127.0.0.1',port:0,hmr:false}});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:900,height:600}});await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:60000});await p.waitForTimeout(2500)
 const eye=[-1.6,15.25,57.5],t0=Date.now()
 const r=await p.evaluate(async eye=>{
  const {scene,R,V}=window.__game,list=[],skip=/resident|shadow|sky|cloud|pigeon|Entry|ground|paving/i
  scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isMesh&&o.visible&&!o.isSkinnedMesh&&!skip.test(o.name))list.push(o)})
  const ray=new R(),from=new V(...eye),rows=[],names={},t=performance.now();ray.camera=window.__game.camera
  for(let z=-44;z<=46;z+=4){let row='';for(let x=-46;x<=46;x+=4){
   if(performance.now()-t>70000){row+='?';continue}
   const to=new V(x,1.2,z),d=to.clone().sub(from),l=d.length();ray.set(from,d.normalize());ray.far=l-.4;ray.near=1.2
   const h=ray.intersectObjects(list,false)[0];if(!h)row+='.';else{const n=h.object.name||h.object.parent?.name||'?';names[n]??=String.fromCharCode(65+Object.keys(names).length);row+=names[n]}}
   rows.push(String(z).padStart(4)+' '+row);await new Promise(r=>setTimeout(r))}
  return {rows,names,n:list.length}},eye)
 console.log(r.rows.join('\n'));console.log(JSON.stringify(r.names),r.n,(Date.now()-t0)/1000)
}catch(e){console.log('FAIL',e.message.slice(0,300))}finally{await b.close();await s.close();process.exit()}
