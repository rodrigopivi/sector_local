// node tasks/evidence/CORE_41/people.mjs DIST OUT TAG [night] [low] : three people in each of six streets, with the player there
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync} from 'node:fs'
const [dist,out,tag,...f]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*600),v=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_41/r',String(port)]);await new Promise(r=>v.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:640,height:480}});p.on('pageerror',e=>console.log('PAGE',e.message));await p.goto(`http://127.0.0.1:${port}/?play&quality=${f.includes('low')?'low':'high'}`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
if(f.includes('night')){await p.getByText('Noche',{exact:true}).first().click();await p.waitForTimeout(9000)}
await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
for(const [n,x,z] of [['plaza',-20,30],['catalina',-57,-230],['mercaderes',150,-60],['sanfran',68,-230],['ugarte',0,-309],['moral',-120,-184]]){
 await p.evaluate(([x,z])=>{window.__at={x,z};window.__frame=q=>{Object.assign(__game.walk.feet,{x,z});q.position.set(x,3,z);q.lookAt(x+5,1.6,z-10);q.updateMatrixWorld();return true}},[x,z]);await p.waitForTimeout(4500)
 const got=await p.evaluate(({x,z})=>{const l=[];__game.scene.traverse(o=>{if(!o.isSkinnedMesh||o.name!=='resident')return;let vis=true;for(let q=o;q;q=q.parent)vis&&=q.visible;const h=o.skeleton.bones[0];h.updateWorldMatrix(true,false);const e=h.matrixWorld.elements;l.push({vis,d:Math.hypot(e[12]-x,e[14]-z),x:e[12],y:e[13],z:e[14],id:o.id})});return l.filter(q=>q.d<45).sort((a,b)=>a.d-b.d)},{x,z})
 console.log(n,got.length,'wrong format',await p.evaluate(()=>{const w=window.__formats??=new Map();let bad=0;__game.scene.traverse(o=>{if(o.name!=='resident')return;const c=o.geometry.attributes.color,f=c.array.constructor.name+c.itemSize+c.normalized;if(w.has(o.id)&&w.get(o.id)!==f)bad++;if(!w.has(o.id))w.set(o.id,f)});return bad}))
 for(const [i,t] of got.slice(0,4).entries()){await p.evaluate(({x,z,id})=>{const o=__game.scene.getObjectById(id);window.__frame=q=>{Object.assign(__game.walk.feet,{x,z});const e=o.skeleton.bones[0].matrixWorld.elements,a=(id%8)*.785;q.position.set(e[12]+3.2*Math.cos(a),e[13]+.7,e[14]+3.2*Math.sin(a));q.lookAt(e[12],e[13]+.1,e[14]);q.updateMatrixWorld();return true}},{x,z,id:t.id});await p.waitForTimeout(500);await p.screenshot({path:`${out}/${n}${i}-${tag}.jpg`,type:'jpeg',quality:88})}
}}finally{await b.close();v.kill()}
