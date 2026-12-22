// Measure and draw resident foot contact. Offline, no browser or GPU.
//   node tasks/evidence/GEN_43/study.mjs OUT
// One process per body runs the walks, this one draws and times.
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ROUTES,STATURES,city,createContact,figures,resident,walk} from './walks.mjs'
import {png} from '../../../tools/generative/rigs/study.mjs'
import {apng} from '../../../tools/generative/clips/study.mjs'

const [out,only]=process.argv.slice(2);if(!out)throw Error('usage: study.mjs OUT')
const MODES=['clip','contact','crowd'],round=(_,v)=>typeof v==='number'?+v.toFixed(3):v
if(only){
  const r={};for(const n of Object.keys(ROUTES)){r[n]={};for(const mode of MODES)r[n][mode]=figures(await walk(ROUTES[n],{stature:STATURES[only],mode}))}
  process.stdout.write(JSON.stringify(r,round));process.exit(0)
}
const bodies=Promise.all(Object.keys(STATURES).map(id=>new Promise((done,no)=>{const c=spawn(process.execPath,[fileURLToPath(import.meta.url),out,id],{stdio:['ignore','pipe','inherit']});let t='';c.stdout.on('data',d=>t+=d);c.on('close',code=>code?no(Error(id+' failed')):done([id,JSON.parse(t)]))})))

// ── Views ── seen from the side of travel, which runs to the right, with the ground under it.
const page=(w,h)=>({width:w,height:h,pixels:new Uint8Array(w*h*3).fill(232)})
function draw(p,column,row,w,h,{r,at},route){
  const {mesh}=r.actor,g=mesh.geometry,a=g.attributes,len=Math.hypot(route.to.x-route.from.x,route.to.z-route.from.z),d=[(route.to.x-route.from.x)/len,(route.to.z-route.from.z)/len],scale=h/2.35,base=Math.min(at.y,city(route.to),city(route.from),at.y)
  const floor=at.y-.36,X0=w/2,put=(x,y,c)=>{const o=((row*h+y)*p.width+column*w+x)*3;for(let k=0;k<3;k++)p.pixels[o+k]=c[k]}
  for(let x=0;x<w;x++){const t=(x+.5-X0)/scale,y=city({x:at.x+d[0]*t,z:at.z+d[1]*t});if(y===undefined)continue;for(let Y=Math.max(0,Math.round(h-8-(y-floor)*scale));Y<h;Y++)put(x,Y,[176,168,156])}
  r.actor.root.updateMatrixWorld(true)
  const m=r.list.map((b,i)=>b.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[i]).elements),n=a.position.count,v=new Float32Array(n*3)
  for(let i=0;i<n;i++){const q=[a.position.getX(i),a.position.getY(i),a.position.getZ(i)];let total=0;for(let c=0;c<4;c++){const s=a.skinWeight.getComponent(i,c);if(!s)continue;const e=m[a.skinIndex.getComponent(i,c)];total+=s;for(let k=0;k<3;k++)v[i*3+k]+=s*(e[k]*q[0]+e[4+k]*q[1]+e[8+k]*q[2]+e[12+k])}for(let k=0;k<3;k++)v[i*3+k]/=total}
  const X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n),depth=new Float32Array(w*h).fill(Infinity),face=new Set();for(const s of g.groups)if(s.materialIndex===0)for(let i=s.start;i<s.start+s.count;i++)face.add(i)
  for(let i=0;i<n;i++){const x=v[i*3]-at.x,z=v[i*3+2]-at.z;X[i]=X0+(x*d[0]+z*d[1])*scale;Y[i]=h-8-(v[i*3+1]-floor)*scale;D[i]=-x*d[1]+z*d[0];D[i]=-D[i]}
  const idx=g.index.array
  for(let f=0;f<idx.length;f+=3){const A=idx[f],B=idx[f+1],C=idx[f+2],area=(X[B]-X[A])*(Y[C]-Y[A])-(Y[B]-Y[A])*(X[C]-X[A]);if(Math.abs(area)<1e-9)continue
    const e=[0,1,2].map(k=>v[B*3+k]-v[A*3+k]),q=[0,1,2].map(k=>v[C*3+k]-v[A*3+k]),N=[e[1]*q[2]-e[2]*q[1],e[2]*q[0]-e[0]*q[2],e[0]*q[1]-e[1]*q[0]],light=.4+.6*Math.abs((N[0]*d[1]-N[2]*d[0])*.75+N[1]*.5)/(Math.hypot(...N)||1)/.9
    const right=a.skinIndex.getComponent(A,0)>=9,tint=face.has(f)?[196,148,118]:a.position.getY(A)<.09?(right?[150,60,48]:[60,52,48]):[74,116,160]
    for(let y=Math.max(0,Math.ceil(Math.min(Y[A],Y[B],Y[C])-.5));y<=Math.min(h-1,Math.max(Y[A],Y[B],Y[C])-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(X[A],X[B],X[C])-.5));x<=Math.min(w-1,Math.max(X[A],X[B],X[C])-.5);x++){const px=x+.5,py=y+.5,wb=((px-X[A])*(Y[C]-Y[A])-(py-Y[A])*(X[C]-X[A]))/area,wd=((X[B]-X[A])*(py-Y[A])-(Y[B]-Y[A])*(px-X[A]))/area;if(wb<0||wd<0||wb+wd>1)continue;const z=D[A]*(1-wb-wd)+D[B]*wb+D[C]*wd;if(z<depth[y*w+x]){depth[y*w+x]=z;put(x,y,tint.map(c=>Math.min(255,c*light)))}}
  }
}
const W=230,H=330
{// Rows: raw clip, corrected clip, crowd. Two sheets, matched frames.
  for(const [name,file] of [['side steps up','steps-up.png'],['side steps down','steps-down.png'],['slope down','slope.png']]){
    const at=[96,106,116,126,136,146,156],p=page(W*at.length,H*3)
    for(const [row,mode] of MODES.entries())await walk(ROUTES[name],{mode,measure:false,seconds:2.7,after(h,i){const c=at.indexOf(i);if(c>=0)draw(p,c,row,W,H,h,ROUTES[name])}})
    writeFileSync(join(out,file),png(p))
  }
}
{const pages=[],names=['side steps up','side steps down'],every=5
 for(const [row,name] of names.entries())for(const [c,mode] of MODES.entries())await walk(ROUTES[name],{mode,measure:false,seconds:4.6,after(h,i){if(i%every)return;const f=i/every;pages[f]??=page(W*3,H*2);draw(pages[f],c,row,W,H,h,ROUTES[name])}})
 for(const p of pages)for(let i=0;i<p.pixels.length;i++)p.pixels[i]&=0xf0
 writeFileSync(join(out,'motion.png'),apng(pages,83))}

// ── Cost ── medians in Node, after warming up, with the walks finished.
const measured=Object.fromEntries(await bodies),cost={note:'microseconds of CPU for one frame, median, Node on the author’s Mac'}
{const many=[];for(let i=0;i<31;i++){const r=await resident(1.5+.35*(i%8)/7);r.actor.root.position.set(-6+i*.3,city({x:0,z:38}),38);many.push({r,p:r.performer.play('keeper.walk'),c:createContact(r.actor,{ground:city,enabled:()=>many.on})})}
 const route=ROUTES['side steps up'],frame=(n,on)=>{many.on=on;for(const {r,p,c} of many.slice(0,n)){r.actor.root.position.z-=.02;if(r.actor.root.position.z<34)r.actor.root.position.z=38;r.performer.update(1/60,.02);if(on!==null)c.update(1/60,p.contact)}}
 const median=(n,on)=>{for(let i=0;i<120;i++)frame(n,on);const t=[];for(let i=0;i<(n===1?1500:200);i++){const a=performance.now();frame(n,on);t.push(performance.now()-a)}return t.sort((a,b)=>a-b)[t.length>>1]*1000}
 median(31,true)
 for(const n of [1,31])cost[n+' resident'+(n>1?'s':'')]={without:median(n,null),distant:median(n,false),corrected:median(n,true)}}
writeFileSync(join(out,'results.json'),JSON.stringify({schema:1,bodies:measured,cost},round,1)+'\n')
for(const [id,r] of Object.entries(measured))for(const [n,m] of Object.entries(r))for(const [k,f] of Object.entries(m))console.log(id.padEnd(10),n.padEnd(20),k.padEnd(8),Object.values(f).map(v=>v.toFixed(2).padStart(8)).join(''))
console.log(cost)
