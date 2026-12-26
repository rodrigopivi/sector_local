// Trial streets of 40 m at ten older rails. Run it only in a throwaway copy of the project: it writes to content/streets.
import {createServer} from 'vite';import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const v=await createServer({configFile:false,resolve:{dedupe:['three']},server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {rails}=await v.ssrLoadModule('/src/rails.ts');await v.close()
const dir={'santo-domingo':1,'san-juan-2':1,'san-jose':1,melgar:1,ayacucho:1,'jerusalen-5':-1,tejada:-1,'catalina-3':-1,'la-merced':1,'alvarez-thomas':1},out=[]
for(const [id,s] of Object.entries(dir)){const r=rails.find(r=>r.id===id),m=(r.lo+r.hi)/2,w=r.hi-r.lo,p=a=>r.axis==='z'?[m,a]:[a,m],[x,z]=p(r.at),y=+(r.road?.(x,z)??-.01).toFixed(3),f='content/streets/t-'+id,q=p(r.at+s*40).map(n=>+n.toFixed(3)),side=Math.min(2.2,w*.2)
  mkdirSync(f,{recursive:true});const put=(n,j)=>writeFileSync(f+'/'+n+'.json',JSON.stringify(j))
  put('pack',{format:'world-pack/2',id:'t.'+id,revision:1,generator:1,seed:3})
  put('streets',{records:[{kind:'street',id:'t-'+id,name:'T '+id,line:[[+x.toFixed(3),+z.toFixed(3),y],[...q,y]],road:+(w-2*side).toFixed(3),walks:[side,side],kerb:.13,surface:'cobble',walkSurface:'slab',basis:'guess',source:'test'}]})
  const h=JSON.parse(readFileSync('content/streets/santa-marta/houses.json'));h.records.at(-1).id='h-'+id;h.records.at(-1).along.street='t-'+id;put('houses',h)
  put('game',{records:[{kind:'view',id:'v',box:[x-150,z-150,x+150,z+150]}]})
  const o=r.axis==='z'?[0,s]:[s,0];out.push([id,x-o[0]*4,z-o[1]*4,Math.atan2(-o[0],-o[1])])}
writeFileSync('go.json',JSON.stringify(out))
