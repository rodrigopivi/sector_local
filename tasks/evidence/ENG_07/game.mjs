// The two candidates in the game: memory, draws, triangles, and pictures of the Cathedral. grille.mjs looks at the iron.
//   node tasks/evidence/ENG_07/game.mjs OLD NEW OUT [webgl]
import {mkdirSync,writeFileSync} from 'node:fs';import {serve,launch,machine} from '../../../tools/engine/profile/open.mjs'
const [old,now,out,gl]=process.argv.slice(2),W=1280,H=720,name=gl?'webgl':'webgpu',sites=[await serve(old),await serve(now)];mkdirSync(out,{recursive:true})
// Eye, and where it looks. The Cathedral stands on the north side of the square.
const cathedral={steps:[-12,2.2,-40,-14,9,-62],front:[0,1.7,-20,0,9,-60],side:[-44,1.7,-38,-20,10,-60],square:[10,1.7,34,0,14,-60]}
const b=await launch();console.log(name,JSON.stringify(machine()))
async function shoot(site,detail,views){
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('PAGE',e.message));if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.goto(site.url+'?play&quality=high&detail='+detail);await p.waitForFunction(()=>window.__game?.data.residents==='ready',null,{timeout:120000});await p.waitForTimeout(3000)
  const r=await p.evaluate(async([views,W,H])=>{
    const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),shots={},counts={}
    for(const o of g.scene.children)if(/Residentes|pigeons|Resident|Caminante/.test(o.name)||o===g.traffic?.root)o.traverse(m=>{m.layers.mask=0})
    const real=g.lighting.render;g.lighting.render=()=>{}
    for(const [n,v] of Object.entries(views)){for(const d of [.03,.015,0,0]){window.__frame=q=>{q.position.set(v[0]+d,v[1],v[2]);q.lookAt(v[3],v[4],v[5]);q.updateMatrixWorld();return true};await new Promise(requestAnimationFrame);const i=g.renderer.info.render,t=i.triangles,k=i.drawCalls;real(true);counts[n]={draws:g.renderer.info.render.drawCalls,triangles:g.renderer.info.render.triangles}}x.drawImage(cv,0,0,W,H);shots[n]=c.toDataURL('image/png')}
    const seen=new Set();let bytes=0;g.scene.traverse(m=>{if(m.geometry)for(let a of [m.geometry.index,...Object.values(m.geometry.attributes),m.instanceMatrix]){a=a?.data??a;if(a?.array&&!seen.has(a)){seen.add(a);bytes+=a.array.byteLength}}})
    return {shots,counts,bytes}},[views,W,H]);await p.close();return r
}
try{
  const w=await b.newPage(),d=(p,q)=>w.evaluate(async([p,q])=>{const px=async u=>{const i=new Image();i.src=u;await i.decode();const c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height).data};[p,q]=[await px(p),await px(q)];let n=0,s=0;for(let i=0;i<p.length;i+=4){const e=Math.max(...[0,1,2].map(k=>Math.abs(p[i+k]-q[i+k])));if(e>16)n++;s+=e}return {changed:+(400*n/p.length).toFixed(3),mean:+(4*s/p.length).toFixed(3)}},[p,q])
  const save=(n,u)=>writeFileSync(`${out}/${name}-${n}.png`,Buffer.from(u.split(',')[1],'base64')),result={}
  const all=cathedral,A=await shoot(sites[0],'full',all),B=await shoot(sites[1],'full',all),A2=await shoot(sites[0],'full',all)
  result.bytes=[A.bytes,B.bytes];result.cathedral={}
  for(const n of Object.keys(cathedral)){result.cathedral[n]={old:A.counts[n],new:B.counts[n],change:await d(A.shots[n],B.shots[n]),noise:await d(A.shots[n],A2.shots[n])};save(n+'-old',A.shots[n]);save(n+'-new',B.shots[n])}
  writeFileSync(`${out}/${name}.json`,JSON.stringify(result,null,1));console.log(JSON.stringify(result,null,1))
}finally{await b.close();for(const s of sites)await s.close()}
