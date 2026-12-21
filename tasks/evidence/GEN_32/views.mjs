// Reuse GEN_02 instrumentation and camera settings in an isolated scratch copy.
// Only the dev server sees the stock override. The normal startup stays unmodified.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const dir='qa-output/GEN_32'
mkdirSync(dir,{recursive:true})
const script=dir+'/views.mjs'
const plugin=`{
  name:'gen32-stock',enforce:'pre',transform(code,id){
    if(!id.endsWith('/src/plaza.ts'))return
    if(!code.includes('marketBuildings(sillar)'))throw Error('Review plaza binding')
    return "import {parcels as stockLots} from './mercaderes/frontages';\\n"+code.replace(
      'marketBuildings(sillar)',"marketBuildings(sillar,{parcel:stockLots.find(l=>l.block===1&&l.side==='north'&&l.start===116.6),seed:"+Number(tag.split('-')[1])+"})")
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
