// Is there drawn ground at walking height under every open point from Ugarte to the bridge? Avenue and streets together, 20 cm apart.
//   node tasks/evidence/ENV_87/ground.mjs
import {createServer} from 'vite'
const v=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),L=p=>v.ssrLoadModule('/src/'+p)
const B=await L('bolivar/layout.ts'),C=await L('chili/layout.ts'),K=await L('chili/build.ts'),G=await L('bolivar/build.ts'),s=.2,cells=new Map()
const add=(pos,ix)=>{const n=ix?ix.length:pos.count;for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>{const j=ix?ix[i+k]:i+k;return [pos.getX(j),pos.getY(j),pos.getZ(j)]}),X=t.map(p=>p[0]),Z=t.map(p=>p[2]);if(Math.max(...X)<-560||Math.min(...X)>-249||Math.min(...Z)>89||Math.max(...Z)<-402)continue
 const [a,b,c]=t,D=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(D)<1e-9)continue
 for(let x=Math.ceil(Math.min(...X)/s-1e-6);x<=Math.max(...X)/s+1e-6;x++)for(let z=Math.ceil(Math.min(...Z)/s-1e-6);z<=Math.max(...Z)/s+1e-6;z++){const u=((b[2]-c[2])*(x*s-c[0])+(c[0]-b[0])*(z*s-c[2]))/D,w=((c[2]-a[2])*(x*s-c[0])+(a[0]-c[0])*(z*s-c[2]))/D,q=1-u-w;if(u<-1e-3||w<-1e-3||q<-1e-3)continue;const k=x*1e5+z,l=cells.get(k)??[];l.push(u*a[1]+w*b[1]+q*c[1]);cells.set(k,l)}}}
const p=G.bolivarPaving();for(const g of [p.walks,p.road])add(g.getAttribute('position'),g.index.array)
const m=K.marina();m.updateMatrixWorld(true);m.traverse(o=>o.isMesh&&add(o.geometry.getAttribute('position'),o.geometry.index?.array))
let n=0,off=0,worst=0;const miss=new Map(),bad=new Map()
for(let x=-552/s;x<-250/s;x++)for(let z=-400/s;z<87.9/s;z++){const X=x*s,Z=z*s,levels=[];if(B.inside(X,Z))levels.push(B.height(X,Z));if(C.onAvenue(X,Z)&&!(B.inside(X,Z)&&!(Z>40)))levels.push(C.avenueHeight(X,Z))
 for(const y of levels){n++;const l=cells.get(Math.round(x)*1e5+Math.round(z)),d=l?Math.min(...l.map(h=>Math.abs(h-y))):9,k=Math.round(X/8)*8+','+Math.round(Z/8)*8;if(d>.5)miss.set(k,(miss.get(k)??0)+1);else if(d>.04){off++;worst=Math.max(worst,d);bad.set(k,(bad.get(k)??0)+1)}}}
const top=q=>[...q].sort((a,b)=>b[1]-a[1]).slice(0,14).map(e=>e.join(' ×')).join(' | ')
console.log(`${n} points, ${[...miss.values()].reduce((a,b)=>a+b,0)} without ground: ${top(miss)}\n${off} off by more than 4 cm, worst ${worst.toFixed(3)}: ${top(bad)}`);process.exit()
