// Run from the worktree root through the browser queue.
import assert from 'node:assert/strict'
import {build,preview} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'

import data from '../../../content/scenarios/arequipa.json' with {type:'json'}

const {cityId,version,seed}=data
const m=data.missions[0]
const completed=[{id:m.id,clean:true,pressure:0,evidence:m.stages.map(s=>s.events[0])}]
const legacy=JSON.stringify({cityId,version,seed,completed})
const outDir='qa-output/MOD_26/production'
const result=await build({logLevel:'error',build:{outDir,reportCompressedSize:false}})
const chunks=result.output.filter(c=>c.type==='chunk')
const opening=chunks.find(c=>Object.keys(c.modules).some(id=>id.endsWith('/src/cities/arequipa/opening.ts')))
assert.ok(opening?.isDynamicEntry)
for(const c of chunks)for(const id of Object.keys(c.modules)){
  assert.doesNotMatch(id,/fixtures\/cities\/harbor|city\/switcher\.ts/)
  if(/content\/(scenarios\/arequipa|cities\/arequipa\/profiles\/campaign)\.json/.test(id))
    assert.equal(c.fileName,opening.fileName)
}
const host=await preview({logLevel:'error',build:{outDir},preview:{host:'127.0.0.1',port:0,open:false}})
try{
  const url='http://127.0.0.1:'+host.httpServer.address().port+'/'
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [query,mode] of [
      ['?instance=sector-zone-arequipa&city=harbor','invalid'],
      ['','tour'],['?campaign=opening','M01'],
      ['?instance=sector-zone-arequipa&campaign=opening','resume'],
      ['?instance=sector-zone-arequipa&campaign=opening&walkAudit','failure']
    ]){
      const page=await browser.newPage({viewport:{width:960,height:540}})
      try{
        let requests=0
        await page.route('**/'+opening.fileName,route=>{
          requests++
          return mode==='failure'?route.abort():route.continue()
        })
        if(mode==='resume')await page.addInitScript(value=>localStorage.setItem('sector-zone.campaign.v1.arequipa',value),legacy)
        await page.goto(url+query)
        await page.waitForFunction(()=>document.body.dataset.city||document.body.dataset.cityError,null,{timeout:120000})
        const state=await page.evaluate(()=>({
          city:document.body.dataset.city,error:document.body.dataset.cityError,
          walk:document.body.classList.contains('walking'),
          mission:!!document.querySelector('.clean-plaza'),
          fallback:!!document.querySelector('.quality-note')
        }))
        console.log(mode,state,requests)
        assert.equal(state.city,mode==='invalid'?undefined:'arequipa')
        assert.equal(state.error,mode==='invalid'?'true':undefined)
        assert.equal(state.walk,['M01','resume','failure'].includes(mode))
        assert.equal(state.mission,mode==='M01')
        if(mode==='resume'){
          await page.locator('.opening').filter({hasText:'M02'}).waitFor({timeout:15000})
          assert.equal(await page.evaluate(()=>localStorage.getItem('sector-zone.campaign.v1.arequipa')),legacy)
        }
        if(mode==='failure'){
          // A failed preload can be retried by the module loader.
          assert.ok(requests>0&&state.fallback)
          const from=await page.locator('[data-feet]').first().getAttribute('data-feet')
          await page.keyboard.down('KeyW')
          await page.waitForFunction(previous=>document.querySelector('[data-feet]')?.dataset.feet!==previous,from,{timeout:15000})
          await page.keyboard.up('KeyW')
        }else assert.equal(requests,state.walk?1:0)
      }finally{await page.close()}
    }
  }finally{await browser.close()}
}finally{await host.close()}
