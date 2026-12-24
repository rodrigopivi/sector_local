// At points on the new streets and wherever they can be seen from, in eight directions, by foot and from the raised camera: is the picture the same with the rules as with everything drawn?
//   node tasks/evidence/ENV_88/same.mjs DIST [night|sunset] [webgl] [0|1 for half the points]
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs'
const [dist,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),out='qa-output/ENV_88/diff';mkdirSync(out,{recursive:true})
const server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,out,String(port)]);await new Promise(r=>server.stdout.once('data',r))
// X, Z and the height of the ground.
const all=[[-253,-311.4,0],[-287.9,-309.3,-5.4],[-322.7,-305.4,-11.23],[-253,-190.6,-0.43],[-293,-191.3,-6.64],[-342.5,-197.2,-14.15],[-376.9,-203.7,-16.35],[-258,-68.7,-0.61],[-303,-69.7,-4.78],[-353,-70.8,-11.19],[-402.9,-72.3,-15.84],[-441.8,-81,-18.05],[-416.2,-66.5,-16.44],[-436.4,-49.8,-17.19],[-243,-311.4,0.01],[-284,53.5,-0.61],[-419,53.7,-8.45],[-506.4,52.9,-11.57],[-360.6,-357.9,-14.81],[-489,64.5,-19.83],[-491.7,-27.2,-18.79],[-376,-450,-13.21],[-330,-600,-0.01],[-245,-555,0.49],[-243,-311,0.01],[-243,-130,-0.6],[-268,1,-0.61],[-215,53.6,-0.61],[-55,54,-0.01],[-200,-190,-0.42],[-178,-250,-0.21]]
const P=all.filter((_,i)=>i%2===+(flags.find(f=>/^[01]$/.test(f))??i%2))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await b.newPage({viewport:{width:640,height:360},reducedMotion:'reduce'});p.on('pageerror',e=>console.log('PAGE',e.message));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=high`);await p.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:80000})
const mode=flags.includes('night')?'Noche':flags.includes('sunset')?'Ocaso':'';if(mode)await p.getByText(mode,{exact:true}).first().click();await p.waitForTimeout(9000)
const r=await p.evaluate(async P=>{const g=window.__game,s=g.scene,cv=g.renderer.domElement,c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d',{willReadFrequently:true}),real=g.lighting.render,rule=s.onBeforeRender
 for(const o of s.children)if(/Residentes|pigeons|Resident|Caminante|Palomas/.test(o.name))o.traverse(m=>m.layers.mask=0)
 const names=new Set(['Calle Mercaderes','Calle San Francisco','ugarte-zela','ugarte-zela glass','Plaza San Francisco','Calle Santa Catalina','Moral · Ugarte · Zela','Piloto norte','Calle Jerusalén',...['Jerusalén','Moral','Jerusalén norte','Ugarte este','Jerusalén a Zela','Zela este','General Morán','San Juan de Dios','San Francisco norte','Puente Grau','Santa Catalina norte','Puente Grau este','Jerusalén a Puente Grau','Puente Grau oeste','Bajada a La Marina','Calle Villalba','Zela oeste','Simón Bolívar','Zela a Villalba','Bolívar a Ugarte','Villalba a Ugarte','Ugarte oeste','Bolívar a Moral','Villalba a Moral','Moral oeste','Bolívar a San Agustín','Villalba a San Agustín','Calle San Agustín','San Agustín y Sucre','Cruz Verde','Ugarte a La Marina','Moral a La Marina','San Agustín a La Marina','Bolognesi a su puente','Bolognesi a Sucre','Sucre a Bolognesi','Bolognesi a Cruz Verde'].flatMap(s=>['stone','glass','signs'].map(k=>s+' '+k)),'Puente Grau · arcos','Casa del Moral','Templo de San Agustín','Portal de Villalba','Avenida La Marina','Río Chili','Riberas del Chili','Parque del Puente Grau','Riberas lejanas','La Marina a Bolognesi','Puente Bolognesi','La Compañía','Claustros de La Compañía','Café del pasaje','Comedores del pasaje','Jardines','Flores','Municipal','San Agustín','Pileta del Tuturutu','Bicicletas de la plaza']),all=[];s.traverse(o=>names.has(o.name)&&all.push(o))
 let every=false;s.onBeforeRender=(...a)=>{rule.apply(s,a);if(every)for(const o of all)o.visible=true}
 g.lighting.render=()=>{};const tick=()=>new Promise(requestAnimationFrame)
 // Nudge the eye so that every frame redraws the shadows, then settle on the spot.
 const shot=async(v,e)=>{every=e;for(const d of [.03,.015,0,0]){window.__frame=c=>{c.position.set(v[0]+d,v[4],v[1]);c.lookAt(v[2],v[5],v[3]);c.updateMatrixWorld();return true};await tick();real(true)}x.drawImage(cv,0,0,320,180);return {d:x.getImageData(0,0,320,180).data,t:g.renderer.info.render.triangles,n:g.renderer.info.render.drawCalls}}
 const bad=[],tot={rule:0,all:0,rn:0,an:0,n:0,noise:0};const cmp=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>36)n++;return n}
 for(const [i,[px,pz,py]] of P.entries())for(let k=0;k<8;k+=2){const a=(k+i%2)*Math.PI/4,e=(i+k/2)%2?1.7:4.6,h=py+e,v=[px,pz,px+Math.sin(a)*20,pz+Math.cos(a)*20,h,h+(e<2?2:-.5)]
  const A=await shot(v,true),B=await shot(v,false),n=cmp(A.d,B.d);tot.rule+=B.t;tot.all+=A.t;tot.rn+=B.n;tot.an+=A.n;tot.n++
  if(n>25){const A2=await shot(v,true),z=cmp(A.d,A2.d);if(n>z*2+25){const missing=[];for(const o of all){if(o.visible&&every)continue}
    // Which hidden piece makes the difference?
    await shot(v,false);const hid=all.filter(o=>!o.visible);for(const o of hid){const keep=s.onBeforeRender;s.onBeforeRender=(...q)=>{keep.apply(s,q);o.visible=true;o.traverseAncestors(w=>{if(w!==s)w.visible=true})};const C=await shot(v,false);s.onBeforeRender=keep;if(cmp(B.d,C.d)>25)missing.push(o.name+' '+cmp(B.d,C.d))}
    bad.push({at:v.map(q=>+q.toFixed(1)).join(','),n,z,missing:missing.join(' | ')})}}}
 return {bad,tot}},P)
for(const q of r.bad)console.log(q.at,'differs',q.n,'noise',q.z,q.missing)
const t=r.tot;console.log(`${t.n} views, ${r.bad.length} differ; triangles per view ${(t.all/t.n/1e6).toFixed(2)}M all, ${(t.rule/t.n/1e6).toFixed(2)}M with rules; draws ${(t.an/t.n).toFixed(0)} / ${(t.rn/t.n).toFixed(0)}`)
}finally{await b.close();server.kill()}
