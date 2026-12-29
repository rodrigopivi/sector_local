// MOD_22. A link with a removed switch opens the ordinary game: nothing missing, no request for the study, saved data untouched.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from '../tools/chrome.mjs'
import {expose} from '../tools/engine/profile/build.mjs'

const site=await createServer({plugins:[expose()],cacheDir:'qa-output/MOD_22/vite-'+process.pid,server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'})
await site.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
test.after(async()=>{await browser.close();await site.close()})
const saved={'sectorlocal.old':'{"greeted":true}'}

async function visit(query){
  const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[],asked=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/pilot\/|\/generative\/(pilot|resolve)|gen04/.test(r.url()))asked.push(r.url())})
  await page.addInitScript(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)},saved)
  await page.goto(site.resolvedUrls.local[0]+query+'&quality=low')
  await page.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:120000})
  // The residents of the plaza arrive one by one, at another moment in every start.
  const seen=await page.evaluate(async()=>{
    for(let i=0;i<10;i++)await new Promise(requestAnimationFrame)
    const {scene,walk,residents}=__game
    return {walking:!!walk.feet,feet:walk.feet&&[walk.feet.x,walk.feet.z].map(Math.round),groups:scene.children.map(o=>o.name).filter(n=>!n.startsWith('Resident ')),people:residents.root.children.length,saved:localStorage.getItem('sectorlocal.old')}
  })
  await page.close();assert.deepEqual([errors,asked],[[],[]],query)
  return seen
}

test('an old link opens the ordinary game',{timeout:300000},async()=>{
  const now=await visit('?play'),old=await visit('?play&pilot=mercaderes&night&jerusalen=off&grau=off&chili=off&bolivar=off&marinasur=off&interiors=off&north=off')
  // Passers-by get a body when they come near, so their number depends on the moment.
  assert.ok(Math.abs(old.people-now.people)<4&&now.people>30,`people ${old.people} and ${now.people}`)
  assert.ok(now.walking&&now.groups.length>10);assert.deepEqual({...old,people:0},{...now,people:0});assert.equal(old.saved,saved['sectorlocal.old'])
  // Without play it is the tour, as with no link at all.
  assert.equal((await visit('?tour&pilot=mercaderes')).walking,false)
})
