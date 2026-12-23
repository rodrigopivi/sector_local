// One lap of the whole city at 22 m/s with phone settings. Triangles, draws and graphics memory, not time.
//   node tasks/evidence/ENV_86/loop.mjs DIST [bolivar [moral [agustin [cruz [bolognesi]]]]] [sectors] [webgl]
import {chromium,devices} from 'playwright-core';import {spawn} from 'node:child_process'
const [dist,...flags]=process.argv.slice(2),port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ENV_86/r',String(port)]);await new Promise(r=>server.stdout.once('data',r))
const B=.5,park=[[-58,-555,B],[-245,-555,B],[-245,-440,B],[-245,-540,B],[-259.5,-540,B],[-258.6,-515,0],[-263,-496,-1.7],[-272,-486,-3],[-290,-481.5,-4.6],[-332,-486,-8.3],[-356,-499,-11],[-378,-503,-12.4],[-388,-490,-12.5],[-396,-556,-12],[-345,-635,-8],[-248,-600,-1],[-248,-555.5,B],[-58,-555,B]],river=[[-58,-555,B],[-446,-556,B],[-248,-555.5,B],[-248,-600,-1],[-262,-636,-3.5],[-300,-628,-6],[-345,-600,-9],[-366,-556,-12],[-381,-515,-12.5],[-388,-490,-12.5],[-396,-556,-12],[-385,-600,-11],[-345,-635,-8],[-262,-640,-3.5],[-248,-600,-1],[-248,-555.5,B],[-58,-555,B]]
const moral=[[-58,-185.2,-.45],[-176.5,-187.5,-.45],[-243,-190.4,-.45],[-242.6,-311,0],[-176.2,-310.6,0],[-176.6,-188,-.45],[-58,-185.2,-.45],[-57,-431,B]]
const agustin=[[-58,-185.2,-.45],[-176.5,-187.5,-.45],[-178.2,-70,-.6],[-180,-10,-.6],[-178.2,-70,-.6],[-243,-68.5,-.6],[-243,-190.4,-.45],[-243,-68.5,-.6],...(flags.includes('cruz')?[[-268,1,-.6],[-272,40,-.6],[-268,1,-.6],[-243,-68.5,-.6]]:[]),[-172,-67,-.6],[-58,-66,0],...(flags.includes('bolognesi')?[[-52,50,0],[-180,53.6,-.6],[-280,53.6,-.6],[-180,53.6,-.6],[-52,50,0],[-58,-66,0]]:[]),[-56,-120,-.6],[-58,-185.2,-.45],[-57,-431,B]]
const grid=[[-58,-489.6,B],[-176.6,-487,B],[-176.2,-430.9,B],[-243,-431.6,B],[-242.4,-311,0],[-176.2,-310.6,0],[-176.6,-400,.35],[-176.6,-487,B],[-175,-555,B],[-245,-545,B],[-243,-431,B],[-242.4,-311,0],[-176,-310.6,0],[-176,-289,-.05],[-58,-288.4,-.05],[-57,-431,B]]
const far=flags.includes('river')||flags.includes('bolivar')||flags.includes('villalba'),city=[[20,-20],[56,-48],[72,-65],[186,-66],[187,-184],[67,-185],[66,-431],[-57,-431]],back=[[-64,-431],[-66,-128],[-62,-66],[-20,-30],[20,-20]]
// The same lap as before, or the same with the crossing and La Marina in the middle.
const way=(far?[...city,...(flags.includes('bolivar')?flags.includes('moral')?[...grid,...moral.slice(0,-1),...(flags.includes('agustin')?agustin:[moral.at(-1)])]:grid:flags.includes('villalba')?park:river),...back]:[...city,...back]).map(([x,z,y=0])=>[x,z,y])
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{const p=await (await b.newContext(devices['iPhone 14 landscape'])).newPage();p.on('pageerror',e=>console.log('PAGE',e.message));p.on('console',m=>m.type()==='warning'&&/Memoria|Piezas/.test(m.text())&&console.log(m.text()));if(flags.includes('webgl'))await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
await p.goto(`http://127.0.0.1:${port}/?play&quality=low${flags.includes('sectors')?'&sectors=40':''}`);await p.waitForFunction(()=>window.__game?.walk.feet&&window.__game.residents.ready,null,{timeout:80000});await p.waitForTimeout(3000)
const r=await p.evaluate(async way=>{const g=window.__game,at=g.renderer._attributes,R=g.renderer.info.render,T=[],N=[],M=[];let leg=0,d=0,last=performance.now(),done
 const end=new Promise(q=>done=q)
 const held=()=>{let b=0;const seen=new Set();g.scene.traverse(m=>{if(m.geometry)for(let a of [m.geometry.index,...Object.values(m.geometry.attributes)]){a=a?.data??a;if(a?.array&&!seen.has(a)&&at.has(a)){seen.add(a);b+=a.array.byteLength}}});return b/1e6}
 window.__frame=c=>{const now=performance.now();d+=Math.min(.1,(now-last)/1000)*22;last=now
  let [a,z]=[way[leg],way[leg+1]];while(z&&d>Math.hypot(z[0]-a[0],z[1]-a[1])){d-=Math.hypot(z[0]-a[0],z[1]-a[1]);leg++;[a,z]=[way[leg],way[leg+1]]}
  if(!z){done();z=a=way.at(-1);d=0}
  const l=Math.hypot(z[0]-a[0],z[1]-a[1])||1,x=a[0]+(z[0]-a[0])*d/l,y=a[1]+(z[1]-a[1])*d/l;h=a[2]+(z[2]-a[2])*d/l;Object.assign(g.walk.feet,{x,z:y,y:h});c.position.set(x,h+1.9,y);c.lookAt(x+(z[0]-a[0])/l*10,h+2.4,y+(z[1]-a[1])/l*10+.001);c.updateMatrixWorld();return true}
 window.__after=()=>{T.push(R.triangles);N.push(R.drawCalls)}
 const timer=setInterval(()=>M.push(held()),1000);await end;await new Promise(q=>setTimeout(q,10000));clearInterval(timer);const s=a=>[...a].sort((x,y)=>x-y),q=(a,f)=>s(a)[Math.floor((a.length-1)*f)]
 return {gpu:!!g.renderer.backend.isWebGPUBackend,frames:T.length,t50:q(T,.5)/1e6,t95:q(T,.95)/1e6,n50:q(N,.5),n95:q(N,.95),start:M[0],peak:Math.max(...M),end:M.at(-1),sectors:Object.values(document.querySelectorAll('[data-sectors]')).map(e=>e.dataset.sectors)[0]}},way)
console.log(dist.split('/').at(-1),flags.join(' ')||'-',r.gpu?'WebGPU':'WebGL 2',`frames ${r.frames} | M triangles median ${r.t50.toFixed(2)} p95 ${r.t95.toFixed(2)} | draws ${r.n50} / ${r.n95} | geometry MB start ${r.start.toFixed(0)} peak ${r.peak.toFixed(0)} end ${r.end.toFixed(0)}`,r.sectors??'')
}finally{await b.close();server.kill()}
