// Shows a patch from the debug menu as if its definition were already changed. Nothing is written.
//   node tools/generative/editor/preview.mjs parked-bicycles.patch.json
// Checks it, prints the new definitions for src/vehicles/parking.ts, and opens a development server with them.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createServer} from 'vite'

/** The edits in a patch, checked by the rules of the editor. Throws at the first mistake. */
export async function read(text){
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'error'})
  try{
    const {readPatch,edited}=await server.ssrLoadModule('/src/debug/edits.ts'),edits=readPatch(text)
    return {edits,definitions:Object.keys(edits).map(id=>edited(id,edits))}
  }finally{await server.close()}
}
/** A Vite plugin: the game reads its bicycles with the edits in them. */
export const defined=edits=>({name:'edited-definitions',transform(code,id){
  if(id.split('?')[0].endsWith('/src/vehicles/parking.ts'))
    return code+`\nfor(const [id,to] of Object.entries(${JSON.stringify(edits)}))Object.assign(parkedBicycles.find(b=>b.id===id),to)\n`
}})

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  try{
    const {edits,definitions}=await read(readFileSync(process.argv[2],'utf8'))
    console.log(definitions)
    const server=await createServer({plugins:[defined(edits)],server:{host:'127.0.0.1'}})
    await server.listen()
    server.printUrls()
  }catch(error){
    console.error((error.at?error.at+': ':'')+error.message)
    process.exitCode=1
  }
}
