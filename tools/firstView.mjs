// Production-only probe. One Chrome process at a time. Pass a unique tag.
import {launch,serve,instrument,frameStats} from './cathedralLoop.mjs'
import {existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const [tag,mode='gl',quality='low',tour='tour',directory='dist']=process.argv.slice(2)
const output='qa-output/CORE_10/'
if(!tag || !/^[a-z0-9_-]+$/i.test(tag) || !['gpu','gl'].includes(mode) ||
   !['low','high'].includes(quality) || !['tour','walk'].includes(tour)){
  throw Error('Usage: node tools/firstView.mjs TAG [gl|gpu] [high|low] [tour|walk] [build directory]')
}
if(existsSync(output+tag+'.json'))throw Error('Choose a fresh tag to preserve the previous run')
mkdirSync(output,{recursive:true})
const {server,url}=await serve(resolve(directory))
const browser=await launch()
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
try{
  const touch=tour==='walk'
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.setDefaultTimeout(120000)
  await page.addInitScript(instrument,mode==='gl')
  await page.addInitScript(()=>{
    window.links=0;window.slow=[];window.glCalls=[]
    const proto=WebGL2RenderingContext.prototype
    const sources=new WeakMap(),original=proto.shaderSource
    proto.shaderSource=function(shader,src){
      sources.set(shader,src)
      return original.call(this,shader,src)
    }
    for(const name of ['getShaderInfoLog','getProgramInfoLog','getProgramParameter','compileShader','linkProgram','drawElements','getUniformLocation','drawArrays','useProgram','getActiveUniform','bufferData','texImage2D','getError']){
      const fn=proto[name]
      proto[name]=function(...args){
        if(name==='linkProgram')window.links++
        const start=performance.now(),result=fn.apply(this,args),ms=performance.now()-start
        if(ms>12){
          const sizes=name==='getProgramParameter'?this.getAttachedShaders(args[0]).map(s=>{
            const src=sources.get(s)??''
            return [src.length,...src.match(/mat4 \w+\[\s*\d+\s*\]/g)??[]]
          }):[]
          window.glCalls.push({name,ms:Math.round(ms),time:Math.round(start),sizes})
        }
        return result
      }
    }
    const raf=requestAnimationFrame
    window.requestAnimationFrame=cb=>raf(t=>{
      const start=performance.now()
      cb(t)
      const ms=performance.now()-start
      if(ms>45)window.slow.push({t:Math.round(t),ms:Math.round(ms),feet:window.qaFeet()})
    })
  })
  const start=Date.now()
  await page.goto(url+'?walkAudit&quality='+quality+(touch?'&play':''))
  await page.waitForSelector('canvas[data-backend]')
  const control=Date.now()-start
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.residents==='ready' && document.querySelector('canvas').dataset.paving!=='streaming')
  const ready=Date.now()-start
  await sleep(1300)
  const report={mode,quality,tour,control,ready,errors,phases:[],...await page.evaluate(()=>({
    extraMatrixBytes:Number(document.querySelector('canvas').dataset.instanceBytes??0),
    backend:document.querySelector('canvas').dataset.backend,
    bytes:['navigation','resource'].flatMap(t=>performance.getEntriesByType(t)).reduce((n,r)=>n+r.transferSize,0)
  }))}
  if(report.backend!==(mode==='gl'?'WebGL 2':'WebGPU'))throw Error(report.backend)
  async function sample(label){
    const {frames,slow,glCalls,links}=await page.evaluate(()=>{
      const result={frames:window.qaFrames,slow:window.slow,glCalls:window.glCalls,links:window.links}
      window.qaFrames=[];window.links=0;window.slow=[];window.glCalls=[]
      return result
    })
    const row={label,...frameStats(frames),slow,glCalls,links}
    report.phases.push(row)
    console.log(label,{cpuMaxMs:row.cpuMaxMs,frameMaxMs:row.frameMaxMs,links,slowCalls:glCalls.length})
    writeFileSync(output+tag+'.json',JSON.stringify(report,null,2)+'\n')
  }
  await sample('start')
  if(touch){
    const session=await page.context().newCDPSession(page)
    const box=await page.locator('.pad').boundingBox()
    const x=box.x+box.width/2,y=box.y+box.height/2
    const send=(type,dx=0,dy=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y:y+dy,id:1}]})
    for(const [label,dx,dy,axis,goal] of [['west',-44,0,0,-52],['north',0,-72,2,-120],['passage',72,0,0,62]]){
      await send('touchStart');await send('touchMove',dx,dy)
      await page.waitForFunction(([i,g])=>window.qaFeet()[i]*Math.sign(g)>=Math.abs(g)-.6,[axis,goal])
      await send('touchEnd')
      await sleep(500)
      await sample(label)
    }
  }else{
    for(const label of ['Ingreso','Apertura','Ingreso','Nave','Flores']){
      await page.locator('nav select').selectOption({label})
      await page.waitForFunction(()=>window.qaFrames.length>=65)
      await sample(label)
    }
  }
  if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close();await server.close()}
