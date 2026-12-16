// Regenerate fixtures.json from the progression module:
//   node tasks/evidence/CORE_04/fixtures.mjs
// tests/progression.test.mjs fails if this file and the module disagree.
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const P=await server.ssrLoadModule('/src/progression/index.ts')
await server.close()

const parts=P.PARTS.map(part=>{
  const state=P.startOf(part)
  return {
    part,
    spawn:P.DEFAULT_SPAWNS[part],
    inventory:state.inventory,
    seals:state.seals,
    mood:P.moodOf(state),
    objective:P.objectiveOf(state),
    checkpoint:JSON.parse(P.encodeCheckpoint(part)),
  }
})
const out={
  schema:P.SCHEMA,version:P.VERSION,storageKey:P.DEFAULT_CONFIG.storageKey,
  units:'world metres, Y up, fountain at origin, −Z toward the Cathedral; yaw = root.rotation.y',
  parts,transitions:P.TRANSITIONS,eventParts:P.EVENT_PART,
  part2Moods:P.DEFAULT_MOODS[2],ending:P.DEFAULT_MOODS.ending,
  sealPrerequisites:P.DEFAULT_CONFIG.sealPrerequisites,corridors:P.DEFAULT_CONFIG.corridors,
  pendingFacts:P.PENDING_FACTS,
}
writeFileSync(new URL('./fixtures.json',import.meta.url),JSON.stringify(out,null,2)+'\n')
console.log('wrote fixtures.json for Parts',parts.map(p=>p.part).join(', '))
