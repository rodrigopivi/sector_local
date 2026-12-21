// Reuse GEN_02 instrumentation and camera settings in an isolated scratch copy.
// Only the dev server sees the stock override. The normal startup stays unmodified.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const dir='qa-output/GEN_06'
mkdirSync(dir,{recursive:true})
const script=dir+'/views.mjs'
const inject=`
import {bindFrontage} from '/src/generative/adapters/frontage.ts'
import {resolvePack} from '/src/generative/resolve.ts'
import {validatePack} from '/src/generative/validate.ts'
import {marketFloor as pilotFloor} from '/src/mercaderes/route.ts'
import cities from '/content/fixtures/gen03/cities.json'
import families from '/content/fixtures/gen04/families.json'
import pack from '/content/fixtures/gen31/mercaderes.json'
import shop from '/content/pilot/shop.json'
function stock(seed){
  const text=JSON.stringify({...pack,records:pack.records.map(r=>r.id===shop.id?shop:r)})
  const scenario=seed===7?undefined:{id:'author.b',packId:pack.id,contentVersion:2,records:{[shop.id]:{seed}}}
  return bindFrontage(resolvePack(validatePack(text,cities[0]),{families,ground:pilotFloor,scenario})).stock
}
`
const plugin=`{
  name:'gen06-stock',enforce:'pre',transform(code,id){
    if(!id.endsWith('/src/plaza.ts'))return
    if(!code.includes('marketBuildings(sillar)'))throw Error('Review plaza binding')
    return ${JSON.stringify(inject)}+code.replace('marketBuildings(sillar)',
      "marketBuildings(sillar,stock("+Number(tag.split('-')[1])+"))")
  }
}`
const source=readFileSync('tools/generative/baseline.mjs','utf8')
  .replaceAll('qa-output/GEN_02',dir)
  .replaceAll('tasks/evidence/GEN_02/views/',dir+'/')
  .replace('const dev=await serve(root,tag)','const dev=await serve(root,tag,['+plugin+'])')
  .replace('const list=await poses(root)',"const list={'pilot-front':(await poses(root))['pilot-front']}")
  .replace("[2,'dusk'],",'')
writeFileSync(script,source)
for(const backend of ['gpu','gl'])for(const seed of [7,8]){
  const tag=backend+'-'+seed
  if(existsSync(dir+'/'+tag+'.json'))throw Error('Preserve prior run before recapturing '+tag)
  execFileSync(process.execPath,[script,'views',tag,backend],{stdio:'inherit'})
}
