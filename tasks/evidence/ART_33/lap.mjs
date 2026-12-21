// Gap between each seated hand and the clothed lap, for the residents the game ships.
//   node tasks/evidence/ART_33/lap.mjs
import {readFileSync} from 'node:fs'
import {Matrix4,Ray,Vector3} from 'three/webgpu'
import {runtime,crowdPoser} from '../../../tools/generative/bodies/control.mjs'

/** Signed clearance in millimetres: each hand vertex against the surface under it. */
export function clearances(rt,poser,look){
  const {M,P,data}=rt,{rig,geometry}=P.residentMesh(data,look),rest=rig.bones.map(b=>b.matrixWorld.clone().invert())
  const [bones]=poser.put(poser.sitter,[{rig,stature:look.height,weight:look.shape.weight}])
  const m=bones.map((b,i)=>new Matrix4().fromArray(b).multiply(rest[i])),p=geometry.getAttribute('position'),si=geometry.getAttribute('skinIndex'),sw=geometry.getAttribute('skinWeight')
  const v=[],owner=[],a=new Vector3()
  for(let i=0;i<p.count;i++){const o=new Vector3();let t=0,best=0,w0=0
    for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;t+=w;if(w>w0){w0=w;best=si.getComponent(i,k)}o.addScaledVector(a.fromBufferAttribute(p,i).applyMatrix4(m[si.getComponent(i,k)]),w)}
    v.push(o.multiplyScalar(1/t));owner.push(M.BONES[best])}
  const index=geometry.getIndex().array,out={}
  for(const s of ['L','R']){
    const tris=[]
    for(let f=0;f<index.length;f+=3){const t=[index[f],index[f+1],index[f+2]];if(t.every(i=>/^thigh/.test(owner[i])))tris.push(t.map(i=>v[i]))}
    // Vertices past the wrist, in the forearm's own space.
    const fore=M.BONES.indexOf('elbow'+s),back=new Matrix4().fromArray(bones[fore]).invert(),wrist=M.BONES.indexOf('elbow'+s)>=0?rig.limbs[s==='L'?0:1].forearm-.064:0
    const hand=new Set(v.flatMap((q,i)=>owner[i]==='elbow'+s&&a.copy(q).applyMatrix4(back).y<-wrist-.03?[i]:[]))
    const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3();let gap=Infinity,under=0
    for(const i of hand){let top=-Infinity
      ray.origin.copy(v[i]).setY(v[i].y+.3)
      for(const t of tris){if(Math.max(t[0].x,t[1].x,t[2].x)<v[i].x||Math.min(t[0].x,t[1].x,t[2].x)>v[i].x||Math.max(t[0].z,t[1].z,t[2].z)<v[i].z||Math.min(t[0].z,t[1].z,t[2].z)>v[i].z)continue
        if(Math.min(t[0].y,t[1].y,t[2].y)>v[i].y+.12)continue
        if(ray.intersectTriangle(...t,false,hit))top=Math.max(top,hit.y)}
      if(top>-Infinity){gap=Math.min(gap,v[i].y-top);under++}}
    out[s]={gap:gap*look.height/1.75*1000,over:under/hand.size}
  }
  geometry.dispose();return out
}
if(process.argv[1]?.endsWith('lap.mjs')){
  const rt=await runtime(),poser=crowdPoser(rt),looks=poser.crowd.people.map(p=>p.look),rows=looks.map(l=>[l,clearances(rt,poser,l)])
  const all=rows.flatMap(([,c])=>[c.L.gap,c.R.gap]).sort((a,b)=>a-b)
  console.log(looks.length,'residents; gap mm min',all[0].toFixed(1),'median',all[all.length>>1].toFixed(1),'max',all.at(-1).toFixed(1))
  for(const [l,c] of rows)console.log(l.age,l.sex,l.height.toFixed(2),l.shape.weight.toFixed(2),l.outfit.padEnd(22),...['L','R'].map(s=>s+' '+c[s].gap.toFixed(1)+' over '+(c[s].over*100).toFixed(0)+'%'))
  poser.crowd.dispose()
}
