// How much a window grille changes where its far shape begins: the shape made by hand against the one from meshoptimizer.
//   node tasks/evidence/ENG_07/grille.mjs OLD NEW OUT [webgl]
// Only the points around the grilles of one house are counted, seen along its wall from 30 m (the border on phones) and 50 m (medium quality).
import {mkdirSync,writeFileSync} from 'node:fs';import {serve,launch,machine} from '../../../tools/engine/profile/open.mjs'
const [old,now,out,gl]=process.argv.slice(2),W=1280,H=720,name=gl?'webgl':'webgpu',sites=[await serve(old),await serve(now)];mkdirSync(out,{recursive:true})
// Walls of generated houses with two grilles: middle, the way they face, width.
const houses={agustin:[-93.92,-59.53,.03,-1,10.02],bolognesi:[-98.69,50.25,.01,1,10.83],ugarte:[113.56,-313.49,-.04,1,9.66],bolivar:[-181.95,-394.49,1,-.01,11.29]}
const views={};for(const [n,[x,z,nx,nz,w]] of Object.entries(houses))for(const far of [30,50])for(const s of [-1,1]){const tx=-nz*s,tz=nx*s,d=far+w/2;views[`${n}-${far}${s<0?'a':'b'}`]={eye:[x+nx*4+tx*d,z+nz*4+tz*d],to:[x,z],wall:[x,z,nx,nz,w]}}
const b=await launch();console.log(name,JSON.stringify(machine()))
async function shoot(site,detail){
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('PAGE',e.message));if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.goto(site.url+'?play&sectors=off&quality=high&detail='+detail);await p.waitForFunction(()=>window.__game?.data.residents==='ready',null,{timeout:120000});await p.waitForTimeout(3000)
  const r=await p.evaluate(async([views,W,H])=>{
    const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),shots={},boxes={}
    for(const o of g.scene.children)if(/Residentes|pigeons|Resident|Caminante/.test(o.name)||o===g.traffic?.root)o.traverse(m=>{m.layers.mask=0})
    const real=g.lighting.render;g.lighting.render=()=>{}
    for(const [n,v] of Object.entries(views)){
      for(const d of [.03,.015,0,0]){window.__frame=q=>{Object.assign(g.walk.feet,{x:v.eye[0],z:v.eye[1]});q.position.set(v.eye[0]+d,2.2,v.eye[1]);q.lookAt(v.to[0],2.4,v.to[1]);q.updateMatrixWorld();
        // The wall of the house on the picture, up to 4.5 m.
        const [wx,wz,nx,nz,w]=v.wall,P=[-1,1].flatMap(s=>[0,4.5].map(y=>q.position.clone().set(wx-nz*s*w/2,y,wz+nx*s*w/2).project(q)));const X=P.map(p=>(p.x+1)*W/2),Y=P.map(p=>(1-p.y)*H/2)
        boxes[n]=[Math.max(0,Math.floor(Math.min(...X))-4),Math.max(0,Math.floor(Math.min(...Y))),Math.min(W,Math.ceil(Math.max(...X))+4),Math.min(H,Math.ceil(Math.max(...Y)))];return true};await new Promise(requestAnimationFrame);real(true)}
      x.drawImage(cv,0,0,W,H);shots[n]=c.toDataURL('image/png')}
    return {shots,boxes}},[views,W,H]);await p.close();return r
}
try{
  const F=await shoot(sites[0],'full'),F2=await shoot(sites[0],'full'),S=await shoot(sites[0],'simple'),N=await shoot(sites[1],'simple'),w=await b.newPage(),rows={}
  for(const n of Object.keys(views)){
    const r=await w.evaluate(async([u,[l,t,r,b]])=>{
      const im=await Promise.all(u.map(async s=>{const i=new Image();i.src=s;await i.decode();return i})),W=r-l,H=b-t,px=im.map(i=>{const c=new OffscreenCanvas(W,H),x=c.getContext('2d');x.drawImage(i,-l,-t);return x.getImageData(0,0,W,H).data})
      const e=(p,q,i)=>Math.max(...[0,1,2].map(k=>Math.abs(p[i+k]-q[i+k]))),[F,F2,S,N]=px,o={points:0,byHand:0,meshoptimizer:0,noise:0};let h=0,m=0
      // The two far builds differ in the grille alone, so points where either far picture leaves the full one and the two far pictures differ belong to a grille.
      for(let i=0;i<F.length;i+=4){if(e(F,F2,i)>16)o.noise++;if(e(S,N,i)<=8)continue;o.points++;if(e(F,S,i)>16)o.byHand++;if(e(F,N,i)>16)o.meshoptimizer++;h+=e(F,S,i);m+=e(F,N,i)}
      o.meanHand=+(h/(o.points||1)).toFixed(1);o.meanMeshopt=+(m/(o.points||1)).toFixed(1);o.box=[W,H]
      const k=Math.max(1,Math.min(6,Math.floor(400/Math.max(W,H*.8)))),c=document.createElement('canvas');c.width=3*(W*k+6)-6;c.height=H*k;const x=c.getContext('2d');x.imageSmoothingEnabled=false;[0,2,3].forEach((j,q)=>x.drawImage(im[j],l,t,W,H,q*(W*k+6),0,W*k,H*k))
      return {o,u:c.toDataURL('image/jpeg',.85)}},[[F,F2,S,N].map(q=>q.shots[n]),F.boxes[n]])
    rows[n]=r.o;writeFileSync(`${out}/${name}-${n}.jpg`,Buffer.from(r.u.split(',')[1],'base64'));if(n.endsWith('30a'))writeFileSync(`${out}/${name}-${n}-whole.png`,Buffer.from(F.shots[n].split(',')[1],'base64'))
  }
  writeFileSync(`${out}/${name}.json`,JSON.stringify(rows,null,1));console.table(rows)
}finally{await b.close();for(const s of sites)await s.close()}
