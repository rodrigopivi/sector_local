import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir,writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out=process.env.THRESHOLD_DIR||'qa-output/threshold'
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const fallback of [false,true]){
    const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error'||/Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer/.test(m.text()))errors.push(m.text())
    })
    // Advance only simulation time, independently of screenshot throughput.
    await page.addInitScript(force=>{
      if(force)Object.defineProperty(navigator,'gpu',{value:undefined})
      const raf=requestAnimationFrame.bind(window)
      window.sim=1000
      window.paint=()=>new Promise(resolve=>raf(resolve))
      window.requestAnimationFrame=fn=>raf(()=>fn(window.sim))
    },fallback)
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tour')
    await page.waitForSelector('canvas[data-backend]')
    const canvas=page.locator('canvas')
    const backend=await canvas.getAttribute('data-backend')
    assert.equal(backend,fallback?'WebGL 2':'WebGPU')
    assert.equal(await canvas.getAttribute('data-reflections'),fallback?'environment':'local')
    const folder=out+'/'+backend.replaceAll(' ','')
    await mkdir(folder,{recursive:true})
    await page.selectOption('select',{label:'Ingreso'})
    await page.getByRole('button',{name:'Ocaso'}).click()
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
    const trace=[],inbound=new Map()
    for(const direction of ['in','out']){
      const entering=direction==='in'
      await page.locator('.lighting button').filter({hasText:entering?'Noche':'Ocaso'}).evaluate(b=>b.click())
      for(let i=0;i<=30;i++){
        const step=entering?i:30-i
        const phase=await page.evaluate(async ({i,step})=>{
          const slider=document.querySelector('input')
          slider.value=String(step)
          slider.dispatchEvent(new Event('input'))
          if(i)window.sim+=100
          await window.paint()
          await window.paint()
          return Number(document.querySelector('.lighting').dataset.phase)
        },{i,step})
        const previous=trace.at(-1)?.phase??2
        const delta=(phase-previous)*(entering?1:-1)
        assert.ok(delta>=0&&delta<=.101)
        const file=[0,10,13,14,15,16,17,18,21,25,30].includes(step)?direction+'-'+step+'.png':null
        if(file){
          const bytes=await page.screenshot({path:folder+'/'+file})
          if(entering)inbound.set(step,bytes)
          else assert.ok(inbound.get(step).equals(bytes),backend+' threshold mismatch at '+step)
        }
        trace.push({direction,step,phase,file})
      }
      assert.equal(trace.at(-1).phase,entering?4:2)
    }
    assert.deepEqual(errors,[])
    await writeFile(folder+'/trace.json',JSON.stringify({backend,trace,errors},null,2))
    console.log(backend,trace.length,'samples across entrance and exit')
    await page.close()
  }
}finally{await browser.close();await server.close()}
