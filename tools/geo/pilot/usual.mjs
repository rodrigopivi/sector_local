// Hash the street buildings of a checkout as the default game builds them.
//   node tools/geo/pilot/usual.mjs [ROOT]    compare two checkouts by hand
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import * as T from 'three/webgpu'
const root=process.argv[2]??process.cwd()
const server=await createServer({root,configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {crossBuildings}=await server.ssrLoadModule('/src/crossStreets/build.ts'),{buildCatalina}=await server.ssrLoadModule('/src/santaCatalina/build.ts')
const map=new T.Texture(),stone=new T.MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
for(const [name,group] of [['santa catalina',buildCatalina(stone,()=>{}).group],['cross streets',crossBuildings(stone).group]]){
  const hash=createHash('sha256');let meshes=0,bytes=0
  group.traverse(m=>{if(!m.isMesh)return;meshes++;for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)])if(a){hash.update(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));bytes+=a.array.byteLength}})
  console.log(name,meshes,'meshes',bytes,'bytes',hash.digest('hex').slice(0,24))
}
await server.close()
