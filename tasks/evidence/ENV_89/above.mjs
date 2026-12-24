// Looks straight down at every crossing, so that sidewalks can be judged.
//   node tasks/evidence/ENV_89/above.mjs DIST OUT [only=name,name]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync} from 'node:fs'
const [dist,out,...flags]=process.argv.slice(2),only=flags.find(f=>f.startsWith('only='))?.slice(5).split(',')
// X, Z, ground and height above it.
const places={merc_jerusalen:[187,-65,0,22],merc_plaza:[66,-62,0,24],merced_se:[60,64,0,24],plaza_sw:[-58,58,0,26],plaza_nw:[-62,-62,0,24],
 sc_moral:[-58,-186,0,22],sf_moral:[66,-185,0,22],jer_moral:[189,-184,0,22],sc_ugarte:[-58,-308,0,22],sf_ugarte:[66,-308,0,22],jer_ugarte:[191,-308,0,22],
 sc_zela:[-58,-431,0,22],sf_zela:[66,-431,0,26],jer_zela:[193,-430,0,22],sc_grau:[-59,-555,0,22],jer_grau:[198,-553,0,24],passage_w:[-58,-120,0,24],passage_e:[66,-120,0,24],
 bol_grau:[-176,-555,0,24],vil_grau:[-247,-548,0,26],bol_zela:[-176,-431,0,22],vil_zela:[-243,-431,0,22],bol_ugarte:[-176,-311,0,22],vil_ugarte:[-243,-311,0,22],
 bol_moral:[-176,-187,0,22],vil_moral:[-243,-190,0,22],bol_agustin:[-178,-68,0,22],vil_agustin:[-243,-68,0,22],sucre_bolognesi:[-180,53,0,24],cruz_bolognesi:[-270,53,0,24],moran:[190,62,0,24],moran_w:[66,58,0,24],
 marina_agustin:[-442,-82,-17,26],marina_moral:[-382,-226,-16,26],marina_ugarte:[-356,-298,-15,26],marina_bolognesi:[-476,54,-12,28],church_sq:[56,-400,0,34]}
mkdirSync(out,{recursive:true})
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ENV_89/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:800,height:800}});p.on('pageerror',e=>console.log('PAGE',e.message))
await p.goto(`http://127.0.0.1:${port}/?play&quality=high&sectors=off`);await p.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});await p.waitForTimeout(5000)
await p.evaluate(()=>__game.scene.traverse(o=>{if(o.isSkinnedMesh||/Residentes|Palomas/.test(o.name))o.layers.mask=0}))
for(const [k,[x,z,y,h]] of Object.entries(places)){if(only&&!only.includes(k))continue
 await p.evaluate(([x,z,y,h])=>{window.__frame=c=>{c.position.set(x,y+h,z+.01);c.up.set(0,0,-1);c.lookAt(x,y,z);c.up.set(0,1,0);c.updateMatrixWorld();return true}},[x,z,y,h]);await p.waitForTimeout(500)
 await p.screenshot({path:`${out}/${k}.jpg`,type:'jpeg',quality:80})}
}finally{await b.close();server.kill()}
