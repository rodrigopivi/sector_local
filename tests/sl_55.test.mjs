import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

const folder='src/cities/arequipa/express/',code=readdirSync(folder).filter(f=>f.endsWith('.ts')).map(f=>readFileSync(folder+f,'utf8')).join('\n')
test('only Toño, at the end of mission 4, says what the parcels hold, and the courier warns of the police (SL_55, SL_75)',()=>{
  const drug=/marihuana|marijuana|cannabis|\bweed\b|\bdroga|\bdrug|ilegal|illegal/i,plan=readFileSync('GAME_DESIGN_PLAN.md','utf8').split('\n').find(l=>/Green Express/.test(l))
  const mission=JSON.parse(readFileSync('content/scenarios/arequipa.json','utf8')).missions.find(m=>m.id==='M04')
  const told=code.split('\n').filter(l=>/\bweed\b/.test(l))
  assert.equal(told.length,1);assert.match(told[0],/soy policía.*vende weed/)
  for(const text of [code.replace(told[0],''),plan,JSON.stringify(mission)])assert.doesNotMatch(text,drug)
  assert.match(code,/encomiendas muy reservadas.*que no te vea la policía/)
  assert.match(code,/very private parcels.*do not let the police see you/)
})
