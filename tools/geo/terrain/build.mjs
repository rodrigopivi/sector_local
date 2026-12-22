import {profiles} from './profiles.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir='qa-output/GEO_04'
const data=await profiles()
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/profiles.json',JSON.stringify(data,null,2)+'\n')
