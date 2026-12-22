// Finds frames without shadows in the first seconds and lists what they did. Prints nothing when there are none.   node blink.mjs DIST
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const s=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',process.argv[2],'qa-output/CORE_29/x','9191']);await new Promise(r=>s.stdout.once('data',r))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),c=await b.newContext({...devices['iPhone 14 landscape']}),p=await c.newPage()
try{await p.goto('http://127.0.0.1:9191/?play&quality=low&t=play');await p.waitForFunction(()=>window.__game,null,{timeout:60000})
console.log(await p.evaluate(async()=>{const g=window.__game,r=g.renderer,out=[];let log=[],prevLog=[],depth=0
 const B=r.backend,D=B.device,q=D.queue,names=new Map(),last=new Map()
 const inView=[];let view=0
 const bR=B.beginRender,fR=B.finishRender;B.beginRender=function(x){inView.push(x.camera===g.camera);return bR.call(this,x)};B.finishRender=function(x){inView.pop();return fR.call(this,x)}
 const uB=B.updateBinding;B.updateBinding=function(b){const buf=[...b.buffer].map(v=>+v.toFixed(4)),was=last.get(b),V=inView.at(-1)
   if(V&&b.name!=='object'){const u=(b.uniforms||[]).map(x=>[x.name,x.offset,x.itemSize]),diff=[];if(was)for(let i=0;i<buf.length;i++)if(Math.abs(buf[i]-was[i])>.02*Math.max(1,Math.abs(was[i]))){const n=u.filter(x=>x[1]<=i).at(-1);diff.push((n?n[0]:'?')+'['+i+'] '+was[i]+'->'+buf[i])}
   log.push('write '+b.name+'#'+(b.id??'')+' '+(was?diff.length?diff.slice(0,14).join('; '):'same':'FIRST '+u.map(x=>x[0]+'='+buf.slice(x[1],x[1]+Math.min(4,x[2])).join('/')).join(' ').slice(0,900)))}
   last.set(b,buf);return uB.call(this,b)}
 const pr=r._pipelines.getForRender;r._pipelines.getForRender=function(o,q){const n=this.programs.fragment.size,x=pr.call(this,o,q);if(this.programs.fragment.size>n&&inView.at(-1))log.push('NEW '+(o.object.name||o.object.parent?.name||o.object.type));return x}
 const k=document.createElement('canvas');k.width=64;k.height=30;const x=k.getContext('2d',{willReadFrequently:true}),s=performance.now()
 const hold=c=>{const t=(performance.now()-s)/1000;c.position.set(2+Math.sin(t)*.05,2,31);c.lookAt(9,.6,13);c.updateMatrixWorld();return true};Object.defineProperty(window,'__frame',{get:()=>hold,set(){}})
 let prev=97;window.__after=()=>{x.drawImage(r.domElement,0,0,64,30);const d=x.getImageData(0,0,64,30).data;let sum=0;for(let i=64*18*4;i<d.length;i+=4)sum+=d[i];const v=sum/768;if(v>112&&out.length<2)out.push('FLASH '+v.toFixed(0)+'\n  before: '+prevLog.join('\n     ')+'\n  flash:  '+log.join('\n     '));prevLog=log;log=[];prev=v}
 await new Promise(q=>setTimeout(q,6000));return out.join('\n')}))
}finally{await b.close();s.kill()}
