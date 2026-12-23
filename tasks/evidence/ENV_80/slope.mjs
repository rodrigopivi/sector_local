// Slope of the park road every few metres.   node tasks/evidence/ENV_80/slope.mjs
import {createServer} from 'vite'
const v=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),{lines:{loop:p}}=await v.ssrLoadModule('/src/chili/layout.ts')
let s=0;const out=[];for(let i=1;i<p.length;i++){const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);out.push([s,d,(p[i][2]-p[i-1][2])/d*100,p[i][2]]);s+=d}
console.log('length',s.toFixed(0),'m, climb',(p.at(-1)[2]-p[0][2]).toFixed(2),'m, steepest',Math.max(...out.map(o=>o[2])).toFixed(1),'%')
for(let a=0;a<s;a+=20){const o=out.find(o=>o[0]+o[1]>=a);console.log(a+' m',o[2].toFixed(1)+' %','height',o[3].toFixed(1))}
await v.close()
