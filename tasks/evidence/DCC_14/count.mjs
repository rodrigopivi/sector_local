globalThis.location={search:process.argv[2]??''}
const {createServer}=await import('vite'),{MeshStandardMaterial,Texture}=await import('three/webgpu')
const v=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},logLevel:'silent',optimizeDeps:{noDiscovery:true}}),l=p=>v.ssrLoadModule(p),t=new Texture(),m=new MeshStandardMaterial({map:t,normalMap:t,roughnessMap:t})
const J=await l('/src/jerusalen/build.ts'),N=await l('/src/northPilot/build.ts'),C=await l('/src/crossStreets/build.ts'),S=await l('/src/santaCatalina/build.ts'),p=N.northPilot(m,'study');S.buildCatalina(m,()=>{},p);C.crossBuildings(m,p)
const sum=g=>{let n=0,b=0,d=0;g.traverseVisible(o=>{if(o.geometry){d++;n+=o.geometry.index.count/3;for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])b+=a.array.byteLength}});return `${n} triangles ${(b/1e6).toFixed(2)} MB ${d} meshes`}
console.log(process.argv[2]??'new','| Jerusalén group:',sum(J.jerusalenBuildings(m).group),'| northern:',sum(p.finish()),'| timber',J.houses.filter(h=>h.style==='timber').length,p.houses.filter(h=>h.style==='timber').length);await v.close()
