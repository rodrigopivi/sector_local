// ENV_61. Triangles and graphics memory of each part of the cafe. node tasks/evidence/ENV_61/cost.mjs
import {createServer} from 'vite'
import * as T from 'three/webgpu'
const s=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'}),l=p=>s.ssrLoadModule('/src/'+p)
const {streets}=await l('streets.ts'),{passageDining}=await l('passageDining.ts'),{buildCafe,furnish,furnishedCafe}=await l('interiors/cafe.ts')
const map=new T.Texture(),stone=new T.MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),town=streets(stone,true),terrace=passageDining(),scene=new T.Scene()
const room=buildCafe(furnishedCafe(),scene,stone,stone,town.getObjectByName('Pasaje de la Catedral').material)
scene.add(town,terrace,room);furnish(room,terrace,scene)
let triangles=0,bytes=0
for(const m of room.children){
  const g=m.geometry,n=(g.index??g.attributes.position).count/3*(m.count??1),lent=terrace.children.some(o=>o.geometry===g)
  const b=lent?m.count*76:[g.index,...Object.values(g.attributes)].reduce((sum,a)=>sum+(a?.array.byteLength??0),0)
  triangles+=n;bytes+=b
  console.log(m.name.padEnd(22),String(n).padStart(6),'triangles',String(Math.round(b/1024)).padStart(5),'kB',lent?'(shape shared with the terrace)':'')
}
console.log('total'.padEnd(22),String(triangles).padStart(6),'triangles',String(Math.round(bytes/1024)).padStart(5),'kB')
await s.close()
