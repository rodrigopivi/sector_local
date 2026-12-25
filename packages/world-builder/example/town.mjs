// Builds the invented town beside this file: node town.mjs [SEED]
import {readFileSync,realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {readPack} from 'gen-core'
import {buildWorld,worldKinds} from 'world-builder'

const file=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
/** Fresh copies of the three files. */
export const files=()=>({head:file('pack.json'),files:{'streets.json':file('streets.json'),'houses.json':file('houses.json')}})
/** A world, or the list of mistakes. */
export function build({head,files:content}=files()) {
  const {pack,diagnostics}=readPack(head,content,worldKinds)
  return pack?buildWorld(pack):{world:undefined,diagnostics}
}
if (process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  const town=files()
  if (process.argv[2]) town.head.seed=Number(process.argv[2])
  const {world,diagnostics}=build(town)
  for (const d of diagnostics) console.log(d.file+d.at,d.message)
  for (const h of world?.houses??[]) console.log(h.id.padEnd(22),h.design.style.padEnd(8),h.design.floors+' floors',h.design.wall)
  if (world) console.log(world.sectors.reduce((n,s)=>n+s.shapes.meshes.reduce((k,m)=>k+m.index.length/3,0),0)+' triangles in '+world.sectors.length+' sectors')
}
