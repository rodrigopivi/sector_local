import {createServer} from 'vite';import {createHash} from 'node:crypto'
globalThis.location={search:process.argv[2]}
const v=await createServer({root:process.argv[3],server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const l=p=>v.ssrLoadModule('/src/'+p),h=createHash('sha256'),add=x=>h.update(JSON.stringify(x))
const {exits}=await l('barriers.ts'),t=await l('traversal.ts'),r=await l('rain.ts'),P=await l('pedestrians.ts'),{cobbles}=await l('terraces.ts'),{MeshStandardMaterial,Texture}=await v.ssrLoadModule('three/webgpu')
add(exits);add(t.collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8).blocks);const g=t.groundSampler();const a=[]
for(let x=-90;x<215;x+=2.5)for(let z=-600;z<90;z+=2.5)a.push(g({x,z})??null,+r.clearance(x,z).toFixed(4));add(a)
add(P.crowdSimulation({district:true,market:true,west:true}).people.map(p=>[p.route,p.x,p.z]))
const map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),{buildDistrict}=await l('sanFrancisco/route.ts'),{district}=await l('sanFrancisco/contracts.ts'),{buildCatalina}=await l('santaCatalina/build.ts')
for(const root of [buildDistrict({layout:district,stone}).group,buildCatalina(stone,()=>{}).group])root.traverse(o=>{if(o.geometry)h.update(Buffer.from(o.geometry.getAttribute('position').array.buffer))})
h.update(Buffer.from(cobbles().getAttribute('position').array.buffer))
console.log(process.argv[2],process.argv[3].split('/').at(-2),h.digest('hex').slice(0,24));await v.close()
