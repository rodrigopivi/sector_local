// Writes tasks/evidence/GEN_02/reference.json again for the pinned older map. Run from the repository root.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
globalThis.location={search:'?jerusalen=off&moran=off&grau=off&interiors=off&north=off&sanfrancisco=old'}
const {reference}=await import(pathToFileURL(process.cwd()+'/tools/generative/baseline.mjs'))
writeFileSync('tasks/evidence/GEN_02/reference.json',JSON.stringify(await reference('.'),null,1)+'\n');process.exit()
