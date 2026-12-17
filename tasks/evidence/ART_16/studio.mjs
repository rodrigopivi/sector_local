// Start npm run dev -- --port 5176 first.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='qa-output/ART_16/studio'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:850}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:5176/tools/residents/studio.html')
 await p.waitForSelector('canvas[data-ready]',{timeout:60000})
 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:out+'/'+name+'.jpg',quality:92})}
 const field=n=>p.locator('input[name="'+n+'"]')
 const text=()=>p.locator('textarea').inputValue()
 assert.equal(await p.locator('option').count(),40)
 await p.selectOption('select','34')
 await shot('heavy')
 const original=await text()
 await field('weight').fill('0.12')
 await field('height').fill('1.88')
 await shot('tall')
 assert.match(await text(),/"weight":0.12/)
 assert.match(await text(),/"muscle":0.31/)
 await p.click('#reset')
 await p.waitForTimeout(200)
 assert.equal(await text(),original)
 await p.selectOption('select','21')
 await p.click('#face')
 await field('jaw').fill('0.6')
 await p.locator('footer input').fill('35')
 await shot('face')
 assert.match(await text(),/"jaw":0.6/)
 await p.setViewportSize({width:390,height:844})
 await shot('mobile')
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.setViewportSize({width:2000,height:500})
 for(const from of [0,10,20,30]){
   await p.goto('http://127.0.0.1:5176/tools/residents/lineup.html?view=face&from='+from)
   await p.waitForSelector('canvas[data-ready]',{timeout:60000})
   await shot('faces-'+from)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
