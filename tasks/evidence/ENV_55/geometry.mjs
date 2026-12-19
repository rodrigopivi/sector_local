// Count vertex and index arrays in each stone/glass pair, excluding shared textures and signs.
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
try{
  const {marketBuildings}=await server.ssrLoadModule('/src/mercaderes/build.ts')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const {group}=marketBuildings(stone)
  for(let i=0;i<group.children.length;i+=2){
    let bytes=0,triangles=0
    for(const mesh of group.children.slice(i,i+2)){
      const g=mesh.geometry
      triangles+=g.index.count/3
      for(const a of [g.index,...Object.values(g.attributes)])bytes+=a.array.byteLength
    }
    console.log(i/2+1,bytes,triangles)
  }
}finally{await server.close()}
