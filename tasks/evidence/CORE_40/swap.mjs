// Frame time with baked and with shared parts, taking turns every ten frames in one page. After CORE_34/swap.mjs.
// The baked twin is rebuilt in the page from the shared one and welded, so it has the vertices the old build had.
//   node tasks/evidence/CORE_40/swap.mjs DIST phone|desktop [webgl] [west]
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,kind,...flags]=process.argv.slice(2),phone=kind==='phone',port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/CORE_40/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const places={'jerusalen south':[186.2,-92,187.5,-150],'jerusalen back':[187.5,-160,186,-90],'jerusalen norte':[190,-200,191,-280],'moral east':[176,-184.5,120,-186],'ugarte east':[178,-307,120,-309],'zela corner':[193,-400,193,-330],...(flags.includes('west')?{'bolivar':[-176.6,-480,-176.2,-400],'moral west':[-100,-186,-176,-187.5],'ugarte west':[-176,-310.6,-242,-311],'bolognesi':[-90,51,-180,53.6]}:{}),square:[20,-20,0,-60]}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await (await b.newContext(phone?devices['iPhone 14 landscape']:{viewport:{width:1440,height:900}})).newPage();p.on('pageerror',e=>console.log('PAGE',e.message));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=${phone?'low':'high'}`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000});await p.waitForTimeout(3000)
const r=await p.evaluate(async places=>{const g=window.__game,B=g.renderer.backend,px=new Uint8Array(4),real=g.lighting.render,s=g.scene,pairs=[],rows={}
 s.traverse(o=>{if(/ parts$/.test(o.name)&&o.geometry?.attributes.partAt)pairs.push([o.parent,o])})
 let shelf;for(const [,o] of pairs)for(const root of [o.material.normalNode,o.material.colorNode])root.traverse(n=>{const t=n.value;if(t?.isDataTexture&&t.image.width===1024&&t.image.data instanceof Float32Array)shelf=t.image.data})
 if(!shelf)throw Error('no shelf')
 let vertices=0;const twins=pairs.map(([stone,o])=>{const a=o.geometry.attributes,A=a.partAt.array,S=a.partSize.array,T=a.partTurn.array,L=a.partLook.array,order=o.geometry.index.array,P=[],N=[],C=[],U=[],F=[],I=[],base=stone.geometry.attributes.position.count;let seen=new Map(),key=''
  for(let i=0;i<a.partAt.count;i++){const at=A.subarray(4*i,4*i+4),z=S.subarray(3*i,3*i+3),t=T.subarray(4*i,4*i+4),l=L.subarray(4*i,4*i+4),k=[...at,...z,l[0]].join();if(k!==key){key=k;seen=new Map()}
   const nx=t[0]/32767,nz=t[1]/32767,cell=(Math.floor(l[3]/21)*1024+l[3]%21*48)*4,to=[]
   for(let c=0;c<24;c++){const q=cell+8*c,p=[0,1,2].map(j=>shelf[q+j]*z[j]),n=[0,1,2].map(j=>shelf[q+4+j]/z[j]),len=Math.hypot(...n),id=p.join()+'|'+n.join();if(seen.has(id)){to.push(seen.get(id));continue}
    const v=base+P.length/3;seen.set(id,v);to.push(v);for(let j=0;j<3;j++)n[j]/=len;const X=at[0]+p[0]*nz+p[2]*nx,Y=at[1]+p[1],Z=at[2]-p[0]*nx+p[2]*nz,box=t[3]===1,lev=Math.abs(n[1])>.8
    P.push(X,Y+at[3],Z);N.push(...[n[0]*nz+n[2]*nx,n[1],n[2]*nz-n[0]*nx,0].map(v=>Math.round(v*32767)));const sh=t[3]===2?n[2]<.9?.72+.5*n[1]:p[2]<.004?.8:1.1:1;C.push(...[0,1,2].map(j=>Math.min(255,Math.round(l[j]/65535*sh*255))),255);U.push((box&&lev?X:Math.abs(n[0])>Math.abs(n[2])?p[2]:p[0])/3+at[0]*.23,(lev?box?Z:p[2]:Y)/3+at[2]*.13);F.push(255,255,0,t[2])}
   for(let q=0;q<36;q+=3){const f=[to[order[q]],to[order[q+1]],to[order[q+2]]];if(new Set(f).size===3)I.push(...f)}}
  vertices+=P.length/3
  const old=stone.geometry,next=new old.constructor(),Attr=old.attributes.normal.constructor,join=(x,more)=>{const out=new x.array.constructor(x.array.length+more.length);out.set(x.array);out.set(more,x.array.length);return new Attr(out,x.itemSize,x.normalized)}
  for(const [n,more] of [['position',P],['normal',N],['color',C],['uv',U],['stoneFinish',F]])next.setAttribute(n,join(old.attributes[n],more));const ix=new Uint32Array(old.index.count+I.length);ix.set(old.index.array);ix.set(I,old.index.count);next.setIndex(new Attr(ix,1));next.computeBoundingSphere();const twin=new stone.constructor(next,stone.material);twin.castShadow=twin.receiveShadow=true;twin.visible=false;stone.parent.add(twin);return {stone,shared:o,twin}})
 let old=false;const rule=s.onBeforeRender;s.onBeforeRender=(...q)=>{rule.apply(s,q);for(const w of twins){w.stone.layers.mask=w.shared.layers.mask=old?0:1;w.twin.layers.mask=old?1:0;w.twin.visible=w.stone.visible}}
 for(const [name,v] of Object.entries(places)){window.__frame=c=>{c.position.set(v[0],1.95,v[1]);c.lookAt(v[2],3.2,v[3]);c.updateMatrixWorld();return true}
  await new Promise(q=>setTimeout(q,500));g.lighting.render=()=>{};const t=[[],[]],d=[0,0],k=[0,0]
  for(let i=0;i<320;i++){const n=Math.floor(i/10)%2;old=!n;await new Promise(requestAnimationFrame);const a=performance.now();real(true);d[n]=g.renderer.info.render.drawCalls;k[n]=g.renderer.info.render.triangles
   if(B.gl)B.gl.readPixels(0,0,1,1,B.gl.RGBA,B.gl.UNSIGNED_BYTE,px);else await B.device.queue.onSubmittedWorkDone();if(i>19&&i%10>1)t[n].push(performance.now()-a)}
  g.lighting.render=real;const q=(a,f)=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*f)].toFixed(1),half=a=>[a.slice(0,a.length/2),a.slice(a.length/2)].map(h=>q(h,.5)).join(' / ')
  rows[name]={'baked ms':q(t[0],.5),'shared ms':q(t[1],.5),'baked p95':q(t[0],.95),'shared p95':q(t[1],.95),'baked halves':half(t[0]),'shared halves':half(t[1]),draws:d.join(' / '),'M triangles':k.map(x=>(x/1e6).toFixed(2)).join(' / ')}}
 return {rows,gpu:!!B.isWebGPUBackend,vertices,streets:pairs.length}},places)
console.log(kind,r.gpu?'WebGPU':'WebGL 2',r.streets,'streets with shared parts,',r.vertices,'vertices in the baked twins');console.table(r.rows)}finally{await b.close();server.kill()}
