globalThis.location={search:(process.argv[3]??'?jerusalen=off&interiors=off&north=off')}
// Everything the closed map builds in Mercaderes and San Francisco, plus rails, walls and floors, as one hash.
import {createHash} from 'node:crypto';import {createServer} from 'vite';import * as T from 'three/webgpu'
const root=process.argv[2],s=await createServer({root,configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'}),l=p=>s.ssrLoadModule(p)
const {marketBuildings,marketPaving}=await l('/src/mercaderes/build.ts'),{buildDistrict}=await l('/src/sanFrancisco/route.ts'),{district}=await l('/src/sanFrancisco/contracts.ts'),b=await l('/src/barriers.ts'),t=await l('/src/traversal.ts'),d=await l('/src/portalStairs.ts'),rain=await l('/src/rain.ts')
const map=new T.Texture(),stone=new T.MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),h=createHash('sha256')
const geo=g=>g.traverse(m=>{if(m.isMesh)for(const a of [m.geometry.index,...Object.values(m.geometry.attributes)])if(a)h.update(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))})
geo(marketBuildings(stone).group);geo(new T.Mesh(marketPaving()));geo(buildDistrict({layout:district,stone}).group);geo(b.roadBarriers())
h.update(JSON.stringify(b.exits));h.update(JSON.stringify(t.collisionLayout(d.portalDimensions.bays,d.portalDimensions.floor).blocks))
const ground=t.groundSampler();for(let x=-75;x<240;x+=1.3)for(let z=-470;z<70;z+=1.7)h.update(String(ground({x,z}))+rain.clearance(x,z))
if(process.argv[3]){const J=await l('/src/jerusalen/build.ts'),W=await l('/src/jerusalen/walkers.ts');geo(J.jerusalenBuildings(stone).group);const P=J.jerusalenPaving();geo(new T.Mesh(P.walks));geo(new T.Mesh(P.road));h.update(JSON.stringify([W.jerusalenRoutes,W.jerusalenWalkers,J.houses]))}
console.log(h.digest('hex').slice(0,24),root.split('/').slice(-3).join('/'));await s.close()
