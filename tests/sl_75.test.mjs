import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

const read=f=>readFileSync(f,'utf8')
test('Toño warns the player, who did not know, and the word marihuana is nowhere (SL_75)',()=>{
  const said=read('src/cities/arequipa/express/meeting.ts')
  for(const w of [/soy policía/,/vende weed/,/carteles que controlan el centro/,/Yo no sabía nada/,/no has hecho nada malo/,/te están buscando/,/El Inframundo/])assert.match(said,w)
  for(const f of readdirSync('src/cities/arequipa',{recursive:true}).filter(f=>f.endsWith('.ts')))assert.doesNotMatch(read('src/cities/arequipa/'+f),/marihuana|marijuana|(túnicas|robes)[^']*(Catedral|Cathedral)/i,f)
})
test('no mission takes the cult into the Cathedral (SL_75)',()=>{
  for(const m of JSON.parse(read('content/scenarios/arequipa.json')).missions){
    const s=[m.title,m.location,m.objective].join(' ')
    if(/athedral/.test(s))assert.ok(['M01','M15','M25'].includes(m.id),m.id)
  }
})
