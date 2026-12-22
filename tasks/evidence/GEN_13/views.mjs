import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const dir='qa-output/GEN_13'
mkdirSync(dir,{recursive:true})
const tag=process.argv[2]
if(!tag||!/^[a-z0-9-]+$/.test(tag))throw Error('Provide a fresh capture tag')
if(existsSync(dir+'/views/'+tag+'-gpu-dawn-pilot.jpg'))throw Error('Capture already exists')
const script=dir+'/views.mjs'
writeFileSync(script,readFileSync('tools/generative/baseline.mjs','utf8')
  .replaceAll('qa-output/GEN_02',dir).replace('tasks/evidence/GEN_02/views/',dir+'/views/')
  .replace("[2,'dusk'],",'').replace('const list=await poses(root)',`const list={
    pilot:(await poses(root))['pilot-front'], peach:[99,1.65,-68,96,5,-56,80],
    north:[104,1.6,-60,103,4,-72,78], shutters:[139,1.6,-68,140,3,-60,75],
    east:[88,1.65,-64,168,3,-64,70], west:[182,1.65,-64,100,3,-64,70],
    left:[185,1.65,-64,180,3.5,-75,80], right:[185,1.65,-64,180,3.5,-55,80]}`))
for(const backend of ['gpu','gl'])execFileSync(process.execPath,[script,'views',tag+'-'+backend,backend,resolve(process.argv[3]||'.')],{stdio:'inherit'})
