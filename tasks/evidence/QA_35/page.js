// Runs in the page before the game, the same for both versions. It sees only what every page shows: keys, frames, the canvas and the calls to the graphics chip.
(()=>{
  const raf=window.requestAnimationFrame.bind(window),now=()=>performance.now(),Q=window.__qa={chip:[],timing:false,chipWay:null}
  // Time of the graphics chip for a whole frame: from the first pass that begins to the last one that ends. One frame at a time is read back.
  let draws=0,corners=0,names=[];let device,set,solved,read,n=0,busy=false,on=false,gl,ext,query,waiting=[]
  if(self.GPUAdapter){
    const ask=GPUAdapter.prototype.requestDevice;GPUAdapter.prototype.requestDevice=async function(d={}){const features=new Set(d.requiredFeatures??[]);if(this.features.has('timestamp-query'))features.add('timestamp-query');const made=await ask.call(this,{...d,requiredFeatures:[...features]})
      if(!device&&made.features.has('timestamp-query')){device=made;set=made.createQuerySet({type:'timestamp',count:512});solved=made.createBuffer({size:4096,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});read=made.createBuffer({size:4096,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});Q.chipWay='WebGPU time stamps'}return made}
    for(const f of ['beginRenderPass','beginComputePass']){const was=GPUCommandEncoder.prototype[f];GPUCommandEncoder.prototype[f]=function(d){if(on&&n<510&&!d?.timestampWrites){const v=[...d?.colorAttachments??[]].find(Boolean)?.view?.of,z=d?.depthStencilAttachment?.view?.of;names.push([v?v.slice(0,3).join(' ')+(v[3]>1?' ×'+v[3]:''):z?'shadow '+z.slice(0,2).join(' '):f==='beginComputePass'?'compute':'canvas',draws]);d={...d,timestampWrites:{querySet:set,beginningOfPassWriteIndex:n,endOfPassWriteIndex:n+1}};n+=2}return was.call(this,d)}}
  }
  const context=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...a){const c=context.call(this,kind,...a);if(kind==='webgl2'&&c&&!gl){gl=c;ext=c.getExtension('EXT_disjoint_timer_query_webgl2');if(ext)Q.chipWay='WebGL timer query'}return c}
  // Draws and triangles of each frame. They do not depend on how fast the chip runs at the moment.
  Q.drawn=[];Q.passes=[]
  const count=(o,f,n)=>{const was=o?.[f];if(was)o[f]=function(...a){draws++;corners+=n(a);return was.apply(this,a)}}
  for(const o of [self.GPURenderPassEncoder?.prototype,self.GPURenderBundleEncoder?.prototype]){count(o,'draw',a=>a[0]*(a[1]??1));count(o,'drawIndexed',a=>a[0]*(a[1]??1))}
  const G=self.WebGL2RenderingContext?.prototype;count(G,'drawElements',a=>a[1]);count(G,'drawArrays',a=>a[2]);count(G,'drawElementsInstanced',a=>a[1]*a[4]);count(G,'drawArraysInstanced',a=>a[2]*a[3])
  // Extra work for the processor in each frame, in ms. Only for the question whether the chip slows its clock when there is little to do.
  Q.burn=0
  const chip=()=>{
    if(Q.burn){const end=now()+Q.burn;while(now()<end);}
    const before=draws;if(Q.timing&&draws)Q.drawn.push([now(),draws,corners/3e6]);draws=corners=0
    if(device){
      if(on&&n){const last=n,at=now(),told=names.map(([w,d],i)=>[w,(names[i+1]?.[1]??before)-d]),e=device.createCommandEncoder();e.resolveQuerySet(set,0,last,solved,0);e.copyBufferToBuffer(solved,0,read,0,last*8);device.queue.submit([e.finish()]);busy=true
        read.mapAsync(GPUMapMode.READ).then(()=>{const t=new BigUint64Array(read.getMappedRange(0,last*8));const list=[];for(let i=0;i<last;i+=2)if(t[i]&&t[i+1]>=t[i]){list.push([t[i],t[i+1]]);told[i/2].push(Number(t[i+1]-t[i])/1e6)}Q.passes.push(told);list.sort((x,y)=>x[0]<y[0]?-1:1);let end=0n,sum=0n;for(const [a,z] of list){if(z>end){sum+=z-(a>end?a:end);end=z}}if(list.length)Q.chip.push([at,Number(end-list[0][0])/1e6,Number(sum)/1e6]);read.unmap();busy=false})}
      n=0;names=[];on=Q.timing&&!busy
    }else if(ext){
      if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);waiting.push([now(),query]);query=undefined}
      while(waiting.length&&gl.getQueryParameter(waiting[0][1],gl.QUERY_RESULT_AVAILABLE)){const [at,q]=waiting.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT))Q.chip.push([at,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6]);gl.deleteQuery(q)}
      if(Q.timing&&waiting.length<8){query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query)}
    }
    raf(chip)
  }
  raf(chip)
  // The player's keys, pressed as a person would. The view keeps its direction (north), so that east is D and south is S.
  const held=new Set(),press=(code,down)=>{if(down===held.has(code))return;down?held.add(code):held.delete(code);window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code.replace('Key','').toLowerCase(),bubbles:true}))}
  Q.keys=codes=>{for(const c of [...held])if(!codes.includes(c))press(c,false);for(const c of codes)press(c,true)}
  Q.feet=()=>JSON.parse(document.querySelector('.walk-toggle').dataset.feet)
  Q.wait=ms=>new Promise(done=>{const end=now()+ms,go=()=>now()<end?raf(go):done();go()})
  /** Goes through points [x, z]. A player who hangs somewhere steps aside. */
  Q.go=async(points,{sprint=true,near=1.2}={})=>{const path=[]
    for(const [x,z] of points){let old=now(),still=now(),seen=[1e9,0,1e9],aside=0;for(;;){const p=Q.feet(),dx=x-p[0],dz=z-p[2],t=now();if(Math.hypot(dx,dz)<near)break
      if(Math.hypot(p[0]-seen[0],p[2]-seen[2])>.5){seen=p;still=t;path.push([Math.round(p[0]),Math.round(p[2])])}else if(t-still>700){aside=t+600;still=t}
      if(t-old>25000){Q.keys([]);throw Error('stuck at '+p.map(v=>v.toFixed(1))+' before '+[x,z])}
      const a=Math.atan2(dz,dx)+(t<aside?Math.PI/3:0),c=Math.cos(a),s=Math.sin(a);Q.keys([...(c>.38?['KeyD']:c<-.38?['KeyA']:[]),...(s>.38?['KeyS']:s<-.38?['KeyW']:[]),...(sprint?['ShiftLeft']:[])]);await new Promise(raf)}}
    Q.keys([]);return path}
  /** Rides through points and steers by the direction in which the bicycle moves. heading: the first direction. */
  Q.ride=async(points,heading)=>{let old=Q.feet();const until=now()+20000
    for(const [x,z] of points)for(;;){const p=Q.feet(),dx=x-p[0],dz=z-p[2],mx=p[0]-old[0],mz=p[2]-old[2];if(Math.hypot(dx,dz)<2)break
      if(now()>until){Q.keys([]);throw Error('ride stuck at '+p.map(v=>v.toFixed(1))+' before '+[x,z])}
      if(Math.hypot(mx,mz)>.12){heading=Math.atan2(mz,mx);old=p}
      const turn=Math.atan2(Math.sin(Math.atan2(dz,dx)-heading),Math.cos(Math.atan2(dz,dx)-heading));Q.keys(['KeyW',...(turn>.08?['KeyD']:turn<-.08?['KeyA']:[])]);await new Promise(raf)}
    Q.keys([])}
})()
