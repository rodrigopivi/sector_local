// Mount only the DOM adapter over fixed GEN_09 captures. No live renderer needed.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='qa-output/GEN_10/views'
mkdirSync(dir,{recursive:true})
if(existsSync(dir+'/results.json'))throw Error('Preserve the prior views first')
const dev=await createServer({server:{host:'127.0.0.1',hmr:false},optimizeDeps:{noDiscovery:true},
  cacheDir:'qa-output/GEN_10/cache',plugins:[{name:'dialogue-review',configureServer(server){
    server.middlewares.use('/review',(_,res)=>{
      res.setHeader('Content-Type','text/html')
      res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><button id="origin" style="position:fixed;opacity:0">Talk</button>')
    })
  }}]})
await dev.listen()
const browser=await chromium.launch({channel:'chrome'})
const report=[]
try{
  for(const [width,height,lang,pose] of [[960,600,'es','gpu-dawn'],[960,600,'en','gl-rain'],[320,568,'es','gpu-rain'],[568,320,'en','gl-dawn']]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(dev.resolvedUrls.local[0]+'review')
    await p.evaluate(async({lang,pose,width})=>{
      const {showDialogue}=await import('/src/generative/dialogue/pilot.ts')
      const {default:pack}=await import('/content/fixtures/gen31/mercaderes.json')
      const {default:dialogue}=await import('/content/pilot/dialogue.json')
      pack.records=pack.records.map(r=>r.id===dialogue.id?dialogue:r)
      const img=new Image()
      img.src='/tasks/evidence/GEN_09/'+pose+'-pilot-ots.jpg'
      await img.decode()
      document.body.style.background='url('+img.src+') center / cover fixed'
      window.results=[]
      window.start=()=>{
        document.querySelector('#origin').focus()
        const labels=lang==='es'?['Comerciante de Mercaderes','Tú']:['Shopkeeper','You']
        const long=lang==='es'?'Encargada del establecimiento de artesanías de Mercaderes':'Mercaderes neighbourhood shopkeeper and artisan'
        showDialogue(document.body,pack,{dialogue:dialogue.id,attempt:Symbol()},{
          language:lang,label:id=>id==='player'?labels[1]:width<600?long:labels[0],
          dispatch:event=>window.results.push(event.type)
        })
      }
      window.sample=async()=>{
        const deltas=[]
        let last=await new Promise(requestAnimationFrame)
        for(let i=0;i<30;i++){
          const now=await new Promise(requestAnimationFrame)
          deltas.push(now-last)
          last=now
        }
        deltas.sort((a,b)=>a-b)
        return [deltas[14],deltas[28]].map(v=>+v.toFixed(2))
      }
      window.before=await window.sample()
      window.start()
    },{lang,pose,width})
    const dlg=p.locator('dialog'),next=dlg.locator('button').last()
    const frames=await p.evaluate(async()=>({before:window.before,modal:await window.sample()}))
    const box=await dlg.evaluate(d=>({top:d.getBoundingClientRect().top,width:d.clientWidth,height:d.clientHeight,scroll:d.scrollWidth>d.clientWidth||d.scrollHeight>d.clientHeight,
      targets:[...d.querySelectorAll('button')].map(b=>[b.offsetWidth,b.offsetHeight])}))
    assert.equal(box.scroll,false)
    assert.ok(box.top>=height*.56,JSON.stringify(box))
    assert.ok(box.targets.every(([w,h])=>w>=44&&h>=44))
    const name=pose+'-'+width
    await p.screenshot({path:dir+'/'+name+'.png'})
    const b=await next.boundingBox()
    for(let i=0;i<2;i++)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
    assert.equal(await dlg.locator('small').textContent(),'2 / 2')
    await p.waitForTimeout(320)
    await next.tap()
    await dlg.waitFor({state:'detached'})
    assert.ok(await p.evaluate(()=>document.activeElement.id==='origin'))
    await p.evaluate(()=>window.start())
    await p.keyboard.press('Escape')
    await dlg.waitFor({state:'detached'})
    await p.evaluate(()=>window.start())
    await dlg.locator('button').first().tap()
    await p.evaluate(()=>window.start())
    await dlg.locator('button').nth(1).tap()
    const outcomes=await p.evaluate(()=>window.results)
    assert.deepEqual(outcomes,['dialogueComplete','cancel','cancel','skip'])
    assert.deepEqual(errors,[])
    await p.evaluate(()=>window.start())
    await p.keyboard.down('Enter')
    await p.waitForTimeout(350)
    await p.keyboard.down('Enter')
    await p.keyboard.up('Enter')
    assert.equal(await dlg.locator('small').textContent(),'2 / 2')
    await p.keyboard.press('Enter')
    await dlg.waitFor({state:'detached'})
    assert.deepEqual(await p.evaluate(()=>window.results),[...outcomes,'dialogueComplete'])
    assert.deepEqual(errors,[])
    report.push({name,width,height,lang,box,outcomes,errors,frames})
    await p.close()
  }
  writeFileSync(dir+'/results.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close();await dev.close()}
