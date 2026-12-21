// Matched before/after hands, drawn offline with the shipped body, rig and crowd poses.
//   node tasks/evidence/ART_33/review.mjs BEFORE.bin AFTER.bin OUT_DIR
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {Matrix4,Vector3} from 'three/webgpu'
import {runtime,crowdPoser} from '../../../tools/generative/bodies/control.mjs'
import {png} from '../../../tools/generative/rigs/study.mjs'

const [before,after,out]=process.argv.slice(2),rt=await runtime(),{M,P}=rt
const file=p=>M.parse(new Uint8Array(readFileSync(p)).buffer),data=[file(before),file(after)]
const poser=crowdPoser(rt),looks=poser.crowd.people.map(p=>p.look)
// Three shipped residents: a man, a woman and a child.
const PEOPLE=[l=>l.sex&&l.age>30&&l.age<50&&l.outfit==='male_casualsuit03',l=>!l.sex&&l.age>30&&l.age<60&&l.outfit==='female_casualsuit01',l=>l.age<13&&!l.sex]
  .map(f=>({...looks.find(f),hat:null,style:'plain'}))
function model(d,look){
  const {rig,geometry:g}=P.residentMesh(d,look),inverse=rig.bones.map(b=>b.matrixWorld.clone().invert()),part=[]
  // Before: the old floating pose, which a rig without lap contact still uses.
  if(d===data[0])delete rig.lap
  ;['head','body','eyes',look.outfit,look.shoes,look.hair].forEach((n,i)=>{if(n)for(let k=d.view(n+'.pos').length;k--;)part.push([[196,148,118],[196,148,118],[240,240,240],[74,116,160],[60,52,48],[44,34,28]][i])})
  if(part.length!==g.getAttribute('position').count)throw Error('Unexpected resident geometry order')
  return {rig,inverse,g,part,stature:look.height,weight:look.shape.weight}
}
const models=PEOPLE.map(p=>data.map(d=>model(d,p))),flat=models.flat()
const pose=i=>poser.put(i,flat).map((bones,k)=>{
  const {g,inverse,stature}=flat[k],m=bones.map((b,j)=>new Matrix4().fromArray(b).multiply(inverse[j])),s=stature/1.75
  const p=g.getAttribute('position'),si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight'),v=new Float32Array(p.count*3),a=new Vector3(),b=new Vector3()
  for(let i=0;i<p.count;i++){a.set(0,0,0);let t=0
    for(let j=0;j<4;j++){const w=sw.getComponent(i,j);if(w){t+=w;a.addScaledVector(b.fromBufferAttribute(p,i).applyMatrix4(m[si.getComponent(i,j)]),w)}}
    a.multiplyScalar(s/t).toArray(v,i*3)}
  const hand=side=>new Vector3().setFromMatrixPosition(new Matrix4().fromArray(bones[M.BONES.indexOf('elbow'+side)])).add(new Vector3(0,-.32,0).transformDirection(new Matrix4().fromArray(bones[M.BONES.indexOf('elbow'+side)])).multiplyScalar(.32)).multiplyScalar(s)
  return {v,g,part:flat[k].part,hand}
})
function draw(page,column,row,w,h,{v,g,part},angle,centre,span){
  const index=g.getIndex().array,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t),k=h/span,n=v.length/3,X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n)
  for(let i=0;i<n;i++){const x=v[i*3]-centre.x,z=v[i*3+2]-centre.z;X[i]=w/2+(-x*c-z*s)*k;Y[i]=h/2-(v[i*3+1]-centre.y)*k;D[i]=z*c-x*s}
  const depth=new Float32Array(w*h).fill(Infinity)
  for(let f=0;f<index.length;f+=3){
    const [a,b,d]=[index[f],index[f+1],index[f+2]],area=(X[b]-X[a])*(Y[d]-Y[a])-(Y[b]-Y[a])*(X[d]-X[a]);if(Math.abs(area)<1e-9)continue
    const e=[0,1,2].map(q=>v[b*3+q]-v[a*3+q]),q=[0,1,2].map(r=>v[d*3+r]-v[a*3+r]),N=[e[1]*q[2]-e[2]*q[1],e[2]*q[0]-e[0]*q[2],e[0]*q[1]-e[1]*q[0]],L=Math.hypot(...N)||1
    const l=[-c*.75-s*.45,.5,s*-.45-c*.75],light=.38+.62*Math.abs((N[0]*l[0]+N[1]*l[1]+N[2]*l[2])/L/Math.hypot(...l)),tint=part[a]
    for(let y=Math.max(0,Math.ceil(Math.min(Y[a],Y[b],Y[d])-.5));y<=Math.min(h-1,Math.max(Y[a],Y[b],Y[d])-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(X[a],X[b],X[d])-.5));x<=Math.min(w-1,Math.max(X[a],X[b],X[d])-.5);x++){
      const px=x+.5,py=y+.5,wb=((px-X[a])*(Y[d]-Y[a])-(py-Y[a])*(X[d]-X[a]))/area,wd=((X[b]-X[a])*(py-Y[a])-(Y[b]-Y[a])*(px-X[a]))/area
      if(wb<0||wd<0||wb+wd>1)continue
      const z=D[a]*(1-wb-wd)+D[b]*wb+D[d]*wd;if(z>=depth[y*w+x])continue
      depth[y*w+x]=z;const o=((row*h+y)*page.width+column*w+x)*3;for(let r=0;r<3;r++)page.pixels[o+r]=tint[r]*light
    }
  }
}
function sheet(name,rows,w,h){
  const page={width:w*rows[0].length,height:h*rows.length};page.pixels=new Uint8Array(page.width*page.height*3).fill(232)
  rows.forEach((r,y)=>r.forEach((c,x)=>draw(page,x,y,w,h,...c)));writeFileSync(join(out,name),png(page))
}
const walk=pose(poser.walker),sit=pose(poser.sitter),mid=new Vector3(0,.88,0),pair=(poses,i,...a)=>[0,1].map(k=>[poses[i*2+k],...a])
sheet('walk-seated.png',PEOPLE.map((_,i)=>[...pair(walk,i,65,mid,1.95),...pair(sit,i,65,mid,1.95)]),260,420)
sheet('lap.png',PEOPLE.map((_,i)=>[...pair(sit,i,90,new Vector3(0,.62,-.25),.75),...pair(sit,i,20,new Vector3(0,.62,-.25),.75)]),340,340)
sheet('hands.png',PEOPLE.map((_,i)=>['L','R'].flatMap(s=>[0,1].map(k=>[walk[i*2+k],s==='R'?90:-90,walk[i*2+k].hand(s),.34])).concat([0,1].map(k=>[sit[i*2+k],0,sit[i*2+k].hand('L'),.34]))),260,260)
poser.crowd.dispose()
