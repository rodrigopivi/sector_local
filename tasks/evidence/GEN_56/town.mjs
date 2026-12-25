// GEN_56. The streets of ENG_04 from the Plaza to the park of San Francisco, with what each kind of ground costs. Used by routes.mjs and tests/gen_56.test.mjs.
import {createServer} from 'vite';import {city,judge} from '../ENG_04/city.mjs'
export {judge}
export async function town(){
  const C=await city({x0:-75,x1:92,z0:-486,z1:41}),v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/GEN_56/cache',logLevel:'silent'}),{surfaceAt}=await v.ssrLoadModule('/src/vehicles/surface.ts')
  await v.close()
  const surface=(x,z)=>C.road(x,z)?'cobbles':surfaceAt({x,z},C.ground({x,z})??0),cost=(x,z)=>({paving:1,cobbles:3,grass:8})[surface(x,z)]
  const at=(id,s)=>{const r=C.P.measure(C.W.DISTRICT_ROUTES[id]),{x,z}=r.at(s*r.total);return {x,z}},[x,z]=C.W.BENCH_SPOTS[0].approach,bench={x,z}
  const asked={'Pavement to bench':[at('sf-left-3',.35),bench],'Pavement to church door':[at('sf-left-3',.8),at('sf-door',.95)],'Church forecourt to bench':[at('sf-atrium',.5),bench],'Plaza to bench, 0.5 km':[{x:14.2,z:13.9},bench],'Into a flower bed':[at('sf-left-3',.8),{x:15,z:-449}],'Inside a house':[at('sf-left-3',.8),{x:88,z:-380}]}
  /** Metres of a path on one kind of ground. */
  const on=(path,kind)=>{let sum=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(l/.05));for(let k=1;k<=n;k++)if(surface(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n)===kind)sum+=l/n}return +sum.toFixed(1)}
  return {...C,cost,asked,on}
}
