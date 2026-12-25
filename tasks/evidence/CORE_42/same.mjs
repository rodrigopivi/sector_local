// Residents near and far in two builds, pixel by pixel. The first build twice shows the noise.
//   node tasks/evidence/CORE_42/same.mjs OLD NEW OUT [webgl] [night]
import {mkdirSync,writeFileSync} from 'node:fs';import {serve,launch} from '../../../tools/engine/profile/open.mjs'
const [old,now,out,...flags]=process.argv.slice(2),sites=[await serve(old),await serve(now)],name=[flags.includes('webgl')?'webgl':'webgpu',flags.includes('night')?'night':'day'].join('-')
mkdirSync(out,{recursive:true})
const b=await launch(),W=960,H=540
async function shoot(site){
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log('LOG',m.text().slice(0,200)))
  if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  // The tour: residents settle and hold their pose, so that pictures repeat.
  await p.goto(site.url+'?quality=high');await p.waitForFunction(()=>window.__game?.data.residents==='ready',null,{timeout:120000})
  if(flags.includes('night'))await p.getByText('Noche',{exact:true}).first().click()
  await p.waitForTimeout(5000)
  const r=await p.evaluate(async([W,H])=>{
    const g=window.__game,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),shots={}
    const people=g.residents.people.map((q,i)=>({q,i})).filter(({q,i})=>q.role==='sit'&&Math.hypot(q.x,q.z)<45&&g.residents.meshes[i]).slice(0,40)
    const views=[];for(const k of [0,7,14,21])if(people[k]){const {q}=people[k],s=Math.sin(q.yaw),t=Math.cos(q.yaw);for(const [n,d] of [['near',.9],['far',7]])views.push([n+k,q.x+s*d,q.y+1.35,q.z+t*d,q.x,q.y+(d<2?1.2:.9),q.z])}
    for(const [n,ex,ey,ez,lx,ly,lz] of views){
      let i=0;window.__frame=q=>{q.position.set(ex+(i++%2?.004:0)*(i<150?1:0),ey,ez);q.lookAt(lx,ly,lz);q.updateMatrixWorld();return i<152}
      let shot=false;await new Promise(done=>{window.__after=()=>{if(i>160&&!shot){shot=true;x.drawImage(cv,0,0,W,H);done()}}})
      shots[n]=c.toDataURL('image/png')
    }
    return shots},[W,H])
  await p.close();return r
}
try{
  const a=await shoot(sites[0]),c=await shoot(sites[1]),a2=await shoot(sites[0]),w=await b.newPage()
  const d=(p,q)=>w.evaluate(async([p,q])=>{const px=async u=>{const i=new Image();i.src=u;await i.decode();const c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height).data};[p,q]=[await px(p),await px(q)];let n=0,most=0;for(let i=0;i<p.length;i+=4){const e=Math.max(...[0,1,2].map(k=>Math.abs(p[i+k]-q[i+k])));if(e>2)n++;if(e>most)most=e}return (400*n/p.length).toFixed(3)+'% / '+most},[p,q])
  for(const n of Object.keys(a)){console.log(name,n.padEnd(7),'old-new',await d(a[n],c[n]),'  old-old',await d(a[n],a2[n]));for(const [k,s] of [['old',a],['new',c]])writeFileSync(`${out}/${name}-${n}-${k}.png`,Buffer.from(s[n].split(',')[1],'base64'))}
}finally{await b.close();for(const s of sites)await s.close()}
