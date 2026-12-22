// Runs before the game on the phone. Measures, shows and sends. ?t= names the run.
(()=>{
  const q=new URLSearchParams(location.search),t=q.get('t');if(!t)return
  const runs=[['1','?play&quality=low'],['2','?play&quality=low&cap=60'],['3','?play&quality=low&cap=60&gl'],['4','?play&quality=low&cap=60&small'],['play','?play&quality=low']]
  const index=runs.findIndex(r=>r[0]===t),id=sessionStorage.phoneId??=Math.random().toString(36).slice(2,8)
  const now=()=>performance.now(),errors=[];let sent=0,lost=0,stage='loading',device,bytes=0,made=0
  if(q.has('gl'))Object.defineProperty(navigator,'gpu',{value:undefined})
  // The walking settings hold the resolution. Only this test address is affected.
  try{const k='apu.walk.v1',s=JSON.parse(localStorage.getItem(k)??'{}');s.language='en';s.resolution=q.has('small')?60:100;localStorage.setItem(k,JSON.stringify(s))}catch{}
  const send=(kind,data={})=>fetch('/report',{method:'POST',keepalive:true,body:JSON.stringify({id,t,kind,at:Math.round(now()),...data})}).then(r=>{r.ok?sent++:lost++},()=>{lost++})
  addEventListener('error',e=>{errors.push(e.message);send('error',{message:String(e.message).slice(0,300)})})
  addEventListener('unhandledrejection',e=>send('error',{message:'promise '+String(e.reason?.message??e.reason).slice(0,300)}))
  document.addEventListener('visibilitychange',()=>send('visible',{state:document.visibilityState}))
  addEventListener('webglcontextlost',()=>send('error',{message:'WebGL context lost'}),true)
  if(self.GPUAdapter){
    const ask=GPUAdapter.prototype.requestDevice;GPUAdapter.prototype.requestDevice=async function(...a){device=await ask.apply(this,a);device.lost.then(l=>send('error',{message:'device lost '+l.reason+' '+l.message}));return device}
    const size={r8unorm:1,rg8unorm:2,rgba16float:8,rg16float:4,r16float:2,rg11b10ufloat:4,depth24plus:4,depth32float:4,'depth24plus-stencil8':4,depth16unorm:2},block=f=>/^(bc7|bc3|bc5|bc6|astc-4x4|etc2-rgba8|eac-rg11)/.test(f)?1:/^(bc1|bc4|etc2|eac-r11)/.test(f)?.5:size[f]??4
    const track=(o,n)=>{bytes+=n;made++;const d=o.destroy.bind(o);let live=true;o.destroy=()=>{if(live){bytes-=n;live=false}d()};return o}
    const tex=GPUDevice.prototype.createTexture;GPUDevice.prototype.createTexture=function(d){const s=d.size,[w,h=1,l=1]=Array.isArray(s)?s:[s.width,s.height??1,s.depthOrArrayLayers??1];return track(tex.call(this,d),w*h*l*block(d.format)*(d.sampleCount??1)*((d.mipLevelCount??1)>1?4/3:1))}
    const buf=GPUDevice.prototype.createBuffer;GPUDevice.prototype.createBuffer=function(d){return track(buf.call(this,d),d.size)}
  }
  // Drawn frames: interval, script time of that animation frame, and time until the GPU has finished.
  const raf=requestAnimationFrame.bind(window);let log=[],last=0,busy=0,mark=0
  window.requestAnimationFrame=f=>raf(x=>{const a=now();if(x!==mark){busy=0;mark=x}const before=window.__drew;f(x);busy+=now()-a
    if(window.__drew!==before){const e=[last?x-last:0,busy,-1];last=x;log.push(e);const s=now();device?.queue.onSubmittedWorkDone().then(()=>{e[2]=now()-s},()=>{})}})
  const stats=l=>{const v=l.filter(e=>e[0]>0),pick=(k,p)=>{const s=v.map(e=>e[k]).filter(n=>n>=0).sort((a,b)=>a-b);return s.length?+s[Math.floor((s.length-1)*p)].toFixed(1):null},sum=v.reduce((n,e)=>n+e[0],0)
    const r=window.__game?.renderer,i=r?.info
    return {frames:v.length,fps:sum?+(v.length/sum*1000).toFixed(1):0,p50:pick(0,.5),p95:pick(0,.95),worst:pick(0,1),over50:v.filter(e=>e[0]>50).length,script50:pick(1,.5),script95:pick(1,.95),gpu50:pick(2,.5),gpu95:pick(2,.95),
      draws:i?.render.drawCalls,triangles:i?.render.triangles,textures:i?.memory.textures,geometries:i?.memory.geometries,gpuMB:bytes?Math.round(bytes/1e6):null,size:r?[r.domElement.width,r.domElement.height]:null}}
  const box=document.createElement('div');box.style.cssText='position:fixed;z-index:99999;left:50%;top:6px;transform:translateX(-50%);background:#000c;color:#fff;font:600 13px system-ui;padding:6px 12px;border-radius:10px;pointer-events:none;text-align:center;white-space:pre'
  const say=()=>{if(!box.isConnected)document.body?.append(box);const l=log.slice(-30).filter(e=>e[0]>0),f=l.length?Math.round(l.length/l.reduce((n,e)=>n+e[0],0)*1000):0;box.textContent=`Test ${index+1} of ${runs.length} · ${stage} · ${f} fps · sent ${sent}${lost?' · NOT SENT '+lost:''}`}
  setInterval(say,500);const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const awake=()=>navigator.wakeLock?.request('screen').catch(()=>{});awake();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')awake()})
  addEventListener('pointerdown',awake,{passive:true})
  const crowd=on=>{for(const o of window.__game.scene.children)if(o===window.__game.residents.root||/^Resident /.test(o.name))o.visible=on}
  const paths={
    still:()=>{let set=false;return c=>{if(set)return false;set=true;c.position.set(0,2,39);c.lookAt(0,1.6,0);return true}},
    turning:()=>{const s=now();return c=>{const a=(now()-s)/10000*Math.PI*2;c.position.set(0,2,30);c.lookAt(Math.sin(a)*20,1.6,30-Math.cos(a)*20);return true}},
    moving:()=>{const s=now();return c=>{const a=(now()-s)/16000*Math.PI*2;c.position.set(Math.sin(a)*22,2,Math.cos(a)*24);c.lookAt(Math.sin(a+.9)*18,1.6,Math.cos(a+.9)*18);return true}},
  }
  const part=async(name,path,seconds,label=name)=>{stage=label;const move=paths[path]();window.__frame=c=>{const m=move(c);if(m)c.updateMatrixWorld();return m};await wait(1500);log=[];await wait(seconds*1000);await send('stage',{name,...stats(log)})}
  addEventListener('load',()=>send('begin',{ua:navigator.userAgent,screen:[screen.width,screen.height,devicePixelRatio],cores:navigator.hardwareConcurrency,webgpu:!!navigator.gpu,hdr:matchMedia('(dynamic-range: high)').matches}))
  const beat=setInterval(()=>{if(stage==='loading')send('loading',{gpuMB:Math.round(bytes/1e6),title:document.querySelector('footer')?.textContent?.slice(0,80)})},4000)
  ;(async()=>{
    const start=now();while(!window.__game?.walk.feet){await wait(100);if(now()-start>180000)return void send('gaveUp',{where:'loading'})}
    const playing=Math.round(now());while(!window.__game.residents.ready&&now()-start<180000)await wait(100)
    const files=performance.getEntriesByType('resource');clearInterval(beat)
    await send('ready',{playing,crowd:Math.round(now()),files:files.length,MB:+(files.reduce((n,f)=>n+(f.encodedBodySize||0),0)/1e6).toFixed(1),lastFile:Math.round(Math.max(0,...files.map(f=>f.responseEnd))),backend:window.__game.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',quality:document.querySelector('canvas').dataset.quality,coarse:matchMedia('(pointer: coarse)').matches,...stats(log)})
    if(t!=='play'){
      stage='settling';await wait(4000)
      await part('still','still',8,'looking');await part('turning','turning',10);await part('moving','moving',16)
      if(t==='2'){crowd(false);await part('no people','moving',16);crowd(true)}
      await send('done',{errors});location.href=runs[index+1][1]+'&t='+runs[index+1][0];return
    }
    stage='your turn: play!';window.__frame=null
    const end=document.createElement('button');end.textContent='Finish test';end.style.cssText='position:fixed;z-index:99999;left:50%;bottom:6px;transform:translateX(-50%);font:600 15px system-ui;padding:8px 16px;border-radius:12px;border:0;background:#ffd48a;color:#222';document.body.append(end)
    let over=false;let asked=0;end.onclick=()=>{if(now()-asked<4000)over=true;else{asked=now();end.textContent='Tap again to finish';setTimeout(()=>{end.textContent='Finish test'},4000)}};const from=now();let n=0
    while(!over){log=[];for(let i=0;i<20&&!over;i++)await wait(500);const f=window.__game.walk.feet;await send('play',{minute:+((now()-from)/60000).toFixed(1),n:n++,where:f?[Math.round(f.x),Math.round(f.z)]:null,paused:!!window.__game.walk.paused,...stats(log)})}
    await send('finished',{errors});location.href='/thanks'
  })()
})()
