// Start the game again and again and watch what WebGL 2 is asked to draw.
// node tasks/evidence/CORE_30/starts.mjs <label> <starts> [slow ms] [phone|desk] [gl|gpu] [dist folder, or dev]
// Slowed preparation: shader programs report "not finished" for that long after linking.
import {createServer,preview} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const [label,count,slow=0,device='phone',backend='gl',from='dev']=process.argv.slice(2)
const root=new URL('../../../',import.meta.url).pathname,out=root+'qa-output/CORE_30/'
mkdirSync(out,{recursive:true})
const server=from==='dev'?await createServer({root,cacheDir:out+'vite',logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}):
  await preview({root,logLevel:'silent',build:{outDir:from},preview:{host:'127.0.0.1',port:0}})
if(from==='dev')await server.listen()
const {port}=server.httpServer.address()
const browser=await chromium.launch({channel:'chrome'})

/** Runs in the page before the game. */
function watch(slow) {
  const log=window.__draws={programs:[],early:[],greeter:null,crowd:null},P=WebGL2RenderingContext.prototype,data=new WeakMap(),sizes=new WeakMap(),base=[]
  let program=null,uniform=null
  const wrap=(name,before)=>{const real=P[name];P[name]=function(...a){before?.call(this,a);return real.apply(this,a)};return real}
  wrap('linkProgram',([p])=>{const r={linked:performance.now(),bound:0,early:0};data.set(p,r);log.programs.push(r)})
  const parameter=P.getProgramParameter
  P.getProgramParameter=function(p,k){
    if(k===0x91B1 && slow && performance.now()-data.get(p).linked<slow)return false
    return parameter.call(this,p,k)
  }
  wrap('uniformBlockBinding',([p])=>{const r=data.get(p);if(!r.bound)r.bound=performance.now()})
  wrap('useProgram',([p])=>{program=p})
  wrap('bindBuffer',([t,b])=>{if(t===0x8A11)uniform=b})
  wrap('bufferData',([t,d])=>{if(t===0x8A11 && uniform)sizes.set(uniform,typeof d==='number'?d:d.byteLength)})
  wrap('bindBufferBase',([t,i,b])=>{if(t===0x8A11){base[i]=b;uniform=b}})
  const greeter=()=>window.__visitor?.actor.root.visible && window.__visitor.actor.mesh.visible
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])wrap(name,function(){
    const r=data.get(program)
    if(!r || r.bound)return
    // A program with blocks whose bindings were never set: every block reads buffer 0.
    const n=parameter.call(this,program,this.ACTIVE_UNIFORM_BLOCKS)
    if(!n)return
    r.early++
    if(r.early>1)return
    const blocks=[]
    for(let i=0;i<n;i++){
      const at=this.getActiveUniformBlockParameter(program,i,this.UNIFORM_BLOCK_BINDING)
      blocks.push({name:this.getActiveUniformBlockName(program,i).replace(/\d+/g,'#'),needs:this.getActiveUniformBlockParameter(program,i,this.UNIFORM_BLOCK_DATA_SIZE),binding:at,bound:sizes.get(base[at])})
    }
    log.early.push({program:log.programs.indexOf(r),ms:Math.round(performance.now()),sinceLink:Math.round(performance.now()-r.linked),greeterShown:!!greeter(),crowdShown:window.__residents?.root.visible,blocks,
      complete:parameter.call(this,program,0x91B1),record:r})
  })
  // When each is first in the picture's scene.
  const frame=()=>{
    if(log.greeter===null && greeter())log.greeter=Math.round(performance.now())
    if(log.crowd===null && window.__residents?.root.visible && window.__residents.meshes[0])log.crowd=Math.round(performance.now())
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
const rows=[]
async function one(i) {
  const context=await browser.newContext(device==='phone'?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:960,height:540}})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().replace(/0x[0-9a-f]+/gi,'0x'))})
  if(backend==='gl')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.addInitScript(watch,+slow)
  try{
    await page.goto(`http://127.0.0.1:${port}/?play`)
    await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:120000})
    if(from==='dev')await page.waitForFunction(()=>window.__visitor?.actor.root.visible,null,{timeout:60000})
    await page.waitForTimeout(1500)
    const seen=await page.evaluate(()=>{
      const l=window.__draws,c=document.querySelector('canvas'),v=window.__visitor
      return {backend:document.body.textContent.match(/(?:Preview|Maqueta) · (Web\w+(?: 2)?)/)?.[1],greeter:l.greeter,crowd:l.crowd,at:v && [v.actor.root.position.x,v.actor.root.position.z].map(n=>+n.toFixed(1)),
        early:l.early.map(({record,...e})=>({...e,draws:record.early})),ready:c.dataset.residents}
    })
    if(i===0 && from==='dev'){
      // The greeter alone, cropped from the picture.
      const at=await page.evaluate(()=>{
        const p=window.__visitor.actor.root.position.clone();p.y+=.85
        const c=window.__camera,d=p.distanceTo(c.position);p.project(c)
        return {x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight,h:1.4*innerHeight/d}
      })
      const h=Math.max(60,at.h*1.5)
      await page.screenshot({path:out+label+'.png',clip:{x:Math.max(0,at.x-h/2),y:Math.max(0,at.y-h/2),width:h,height:h}}).catch(()=>page.screenshot({path:out+label+'.png'}))
    }
    rows.push({i,...seen,small:errors.filter(e=>/too small/.test(e)).length,errors:[...new Set(errors.filter(e=>!/too small/.test(e)))].slice(0,3),message:errors.find(e=>/too small/.test(e))})
  }catch(e){rows.push({i,failed:e.message.slice(0,200),errors:errors.slice(0,3)})}
  await context.close()
}
let next=0
await Promise.all([0,1].map(async()=>{while(next<+count)await one(next++)}))
rows.sort((a,b)=>a.i-b.i)
writeFileSync(out+label+'.json',JSON.stringify(rows,null,1))
const ok=rows.filter(r=>!r.failed)
console.log(label,'starts',ok.length,'failed',rows.length-ok.length,'with error',ok.filter(r=>r.small).length,'messages',ok.reduce((n,r)=>n+r.small,0),'drawn before its bindings',ok.filter(r=>r.early.length).length,'backends',[...new Set(ok.map(r=>r.backend))].join(),'other errors',JSON.stringify([...new Set(rows.flatMap(r=>[...r.errors,...r.failed?[r.failed]:[]]))]))
console.log('greeter ms',ok.map(r=>r.greeter).join(' '),'| crowd ms',ok.map(r=>r.crowd).join(' '))
await browser.close();await server.close?.();server.httpServer.closeAllConnections?.();process.exit(0)
