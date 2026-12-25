// Prints the numbers that tests/gen_02.test.mjs pins, from the game of today. Run from the repository root.
// GEN_02/reference.json stays as it is: it holds the older map (MOD_22).
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const {reference}=await import(pathToFileURL(process.cwd()+'/tools/generative/baseline.mjs'))
const {reference:{parcels,meshes,bufferBytes,triangles,lights,collisions},repeatable}=await reference('.')
console.log({parcels,meshes:meshes.map(m=>createHash('sha256').update(JSON.stringify(m)).digest('hex').slice(0,16)),sums:[bufferBytes,triangles],lights,collisions,repeatable})
process.exit()
