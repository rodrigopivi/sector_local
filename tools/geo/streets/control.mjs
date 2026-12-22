import {createServer} from 'vite'

// Read the same authored sections as the playable district without starting a dev server.
export async function control(){
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  try{
    const load=id=>server.ssrLoadModule('/src/'+id+'.ts')
    const {district,precinct,routeBase,gardenLevel}=await load('sanFrancisco/contracts')
    const west=await load('santaCatalina/layout')
    const cross=await load('crossStreets/layout')
    const {walkingSurface}=await load('sanFrancisco/route')
    const {groundSampler}=await load('traversal')
    return {district,precinct,routeBase,gardenLevel,west,cross,walkingSurface,ground:groundSampler()}
  }finally{await server.close()}
}
