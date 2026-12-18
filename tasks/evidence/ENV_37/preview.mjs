import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const id='ENV_37',folder='qa-output/'+id
mkdirSync(folder,{recursive:true})
const harness=readFileSync('tasks/evidence/ENV_39/views.mjs','utf8')
const plugin=String.raw`plugins:[{name:'district-preview',enforce:'pre',transform(code,path){
 if(tag==='before'||!path.endsWith('/src/sanFrancisco/route.ts'))return
 return "import {buildPark} from './park'\n"+code.replace(/  \/\/ Garden massing[\s\S]*?  function batch/,"  group.add(buildPark({layout,stone,plantTrees}).group)\n  function batch")
}}],`
const poses='street:[48,3.0,-441,26,2.7,-460],inside:[24,2.74,-451,24,2.6,-475],reverse:[36,2.74,-455,56,7,-453],far:[68,2.6,-390,69,5,-454]'
const script=harness.replace('../../../tools','../../tools').replace('ENV_39',id).replace('createServer({root','createServer({'+plugin+'root')
 .replace(/ const gate=.*?\n const street=.*?\n/,' const views={'+poses+'},street=views.street\n')
 .replace(/1,\{plaza,street,.*?\}\]/,'1,views]')
 .replace('await p.waitForTimeout(1200)',`for(const dx of [-.2,-.1,0]){
      await p.evaluate(x=>{window.__camera.position.x=x;window.dispatchEvent(new Event('resize'))},pose[0]+dx)
      await p.waitForTimeout(260)
      if(name==='street' && phase===1 && dx)await p.screenshot({path:dir+'-shift'+dx+'.jpg',quality:88})
   }`)
writeFileSync(resolve(folder,'views.mjs'),script)
await import(resolve(folder,'views.mjs'))
