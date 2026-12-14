import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const directory = process.env.QA_DIR || "qa-output"
const seed = 419
const epoch = Date.UTC(2026,11,14,11,0)
const presets = { desktop: [1280,720], compact: [800,450] }
const lightingOnly=process.env.LIGHT_REVIEW
const moods=['Amanecer','Tarde','Ocaso','Erupción']
if(lightingOnly!=='before')moods.push('Noche')
const routes = lightingOnly?[
  ['', ['Misti']],
  ['lighting',moods.flatMap(mood=>{
    const poses=['Pileta','Catedral','Bóvedas','Nave','Torre','Pórtico']
    if(mood==='Noche')poses.push('Torre y pileta')
    return poses.map(pose=>mood+'-'+pose)
  })],
]:[
  ['', ['Apertura','Catedral','San Agustín','Flores','Municipalidad','Pileta','Galería','Esquina','Fachada','Campanario','Pórtico','Vista alta','Calle Flores','Galería municipal','Bandera','Bóvedas','Tuturutu','Trompeta','Cascadas','Jardines','Paseo','Alameda','Misti','Chachani','Pichu Pichu','Ingreso','Nave','Altar','Órgano','Arco oeste','Torre','Puerta oeste','Puerta este','Soportales','Torre y pileta']],
  ['lighting',['Tarde','Ocaso','Erupción','Noche'].flatMap(mood=>['Apertura','Pórtico','Nave','Órgano','Pileta','Catedral','Torre y pileta','Bóvedas'].map(pose=>mood+'-'+pose))],
  ['?sunrise',['Portal','Piedra','Galería','Conjunto','Fachada']],
]
const server = await preview({preview:{host:'127.0.0.1',port:0}})
const url = 'http://127.0.0.1:'+server.httpServer.address().port+'/'
let browser
const hashes = new Map()
const failures = []
try {
  browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  for (const [preset,[width,height]] of Object.entries(presets)) {
    const folder = directory+'/'+preset
    await mkdir(folder,{recursive:true})
    for (const run of [1,2]) {
      const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1,timezoneId:'America/Lima',reducedMotion:'reduce'})
      if(lightingOnly && preset==='compact')await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
      const log = [], frames = []
      page.on('console', msg => {
        log.push([msg.type(),msg.text()])
        if (msg.type()==='error'||/Invalid RenderPipeline|Invalid ShaderModule|Invalid CommandBuffer/.test(msg.text())) failures.push(msg.text())
      })
      page.on('pageerror', e=>failures.push(e.message))
      page.on('response', r=>{if(r.status()>=400) failures.push(r.url())})
      await page.clock.setFixedTime(new Date(epoch))
      await page.addInitScript(value=>{
        Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296)
        // Freeze scene time while retaining the native presentation clock for sampling.
        const raf=window.requestAnimationFrame.bind(window)
        window.nextPaint=()=>new Promise(resolve=>raf(resolve))
        window.requestAnimationFrame=fn=>raf(()=>fn(1000))
        performance.now=()=>1000
      },seed)
      for (const [query,poses] of routes) {
        if(query!=='lighting')await page.goto(url+query)
        await page.waitForSelector('canvas[data-backend]')
        // Let the first water update and resize observer finish before the tour.
        await page.evaluate(async()=>{await window.nextPaint();await window.nextPaint()})
        await page.addStyleTag({content:'body > :not(canvas){visibility:hidden!important}'})
        if (process.env.QA_INJECT==='1' && !query) {
          await page.evaluate(()=>console.error('QA sentinel'))
          break
        }
        for (const pose of poses) {
          const key=(query==='lighting'?'light':query?'study':'plaza')+'-'+pose
          const timing=await page.evaluate(async ({pose,query})=>{
            await document.fonts.ready
            const t0=await window.nextPaint()
            if(query==='lighting'){
              const [mood,view]=pose.split('-')
              const b=[...document.querySelectorAll('.lighting button')].find(el=>el.textContent===mood)
              if(b.getAttribute('aria-pressed')!=='true'){
                b.click()
                await window.nextPaint()
                await window.nextPaint()
              }
              if(b.getAttribute('aria-pressed')!=='true')throw Error(mood)
              pose=view
            }
            if(query==='?sunrise') {
              const button=[...document.querySelectorAll('nav button')].find(b=>b.textContent===pose)
              button.click()
              if(button.getAttribute('aria-pressed')!=='true') throw Error(pose)
            } else {
              const s=document.querySelector('select')
              s.selectedIndex=[...s.options].findIndex(o=>o.text===pose)
              if(s.selectedIndex<0) throw Error(pose)
              s.dispatchEvent(new Event('change'))
              // The frozen animation loop only draws once. Present a second
              // stationary frame after postprocessing has settled.
              await window.nextPaint()
              await window.nextPaint()
              s.dispatchEvent(new Event('change'))
            }
            const t1=await window.nextPaint()
            const t2=await window.nextPaint()
            await window.nextPaint()
            await window.nextPaint()
            return {backend:document.querySelector('canvas').dataset.backend,renderIntervalMs:t1-t0,settleMs:t2-t1}
          },{pose,query})
          const bytes=await page.screenshot()
          const hash=createHash('sha256').update(bytes).digest('hex')
          frames.push({key,hash,...timing})
          if(run===1) {
            hashes.set(key,hash)
            await writeFile(folder+'/'+key+'.png',bytes)
          } else if(hash!==hashes.get(key)) {
            failures.push('Mismatch '+preset+' '+key)
            await writeFile(folder+'/'+key+'-mismatch.png',bytes)
          }
        }
      }
      await page.close()
      await writeFile(folder+'/run'+run+'.json',JSON.stringify({
        preset,width,height,seed,epoch,chrome:browser.version(),log,frames,failures
      },null,2))
      console.log(preset,run,frames.length,'frames')
      if(failures.some(f=>!f.startsWith('Mismatch ')))assert.deepEqual(failures,[])
      assert.equal(new Set(frames.map(f=>f.hash)).size,routes.flatMap(([,poses])=>poses).length)
    }
  }
  assert.deepEqual(failures,[])
  console.log(hashes.size*Object.keys(presets).length,'matching frame pairs')
} finally {
  await browser?.close()
  await server.close()
}
