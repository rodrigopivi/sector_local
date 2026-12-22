// Software renderer for matched views. No browser or GPU.
const HAND=(a,i)=>a.position.getY(i)<.86
export const page=(w,h)=>({width:w,height:h,pixels:new Uint8Array(w*h*3).fill(232)})
/** Draw a resident from its side (angle 90°) or front (0°), over a cut through the ground and seat. */
export function draw(p,column,row,w,h,s,{angle=Math.PI/2,seat,centre,high=2.2}={}){
  const at=centre??s.actor.root.position,{mesh}=s.actor,g=mesh.geometry,a=g.attributes,yaw=(seat?.yaw??s.heading)+angle,d=[-Math.sin(yaw),-Math.cos(yaw)],scale=h/high
  const floor=(at.y??s.ground(at))-.16,X0=w/2,put=(x,y,c)=>{const o=((row*h+y)*p.width+column*w+x)*3;for(let k=0;k<3;k++)p.pixels[o+k]=c[k]}
  const row0=y=>Math.max(0,Math.min(h,Math.round(h-8-(y-floor)*scale)))
  for(let x=0;x<w;x++){const t=(x+.5-X0)/scale,q={x:at.x+d[0]*t,z:at.z+d[1]*t},y=s.ground(q);if(y===undefined)continue
    if(seat){const u=(q.x-seat.x)*-Math.sin(seat.yaw)+(q.z-seat.z)*-Math.cos(seat.yaw),side=(q.x-seat.x)*Math.cos(seat.yaw)-(q.z-seat.z)*Math.sin(seat.yaw);if(u<seat.front&&u>-.24&&Math.abs(side)<.5)for(let Y=row0(seat.y);Y<row0(seat.y-.06);Y++)put(x,Y,[150,110,80])}
    for(let Y=row0(y);Y<h;Y++)put(x,Y,[176,168,156])}
  s.actor.root.updateMatrixWorld(true)
  const m=s.bones.map((b,i)=>b.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[i]).elements),n=a.position.count,v=new Float32Array(n*3)
  for(let i=0;i<n;i++){const q=[a.position.getX(i),a.position.getY(i),a.position.getZ(i)];let total=0;for(let c=0;c<4;c++){const sw=a.skinWeight.getComponent(i,c);if(!sw)continue;const e=m[a.skinIndex.getComponent(i,c)];total+=sw;for(let k=0;k<3;k++)v[i*3+k]+=sw*(e[k]*q[0]+e[4+k]*q[1]+e[8+k]*q[2]+e[12+k])}for(let k=0;k<3;k++)v[i*3+k]/=total}
  const X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n),depth=new Float32Array(w*h).fill(Infinity),face=new Set();for(const q of g.groups)if(q.materialIndex===0)for(let i=q.start;i<q.start+q.count;i++)face.add(i)
  for(let i=0;i<n;i++){const x=v[i*3]-at.x,z=v[i*3+2]-at.z;X[i]=X0+(x*d[0]+z*d[1])*scale;Y[i]=h-8-(v[i*3+1]-floor)*scale;D[i]=-x*d[1]+z*d[0];D[i]=-D[i]}
  const idx=g.index.array
  for(let f=0;f<idx.length;f+=3){const A=idx[f],B=idx[f+1],C=idx[f+2],area=(X[B]-X[A])*(Y[C]-Y[A])-(Y[B]-Y[A])*(X[C]-X[A]);if(Math.abs(area)<1e-9)continue
    const e=[0,1,2].map(k=>v[B*3+k]-v[A*3+k]),q=[0,1,2].map(k=>v[C*3+k]-v[A*3+k]),N=[e[1]*q[2]-e[2]*q[1],e[2]*q[0]-e[0]*q[2],e[0]*q[1]-e[1]*q[0]],light=.4+.6*Math.abs((N[0]*d[1]-N[2]*d[0])*.75+N[1]*.5)/(Math.hypot(...N)||1)/.9
    const right=a.skinIndex.getComponent(A,0)>=9,skin=face.has(f)||/elbow/.test(s.bones[a.skinIndex.getComponent(A,0)].name)&&HAND(a,A),tint=skin?[196,148,118]:a.position.getY(A)<.09?(right?[150,60,48]:[60,52,48]):[74,116,160]
    for(let y=Math.max(0,Math.ceil(Math.min(Y[A],Y[B],Y[C])-.5));y<=Math.min(h-1,Math.max(Y[A],Y[B],Y[C])-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(X[A],X[B],X[C])-.5));x<=Math.min(w-1,Math.max(X[A],X[B],X[C])-.5);x++){const px=x+.5,py=y+.5,wb=((px-X[A])*(Y[C]-Y[A])-(py-Y[A])*(X[C]-X[A]))/area,wd=((X[B]-X[A])*(py-Y[A])-(Y[B]-Y[A])*(px-X[A]))/area;if(wb<0||wd<0||wb+wd>1)continue;const z=D[A]*(1-wb-wd)+D[B]*wb+D[C]*wd;if(z<depth[y*w+x]){depth[y*w+x]=z;put(x,y,tint.map(c=>Math.min(255,c*light)))}}
  }
}
