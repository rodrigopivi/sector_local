import {chromium} from '../../../tools/chrome.mjs';import {preview} from 'vite'
const serve=async d=>{const s=await preview({logLevel:'error',build:{outDir:d},preview:{host:'127.0.0.1',port:0}});return {port:s.httpServer.address().port,s}}
const sides={old:await serve('qa-output/dist-old'),new:await serve('qa-output/dist-new')}
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']}),res={old:[],new:[]}
const start=async k=>{const p=await b.newPage({viewport:{width:640,height:360},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message));const t=performance.now();await p.goto(`http://127.0.0.1:${sides[k].port}/?play&quality=high`);await p.waitForFunction(()=>window.__game&&document.querySelector('canvas').dataset.residents==='ready',null,{timeout:25000});return {p,ms:performance.now()-t}}
try{
  for(const k of ['old','new','new','old','old','new']){const {p,ms}=await start(k)
    const mb=await p.evaluate(()=>{let n=0;const seen=new Set();window.__game.scene.traverse(o=>{if(o.geometry)for(let a of [o.geometry.index,...Object.values(o.geometry.attributes)]){a=a?.data??a;if(a?.array&&!seen.has(a)){seen.add(a);n+=a.array.byteLength}}});return n/1e6});res[k].push([+(ms/1000).toFixed(2),+mb.toFixed(1)]);await p.close()}
  console.log(JSON.stringify(res))
  const {p}=await start('new');await p.waitForTimeout(5000)
  console.log(JSON.stringify(await p.evaluate(async P=>{
    const g=window.__game,s=g.scene,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d',{willReadFrequently:true}),real=g.lighting.render,rule=s.onBeforeRender,own=[]
    for(const o of s.children)if(/Residentes|pigeons|Resident|Caminante|Palomas/.test(o.name))o.traverse(m=>m.layers.mask=0)
    s.traverse(o=>{if(/^Datos .* (stone|glass|signs)$/.test(o.name))own.push(o)});let every=false,hidden=0
    s.onBeforeRender=(...a)=>{rule.apply(s,a);if(every)for(const o of own){o.visible=true;o.parent.visible=true}};g.lighting.render=()=>{};const tick=()=>new Promise(requestAnimationFrame)
    const shot=async(v,e)=>{every=e;for(const d of [.03,.015,0,0]){window.__frame=k=>{k.position.set(v[0]+d,v[1],v[2]);k.lookAt(v[3],v[4],v[5]);k.updateMatrixWorld();return true};await tick();real(true)}if(!e&&own.every(o=>!o.visible))hidden++;x.drawImage(cv,0,0,320,180);return x.getImageData(0,0,320,180).data}
    const cmp=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>36)n++;return n},bad=[];let n=0
    for(const [px,pz,py] of P)for(const e of [1.7,7])for(const [tx,tz] of [[215,-307],[290,-307]]){n++;const v=[px,py+e,pz,tx,py+e,tz],A=await shot(v,true),B=await shot(v,false),q=cmp(A,B);if(q>25){const z=cmp(A,await shot(v,true));if(q>2*z+25)bad.push([px,pz,e,tx,q,z])}}
    return {pieces:own.length,views:n,hidden,bad}
  },[[67.7,-308,.5],[0,-308,.4],[-54,-300,.2],[-120,-289,0],[-240,-305,0],[-300,-307,-8],[67,-330,.6],[44,-440,.9],[187,-184,.1],[187,-120,0],[187,-432,1],[198,-540,1],[100,-431,1],[150,-185,.1],[308,-75,0],[62,-70,0]])))
}finally{await b.close();await sides.old.s.close();await sides.new.s.close();process.exit()}
