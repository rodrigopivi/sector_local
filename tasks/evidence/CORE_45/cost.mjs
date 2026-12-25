// Time of one step of the crowd in Node, by turns for two or more folders.   node tasks/evidence/CORE_45/cost.mjs NAME=FOLDER ...
import {createServer} from 'vite';import {resolve} from 'node:path';import {sum} from '../../../tools/engine/wasm/open.mjs'
const all=[];for(const [name,root] of process.argv.slice(2).map(a=>a.split('='))){const s=await createServer({root:resolve(root),cacheDir:resolve('qa-output/CORE_45/cache-'+name),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'});all.push({name,m:await s.ssrLoadModule('/src/pedestrians.ts'),times:{}});await s.close()}
for(const [place,x,z] of [['plaza',31,-29],['Jerusalén',187,-110]])for(let r=0;r<6;r++)for(const v of r%2?[...all].reverse():all){const s=v.m.crowdSimulation({west:true,market:true,talk:true}),t=v.times[place]??=[];for(let i=0;i<1800;i++){const a=performance.now();s.update(1/60,{x,y:0,z});if(r&&i>300)t.push(performance.now()-a)}}
for(const v of all)for(const p in v.times){const q=sum(v.times[p]);console.log(p,v.name,['median','p95','p99','worst'].map(k=>k+' '+q[k].toFixed(2)).join(', '))}
process.exit()
