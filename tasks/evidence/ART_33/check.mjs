// Geometry checks on the hands before and after, across body shapes.
//   node tasks/evidence/ART_33/check.mjs BEFORE.bin AFTER.bin
import {readFileSync} from 'node:fs'
import {Ray,Vector3} from 'three/webgpu'
import {runtime} from '../../../tools/generative/bodies/control.mjs'
const {M}=await runtime(),[before,after]=process.argv.slice(2,4).map(p=>M.parse(new Uint8Array(readFileSync(p)).buffer))
const {vertices,segment}=JSON.parse(readFileSync(new URL('hands.json',import.meta.url))),name=new Map(vertices.map((v,i)=>[v,segment[i]]))
const pos=before.view('body.pos'),tri=before.view('body.tri'),faces=[],rest=[]
for(let i=0;i<tri.length;i+=3){const f=[0,1,2].map(k=>pos[tri[i+k]]);if(f.every(v=>name.has(v)))faces.push(f);else if(!f.some(v=>name.has(v)))rest.push(f)}
const at=(b,v)=>new Vector3(b[v*3],b[v*3+1],b[v*3+2]),owner=f=>name.has(f[0])?name.get(f[0]).slice(0,2):'palm',pure=faces.filter(f=>f.every(v=>name.get(v).slice(0,2)===owner(f)&&name.get(v)[2]>'1'))
function crossings(b){
  let n=0;const tips=pure.map(f=>at(b,f[0])),palm=rest.filter(f=>{const p=at(b,f[0]);return tips.some(t=>t.distanceToSquared(p)<.0016)})
  const all=[...pure,...palm],P=all.map(f=>f.map(v=>at(b,v))),ray=new Ray(),hit=new Vector3(),d=new Vector3()
  for(let i=0;i<pure.length;i++)for(let j=0;j<all.length;j++){
    if(owner(pure[i])===owner(all[j])||P[i][0].distanceToSquared(P[j][0])>.0004)continue
    for(let k=0;k<3;k++){const a=P[i][k],c=P[i][(k+1)%3];d.subVectors(c,a);const l=d.length();ray.set(a,d.normalize());if(ray.intersectTriangle(...P[j],false,hit)&&hit.distanceTo(a)<l)n++}
  }
  return n
}
const adult={gender:.98,age:.55,muscle:.5,weight:.5,height:.5,proportions:.5,asian:.6,african:.05}
const shapes={man:adult,woman:{...adult,gender:.02},thin:{...adult,weight:0},heavy:{...adult,weight:1},old:{...adult,gender:.02,age:.95},short:{...adult,height:.3},tall:{...adult,height:.7,proportions:.8},boy:{...adult,gender:1,age:.1875},girl:{...adult,gender:0,age:.1875}}
for(const [n,s] of Object.entries(shapes)){
  const a=M.bodyPositions(before,s),b=M.bodyPositions(after,s),ratio=[]
  for(const f of faces)for(let k=0;k<3;k++){const p=f[k],q=f[(k+1)%3];ratio.push(at(b,p).distanceTo(at(b,q))/at(a,p).distanceTo(at(a,q)))}
  ratio.sort((x,y)=>x-y);const q=t=>ratio[Math.floor(t*(ratio.length-1))].toFixed(3)
  console.log(n.padEnd(6),'edge ratio p1/p50/p99',q(.01),q(.5),q(.99),'| finger crossings before',crossings(a),'after',crossings(b))
}
// Control: push the left index finger into its neighbour; the check must notice.
const b=M.bodyPositions(after,adult),shift=at(b,vertices[segment.indexOf('L32')]).sub(at(b,vertices[segment.indexOf('L22')])).multiplyScalar(.6)
vertices.forEach((v,i)=>{if(segment[i].startsWith('L2'))for(let k=0;k<3;k++)b[v*3+k]+=shift.getComponent(k)})
console.log('control with the index finger displaced:',crossings(b),'crossings')
