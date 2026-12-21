// Reuse GEN_02 instrumentation and camera settings in an isolated scratch copy.
// Only the dev server sees the bicycle. The normal startup stays unmodified.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const dir='qa-output/GEN_08'
mkdirSync(dir,{recursive:true})
const script=dir+'/views.mjs'
const inject=`
import {pilotBicycle} from '/src/generative/adapters/bicycle.ts'
import {resolvePack} from '/src/generative/resolve.ts'
import {validatePack} from '/src/generative/validate.ts'
import {marketFloor as pilotFloor} from '/src/mercaderes/route.ts'
import cities from '/content/fixtures/gen03/cities.json'
import families from '/content/fixtures/gen04/families.json'
import pack from '/content/fixtures/gen31/mercaderes.json'
import bike from '/content/pilot/bicycle.json'
function park(red){
  const text=JSON.stringify({...pack,records:pack.records.map(r=>r.id===bike.id?bike:r)})
  const scenario=!red?undefined:{id:'author.b',packId:pack.id,contentVersion:2,records:{[bike.id]:{paint:'#6e1f1c'}}}
  return pilotBicycle(resolvePack(validatePack(text,cities[0]),{families,ground:pilotFloor,scenario})).mesh
}
`
const plugin=`{
  name:'gen08-park',enforce:'pre',transform(code,id){
    if(!id.endsWith('/src/plaza.ts'))return
    const mode=tag.split('-')[1]
    if(mode==='base')return
    const start='const market=marketBuildings(sillar)'
    if(!code.includes(start))throw Error('Review plaza binding')
    return ${JSON.stringify(inject)}+code.replace(start,start+';scene.add(park('+(mode==='red')+'))')
  }
}`
const source=readFileSync('tools/generative/baseline.mjs','utf8')
  .replaceAll('qa-output/GEN_02',dir)
  .replaceAll('tasks/evidence/GEN_02/views/',dir+'/')
  .replace('const dev=await serve(root,tag)','const dev=await serve(root,tag,['+plugin+'])')
  .replace('const list=await poses(root)',"const list={'pilot-stand':(await poses(root))['pilot-stand']}")
  .replace("[2,'dusk'],",'')
writeFileSync(script,source)
for(const backend of ['gpu','gl'])for(const mode of ['base','green','red']){
  const tag=backend+'-'+mode
  if(existsSync(dir+'/'+tag+'.json'))throw Error('Preserve prior run before recapturing '+tag)
  execFileSync(process.execPath,[script,'views',tag,backend],{stdio:'inherit'})
}
