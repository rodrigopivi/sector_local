import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const id='ENV_36',folder='qa-output/'+id
mkdirSync(folder,{recursive:true})
const harness=readFileSync('tasks/evidence/ENV_39/views.mjs','utf8')
const plugin=String.raw`plugins:[{name:'district-preview',enforce:'pre',transform(code,path){
 if(tag==='before'||!path.endsWith('/src/sanFrancisco/route.ts'))return
 code=code.replace(/  const \{east,south,divide,front\}[^]*?  \/\/ Garden massing/,'  // Garden massing').replace('if(b.top<2)','if(b.top<2 || b.z<=precinct.south && b.x>=precinct.divide && b.x<=precinct.east+1)')
 return "import {buildChurch} from './church'\n"+code.replace('  return {group,solids:',"  group.add(buildChurch({layout,stone,plantTrees}).group)\n  return {group,solids:")
}}],`
const poses='street:[68,1.65,-404,69,5,-454],gate:[61,1.65,-120.75,69,6,-454],moral:[68,1.65,-185,69,5,-454],ugarte:[69,1.65,-308,69,5,-454],zela:[69,1.65,-428,67,9,-454],door:[69,1.65,-443,69,4,-454]'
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
