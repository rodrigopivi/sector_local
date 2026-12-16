import { createServer } from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts')
await server.close()
for(const fps of [30,60])for(const input of [.5,1]){
 const p=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8)
 const row={fps,input}
 for(const [name,dir,sprint,duration] of [['walk',1,false,1],['sprint',1,true,1],['reverse',-1,true,1],['stop',0,false,1]]){
   const z=p.feet.z
   let last=z,peak=0
   for(let i=1;i<=fps*duration;i++){
     p.step(1/fps,0,-dir*input,sprint)
     if(i===Math.round(fps/10))row[name+'100ms']=+(z-p.feet.z).toFixed(5)
     peak=Math.max(peak,z-p.feet.z)
     if(name==='stop' && last===p.feet.z && !row.stopTime)row.stopTime=(i-1)/fps
     last=p.feet.z
   }
   if(name==='reverse')row.reversalOvershoot=+peak.toFixed(5)
   row[name]=+(z-p.feet.z).toFixed(5)
 }
 console.log(JSON.stringify(row))
}
