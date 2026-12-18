// Run from the repo root, one browser at a time. Use a fresh output tag.
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {frameStats,launch,instrument} from '../../../tools/cathedralLoop.mjs'

const dir='qa-output/ART_11/'+process.argv[2]+'/'
mkdirSync(dir,{recursive:true})
const poses={park:[42,2.6,-437,24,6,-458],plaza:[-9,6,39,-8,10,29]}
const dev=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
try{
  for(const mode of ['gpu','gl']){
    const browser=await launch()
    try{
      const p=await browser.newPage({viewport:{width:960,height:600}})
      const errors=[]
      p.setDefaultTimeout(120000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await p.addInitScript({content:'('+instrument.toString()+')('+(mode==="gl")+');('+freezeTick.toString()+')()'})
      function freezeTick(){
        let seed=33
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
        const raf=requestAnimationFrame.bind(window)
        window.requestAnimationFrame=cb=>{
          if(cb.name!=='tick')return raf(cb)
          return raf(function tickFrame(t){
            if(window.freeze)raf(tickFrame)
            else cb(t)
          })
        }
      }
      await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
      await p.waitForFunction(()=>window.__camera && document.querySelector('canvas').dataset.residents==='ready')
      await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
      const backend=await p.locator('canvas').getAttribute('data-backend')
      assert.equal(backend,mode==='gl'?'WebGL 2':'WebGPU')
      const report={backend,errors,poses}
      for(const phase of [0,4]){
        await p.locator('.lighting button').nth(phase).click({force:true})
        await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase)
        for(const [name,v] of Object.entries(poses)){
          const key=mode+'-'+phase+'-'+name
          const row=report[key]={}
          await p.evaluate(v=>{
            const c=window.__camera
            c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3));c.fov=62
            c.updateProjectionMatrix();c.updateMatrixWorld()
            window.dispatchEvent(new Event('resize'))
          },v)
          for(const reduced of [false,true]){
            await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
            await p.waitForTimeout(1200)
            await p.evaluate(()=>{window.qaFrames=[]})
            await p.waitForFunction(()=>window.qaFrames.length>=80)
            row[reduced?'reduced':'live']=frameStats(await p.evaluate(()=>window.qaFrames))
          }
          await p.evaluate(async()=>{
            window.freeze=true
            window.stepWind=(await import('/src/vegetation.ts')).advanceWind
          })
          async function shot(tag,steps,reduced){
            const state=await p.evaluate(([n,r])=>{
              for(let i=0;i<n;i++)window.stepWind(.1,r)
              window.dispatchEvent(new Event('resize'))
              return window.stepWind(0,false).toArray()
            },[steps,reduced])
            if(reduced)assert.deepEqual(state,[0,0])
            const data=await p.screenshot({path:dir+key+'-'+tag+'.png'})
            return createHash('sha256').update(data).digest('hex')
          }
          // Settle the shadow refresh after stopping the live loop.
          await shot('settle',0,true)
          row.rest=await shot('rest',0,true)
          row.reducedRepeat=await shot('repeat',5,true)
          row.sequence=[]
          for(let i=0;i<=6;i++)row.sequence.push(await shot(i,i?2:10,false))
          row.paused=await shot('paused',0,false)
          console.log(key,row.live.frameMedianMs,row.rest===row.reducedRepeat,row.paused===row.sequence.at(-1),new Set(row.sequence).size)
          writeFileSync(dir+mode+'.json',JSON.stringify(report,null,2)+'\n')
          await p.evaluate(()=>{window.freeze=false})
          await p.emulateMedia({reducedMotion:'no-preference'})
        }
      }
      assert.deepEqual(errors,[])
      for(const key of Object.keys(report).filter(k=>k.startsWith(mode+'-'))){
        const row=report[key]
        assert.equal(row.rest,row.reducedRepeat,key)
        assert.equal(row.paused,row.sequence.at(-1),key)
        assert.equal(new Set(row.sequence).size,7,key)
      }
    }finally{await browser.close()}
  }
}finally{await dev.close()}
