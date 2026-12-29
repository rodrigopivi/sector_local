// Views of the sidewalk by San Francisco. node shots.mjs DIST NAME OUT
import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite'
const [dist,name,out]=process.argv.slice(2),s=await preview({logLevel:'error',build:{outDir:dist},preview:{host:'127.0.0.1',port:0}}),b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
const views={corner:[70,2.9,-421,79,1.3,-437],along:[104,3.1,-430.5,72,.6,-435],above:[80,27,-431.9,80,1,-432],joint:[96,2.6,-431,90,1.1,-436],steps:[77,2.8,-430.5,85,1.2,-437]}
try{const p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>console.log('PAGE',e.message));await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/?play&quality=high&sectors=off`);await p.waitForFunction(()=>window.__game&&document.querySelector('canvas').dataset.residents==='ready',null,{timeout:60000});await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await p.waitForTimeout(4000)
for(const [k,v] of Object.entries(views)){await p.evaluate(v=>{window.__frame=k=>{k.position.set(v[0],v[1],v[2]);k.fov=60;k.updateProjectionMatrix();k.lookAt(v[3],v[4],v[5]);k.updateMatrixWorld();return true}},v);await p.waitForTimeout(700);await p.screenshot({path:`${out}/${k}-${name}.jpg`,type:'jpeg',quality:80})}
}finally{await b.close();await s.close();process.exit()}
