import {createServer} from 'vite'
import {MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {portales}=await server.ssrLoadModule('/src/portales.ts')
const {frontage}=await server.ssrLoadModule('/src/portalStairs.ts')
await server.close()
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
import {PerspectiveCamera,Vector2} from 'three/webgpu'
const name='San Agustín',f=frontage(name),g=portales(name,f.length,15,6.8,stone)
const center=f.world(0,0)
g.position.set(center.x,0,center.z);g.rotation.y=f.yaw;g.updateMatrixWorld()
for(const [x,z,u,y,v,fov] of [[-58,1,-61.16,3.67,-1.05,34],[-59,-59,-62.65,2,-55.82,45]]){
const c=new PerspectiveCamera(fov,1280/720,.18,500)
c.position.set(x,1.8,z);c.lookAt(u,y,v);c.updateMatrixWorld()
let n=0
for(let i=12;i<1280;i+=32)for(let j=13;j<720;j+=30){
 const r=new Raycaster();r.setFromCamera(new Vector2(i/640-1,1-j/360),c)
 const h=r.intersectObject(g,true)
 if(h.length>=2&&Math.abs(h[0].distance-h[1].distance)<.00001){
 if(++n<6)console.log(i,j,g.worldToLocal(h[0].point).toArray())
 }
}
console.log('duplicates',n)
}
