// ENG_07. Meshoptimizer (0.22, already in node_modules through @types/three) on the stored meshes, and what a result is worth.
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';import {gzipSync,brotliCompressSync} from 'node:zlib'
import {MeshoptSimplifier as S} from 'meshoptimizer/meshopt_simplifier.module.js';import {MeshoptEncoder as E} from 'meshoptimizer/meshopt_encoder.module.js';import {MeshoptDecoder as D} from 'meshoptimizer/meshopt_decoder.module.js'
await Promise.all([S.ready,E.ready,D.ready]);S.useExperimentalFeatures=true
export {S,E,D}
export const read=f=>JSON.parse(readFileSync(f,'utf8'))
export const size=b=>({raw:b.length,gzip:gzipSync(b,{level:9}).length,brotli:brotliCompressSync(b).length})
export const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,12)
/** Corners at one place become one, so that only true openings count as borders. Triangles without area go. */
export function weld(position,index){
  const at=new Map(),of=[],p=[],from=[]
  for(let i=0;i<position.length/3;i++){const k=position.slice(3*i,3*i+3).join();let j=at.get(k);if(j===undefined){at.set(k,j=p.length/3);p.push(...position.slice(3*i,3*i+3));from.push(i)}of.push(j)}
  const t=[];for(let i=0;i<index.length;i+=3){const [a,b,c]=[of[index[i]],of[index[i+1]],of[index[i+2]]];if(a!==b&&b!==c&&a!==c)t.push(a,b,c)}
  return {position:p,index:t,from}
}
/** Keep only the corners in use. */
export function tidy(index,...lists){
  const to=new Map(),order=[];const out=Array.from(index,v=>{if(!to.has(v)){to.set(v,order.length);order.push(v)}return to.get(v)})
  return {index:out,order,lists:lists.map(([a,n])=>order.flatMap(v=>Array.from(a.slice(n*v,n*v+n))))}
}
/** Edges with a triangle on one side only. */
export function openEdges(index){const n=new Map();for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){const a=index[i+k],b=index[i+(k+1)%3],e=a<b?a+' '+b:b+' '+a;n.set(e,(n.get(e)??0)+1)}return [...n.values()].filter(v=>v===1).length}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function toTriangle(p,a,b,c){
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap),d=(u,v)=>{const q=[ap[0]-ab[0]*u-ac[0]*v,ap[1]-ab[1]*u-ac[1]*v,ap[2]-ab[2]*u-ac[2]*v];return dot(q,q)}
  if(d1<=0&&d2<=0)return d(0,0)
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return d(1,0)
  const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return d(d1/(d1-d3),0)
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return d(0,1)
  const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return d(0,d2/(d2-d6))
  const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6);return d(1-w,w)}
  const s=1/(va+vb+vc);return d(vb*s,vc*s)
}
/** Points spread evenly over a surface, the same ones each time. */
export function samples({position:p,index:t},count){
  const P=i=>p.slice(3*i,3*i+3),area=[];let sum=0
  for(let i=0;i<t.length;i+=3){const a=P(t[i]),u=sub(P(t[i+1]),a),v=sub(P(t[i+2]),a);sum+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;area.push(sum)}
  const out=[];let k=0;for(let i=0;i<count;i++){const s=(i+.5)*sum/count;while(area[k]<s&&k<area.length-1)k++
    let u=(i*.7548776662)%1,v=(i*.5698402910)%1;if(u+v>1){u=1-u;v=1-v}const a=P(t[3*k]),b=P(t[3*k+1]),c=P(t[3*k+2]);out.push([0,1,2].map(j=>a[j]+(b[j]-a[j])*u+(c[j]-a[j])*v))}
  return out
}
/** How far points of one surface lie from the other: median, 99th of a hundred and the most. */
export function distance(from,to,count=1500){
  const P=i=>to.position.slice(3*i,3*i+3),tri=[];for(let i=0;i<to.index.length;i+=3)tri.push([P(to.index[i]),P(to.index[i+1]),P(to.index[i+2])])
  const box=tri.map(t=>[0,1,2].map(k=>[Math.min(t[0][k],t[1][k],t[2][k]),Math.max(t[0][k],t[1][k],t[2][k])]))
  const d=samples(from,count).map(p=>{let best=Infinity;for(let i=0;i<tri.length;i++){let lo=0;for(let k=0;k<3;k++){const g=Math.max(box[i][k][0]-p[k],0,p[k]-box[i][k][1]);lo+=g*g}if(lo<best)best=Math.min(best,toTriangle(p,...tri[i]))}return Math.sqrt(best)}).sort((a,b)=>a-b)
  return {median:d[count>>1],p99:d[Math.floor(count*.99)],most:d.at(-1)}
}
/** The outline seen from one side: a picture of ones and zeros, `pixel` wide. yaw turns the part, pitch lifts the eye. */
export function outline({position:p,index:t},yaw,pitch,pixel,frame){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),q=[]
  for(let i=0;i<p.length;i+=3){const x=p[i]*cy+p[i+2]*sy,z=-p[i]*sy+p[i+2]*cy,y=p[i+1]*cp-z*sp;q.push([x/pixel,y/pixel])}
  const f=frame??(()=>{const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),x0=Math.floor(Math.min(...xs))-3,y0=Math.floor(Math.min(...ys))-3;return {x0,y0,w:Math.ceil(Math.max(...xs))+4-x0,h:Math.ceil(Math.max(...ys))+4-y0}})()
  const m=new Uint8Array(f.w*f.h)
  for(let i=0;i<t.length;i+=3){const [a,b,c]=[q[t[i]],q[t[i+1]],q[t[i+2]]],A=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(A)<1e-9)continue
    const s=Math.sign(A);for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))-f.y0);y<=Math.min(f.h-1,Math.ceil(Math.max(a[1],b[1],c[1]))-f.y0);y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))-f.x0);x<=Math.min(f.w-1,Math.ceil(Math.max(a[0],b[0],c[0]))-f.x0);x++){
      const X=x+f.x0+.5,Y=y+f.y0+.5,e=(u,v)=>s*((v[0]-u[0])*(Y-u[1])-(v[1]-u[1])*(X-u[0]))
      if(e(a,b)>=0&&e(b,c)>=0&&e(c,a)>=0)m[y*f.w+x]=1}}
  return {mask:m,frame:f}
}
/** Share of the outline that differs, in % of the first one, and how much area the second has against it. */
export function outlineChange(a,b,yaw,pitch,pixel){const A=outline(a,yaw,pitch,pixel),B=outline(b,yaw,pitch,pixel,A.frame);let on=0,off=0,sum=0;A.mask.forEach((v,i)=>{on+=v;off+=v^B.mask[i];sum+=B.mask[i]});return {differs:100*off/on,area:100*sum/on}}
/** What the eye gets from far: the outline averaged over points of `point` metres. Mean change of cover, in % of the mean cover. */
export function cover(a,b,yaw,pitch,point){
  const fine=point/8,A=outline(a,yaw,pitch,fine),B=outline(b,yaw,pitch,fine,A.frame),{w,h}=A.frame;let off=0,on=0
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){let p=0,q=0;for(let j=y;j<Math.min(h,y+8);j++)for(let i=x;i<Math.min(w,x+8);i++){p+=A.mask[j*w+i];q+=B.mask[j*w+i]}off+=Math.abs(p-q);on+=p}
  return 100*off/on
}
export const views=[['front',0,0],['45°',Math.PI/4,0],['along the street, 75°',75*Math.PI/180,0],['45° from below',Math.PI/4,-.5]]
export const seen=(a,b,point)=>views.map(([,y,p])=>cover(a,b,y,p,point))
/** Corners as whole steps, encoded by meshoptimizer: `rows` holds bytes per corner in multiples of 4. */
export function encode(index,rows,stride){
  const count=rows.length/stride,[order,used]=E.reorderMesh(new Uint32Array(index),true,true),out=new Uint8Array(used*stride)
  order.forEach((to,from)=>{if(to<used)out.set(rows.subarray(from*stride,(from+1)*stride),to*stride)})
  const i=new Uint32Array(index.map(v=>order[v]))
  return {vertices:E.encodeVertexBuffer(out,used,stride),index:E.encodeIndexBuffer(new Uint8Array(i.buffer),i.length,4),count:used,corners:i.length,stride,lost:count-used}
}
export function decode(m){const v=new Uint8Array(m.count*m.stride),i=new Uint8Array(m.corners*4);D.decodeVertexBuffer(v,m.count,m.stride,m.vertices);D.decodeIndexBuffer(i,m.corners,4,m.index);return {rows:v,index:new Uint32Array(i.buffer)}}
