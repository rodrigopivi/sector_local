// Everything the ordinary map builds near the cafe, plus all collision, floors and camera heights, as one hash per part.
// node tasks/evidence/ENV_60/same.mjs CHECKOUT    Run it on main and on this branch.
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import * as T from 'three/webgpu'
const root=process.argv[2]??'.'
const s=await createServer({root,configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'}),l=p=>s.ssrLoadModule('/src/'+p)
const {streets}=await l('streets.ts'),{passageDining,sidewalkPaving}=await l('passageDining.ts'),{passagePaving,cobbles}=await l('terraces.ts')
const {marketBuildings,marketPaving}=await l('mercaderes/build.ts'),{buildDistrict}=await l('sanFrancisco/route.ts'),{district}=await l('sanFrancisco/contracts.ts')
const {buildCatalina}=await l('santaCatalina/build.ts'),{crossBuildings}=await l('crossStreets/build.ts')
const t=await l('traversal.ts'),d=await l('portalStairs.ts'),rain=await l('rain.ts'),{followCamera}=await l('follow.ts')
const map=new T.Texture(),stone=new T.MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const geometry=g=>h=>g.traverse(m=>{if(m.isMesh)for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)])if(a)h.update(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))})
const mesh=g=>new T.Mesh(g),bays=d.portalDimensions.bays,floor=d.portalDimensions.floor
const parts={
  streets:geometry(streets(stone)),
  passage:h=>[passageDining(),mesh(passagePaving()),mesh(sidewalkPaving()),mesh(cobbles())].forEach(g=>geometry(g)(h)),
  facades:h=>[marketBuildings(stone).group,mesh(marketPaving()),buildDistrict({layout:district,stone}).group,buildCatalina(stone,()=>{}).group,crossBuildings(stone).group].forEach(g=>geometry(g)(h)),
  collision:h=>h.update(JSON.stringify(t.collisionLayout(bays,floor).blocks)),
  floor:h=>{const ground=t.groundSampler();for(let x=-75;x<240;x+=1.3)for(let z=-210;z<70;z+=1.7)h.update(String(ground({x,z}))+rain.clearance(x,z))
    for(let x=0;x<20;x+=.1)for(let z=-136;z<-120;z+=.1)h.update(String(ground({x,z}))+rain.clearance(x,z))},
  camera:h=>{const {blocks}=t.createTraversal(bays,floor),camera=new T.PerspectiveCamera(65,16/9),rig=followCamera(camera,blocks)
    for(let i=0;i<4000;i++){rig.orbit(61,i%40-20);rig.zoom(i%30-15);rig.follow({x:Math.sin(i)*50,y:.05,z:-120.7+Math.cos(i*1.7)*4},1/60,false);h.update(camera.position.toArray().join()+camera.rotation.x)}},
}
for(const [name,write] of Object.entries(parts)){const h=createHash('sha256');write(h);console.log(name.padEnd(10),h.digest('hex').slice(0,24))}
await s.close()
