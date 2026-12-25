// Runs in the page before the game. Counts work per animation frame, graphics memory, passes of the graphics chip and workers.
(()=>{
  const now=()=>performance.now(),P=window.__probe={frames:[],marks:{},long:[],workers:[],bytes:{texture:0,buffer:0,smoothed:0},peak:0,passes:[],gpu:[],uploads:0}
  // Frames: time stamp, work in all callbacks of that frame, and the parts named by wrap().
  const raf=window.requestAnimationFrame.bind(window);let cur
  window.requestAnimationFrame=f=>raf(t=>{const a=now();if(cur?.t!==t){cur={t,at:a,work:0,parts:{}};P.frames.push(cur)}try{f(t)}finally{cur.work+=now()-a}})
  P.wrap=()=>{const g=window.__game;for(const [name,o,f] of [['player','walk','advance'],['people','residents','update'],['visitors','visitor','update'],['pigeons','flocks','update'],['traffic','traffic','update'],['street memory','streaming','update'],['drawing calls','lighting','render'],['sound','audio','update']]){
    const it=g[o];if(!it?.[f]||it[f].__timed)continue
    const was=it[f],timed=function(...a){const s=now();try{return was.apply(this,a)}finally{if(cur)cur.parts[name]=(cur.parts[name]??0)+now()-s}};timed.__timed=true
    try{it[f]=timed}catch{}}}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())P.long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask',buffered:true})}catch{}
  // First time each state of the canvas is seen.
  const see=()=>{const c=document.querySelector('canvas');for(const [k,v] of Object.entries(c?.dataset??{})){const n=k+'='+String(v).slice(0,20);if(['backend','residents','paving'].includes(k))P.marks[n]??=now()}}
  new MutationObserver(see).observe(document,{subtree:true,attributes:true,childList:true,attributeFilter:['data-backend','data-residents','data-paving']})
  // Workers: how long each lived, and the time between a request and its answer.
  const W=window.Worker;if(W)window.Worker=class extends W{
    constructor(...a){super(...a);this.log={at:Math.round(now()),asked:0,answered:0,spans:[],sent:0,got:0};P.workers.push(this.log);const open=[]
      this.addEventListener('message',e=>{const s=open.shift();this.log.answered++;if(s!==undefined)this.log.spans.push([s,now()]);const faces=e.data?.faces;for(const f of faces??[])for(const m of f.mipmaps??[])this.log.got+=m.data?.byteLength??0})
      this.ask=open}
    postMessage(m,...r){this.log.asked++;this.log.sent+=m?.buffer?.byteLength??0;if(m?.type!=='init')this.ask.push(now());return super.postMessage(m,...r)}
    terminate(){this.log.end=Math.round(now());return super.terminate()}
  }
  const count=(kind,n)=>{P.bytes[kind]+=n;if(kind!=='smoothed')P.peak=Math.max(P.peak,P.bytes.texture+P.bytes.buffer)}
  const size={r8unorm:1,rg8unorm:2,rgba16float:8,rg16float:4,r16float:2,rg32float:8,rgba32float:16,r32float:4,rg11b10ufloat:4,depth24plus:4,depth32float:4,'depth24plus-stencil8':4,depth16unorm:2}
  const texel=f=>/^(bc7|bc3|bc5|bc6|astc-4x4|etc2-rgba8|eac-rg11)/.test(f)?1:/^(bc1|bc4|etc2|eac-r11)/.test(f)?.5:size[f]??4
  // Pictures handed to the graphics chip that took more than 5 ms: [when, ms, size and format].
  P.pictures=[];const timed=(o,f,name)=>{const was=o?.[f];if(was)o[f]=function(...a){const s=now(),r=was.apply(this,a),ms=now()-s;if(ms>5)P.pictures.push([Math.round(s),Math.round(ms),name(a)]);return r}}
  timed(self.GPUQueue?.prototype,'copyExternalImageToTexture',a=>`${a[1].texture.width}×${a[1].texture.height} ${a[1].texture.format} ${a[0].source?.constructor.name}`)
  for(const f of ['texSubImage2D','texSubImage3D','texImage2D'])timed(self.WebGL2RenderingContext?.prototype,f,a=>{const o=a.at(-1);return `${f} ${o?.width??a[4]}×${o?.height??a[5]} ${o?.constructor?.name}`})
  if(self.GPUDevice){
    const track=(o,kind,n,smooth)=>{count(kind,n);if(smooth)count('smoothed',n);const d=o.destroy.bind(o);let live=true;o.destroy=()=>{if(live){count(kind,-n);if(smooth)count('smoothed',-n);live=false}d()};return o}
    const make=GPUDevice.prototype.createTexture;GPUDevice.prototype.createTexture=function(d){const s=d.size,[w,h=1,l=1]=Array.isArray(s)?s:[s.width,s.height??1,s.depthOrArrayLayers??1],n=d.sampleCount??1;const t=track(make.call(this,d),'texture',w*h*l*texel(d.format)*n*((d.mipLevelCount??1)>1?4/3:1),n>1),v=t.createView.bind(t);t.createView=(...a)=>{const r=v(...a);r.of=[w,h,d.format,n];return r};return t}
    const buffer=GPUDevice.prototype.createBuffer;GPUDevice.prototype.createBuffer=function(d){return track(buffer.call(this,d),'buffer',d.size)}
    // ?measure asks Three for time stamps. Name each pass by what it writes and keep the raw times.
    const begin=GPUCommandEncoder.prototype.beginRenderPass;let open=[]
    GPUCommandEncoder.prototype.beginRenderPass=function(d){if(d.timestampWrites){const v=[...d.colorAttachments].filter(Boolean),c=v[0]?.view?.of,z=d.depthStencilAttachment?.view?.of
      open.push([d.timestampWrites.beginningOfPassWriteIndex,v.length===0||(!c&&z)?'shadow '+(z??[]).slice(0,2).join('×'):c?[c[0]+'×'+c[1],c[2],c[3]>1?c[3]+' samples':''].join(' ').trim():'canvas'])}return begin.call(this,d)}
    const mapped=GPUBuffer.prototype.getMappedRange;GPUBuffer.prototype.getMappedRange=function(...a){const r=mapped.apply(this,a);if(P.reading&&this===P.reading){const t=new BigUint64Array(r),list=P.asked.filter(([i])=>i+1<t.length&&t[i+1]>=t[i]),zero=list.length?t[list[0][0]]:0n;if(list.length===P.asked.length)P.gpu.push({at:P.askedAt,passes:list.map(([i,name])=>[name,Number(t[i]-zero)/1e6,Number(t[i+1]-zero)/1e6])})}return r}
    /** Call after each drawn frame. Reads the times of the frame, one reading at a time. */
    P.read=()=>{const list=open,r=window.__game.renderer,pool=r.backend.timestampQueryPool?.render;open=[]
      // While an answer is awaited frames are left out, so that a reading never spans two frames.
      if(!pool||pool.pendingResolve||!list.length)return;P.asked=list;P.askedAt=now();P.reading=pool.resultBuffer;r.resolveTimestampsAsync('render')}
  }
  const G=self.WebGL2RenderingContext?.prototype;if(G){
    const bpp={0x8058:4,0x881A:8,0x8229:1,0x822B:2,0x822D:2,0x822F:4,0x8C3A:4,0x81A6:4,0x81A5:2,0x8CAC:4,0x88F0:4,0x8C43:4,0x8814:16,0x822E:4,0x8230:8}
    const known=new WeakMap(),bound={},set=(o,kind,n,smooth)=>{const old=known.get(o);if(old)count(kind,-old[0]);if(old?.[1])count('smoothed',-old[0]);known.set(o,[n,smooth]);count(kind,n);if(smooth)count('smoothed',n)}
    const after=(f,run)=>{const was=G[f];if(was)G[f]=function(...a){const r=was.apply(this,a);try{run.call(this,a)}catch{}return r}}
    // When each program was handed to the driver, and when it was first drawn with.
    P.links=[];const fresh=new WeakMap();let using
    after('linkProgram',function([o]){fresh.set(o,P.links.push([now(),null])-1)});after('useProgram',function([o]){using=o})
    for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])after(f,()=>{const i=fresh.get(using);if(i!==undefined){P.links[i][1]=now();fresh.delete(using)}})
    after('bindTexture',function([t,o]){bound[t]=o});after('bindBuffer',function([t,o]){bound[t]=o});after('bindRenderbuffer',function([,o]){bound.rb=o})
    after('texStorage2D',function([t,m,f,w,h]){set(bound[t],'texture',w*h*(bpp[f]??1)*(t===0x8513?6:1)*(m>1?4/3:1))})
    after('texStorage3D',function([t,m,f,w,h,d]){set(bound[t],'texture',w*h*d*(bpp[f]??1)*(m>1?4/3:1))})
    after('texImage2D',function([t,l,f,w,h]){if(l===0&&typeof h==='number'&&bound[t])set(bound[t],'texture',w*h*(bpp[f]??4))})
    after('bufferData',function([t,d]){P.uploads+=d?.byteLength??0;set(bound[t],'buffer',d?.byteLength??d??0)})
    after('renderbufferStorageMultisample',function([,n,f,w,h]){set(bound.rb,'texture',w*h*n*(bpp[f]??4),n>1)})
    after('renderbufferStorage',function([,f,w,h]){set(bound.rb,'texture',w*h*(bpp[f]??4))})
    for(const [f,kind] of [['deleteTexture','texture'],['deleteBuffer','buffer'],['deleteRenderbuffer','texture']])after(f,function([o]){const old=known.get(o);if(old){count(kind,-old[0]);if(old[1])count('smoothed',-old[0]);known.delete(o)}})
  }
})()
