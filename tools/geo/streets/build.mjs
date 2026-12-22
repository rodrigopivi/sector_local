import {plan} from "./plan.mjs"
import {mkdirSync,writeFileSync} from 'node:fs'
import {generate} from './network.mjs'
import {mesh} from './mesh.mjs'
import {audit} from './audit.mjs'

const dir='qa-output/GEO_05'
mkdirSync(dir,{recursive:true})
const network=await generate()
const {data}=network
const report={...audit(network),junctions:data.junctions}
const {points,triangles}=mesh(data)
writeFileSync(dir+'/streets.json',JSON.stringify(data)+'\n')
writeFileSync(dir+'/report.json',JSON.stringify(report,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2)+'\n')
// Metres, Y up. Keep the OSM-derived review model separate from production assets.
writeFileSync(dir+'/streets.obj',['# '+data.attribution,'# '+data.frame+' provisional',
  ...points.map(p=>'v '+p.join(' ')),...triangles.map(t=>'f '+t.map(i=>i+1).join(' '))].join('\n')+'\n')
writeFileSync(dir+'/plan.svg',plan(data))
