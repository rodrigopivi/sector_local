import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {blocks,visible,sight,roof}=await vite.ssrLoadModule('/src/blocks.ts')
const {sectors}=await vite.ssrLoadModule('/src/sectors.ts')
const seen=(name,x,z,y=1.7)=>visible(blocks.find(b=>b.name===name),{x,y,z})
const node=(name,...children)=>({name,visible:true,children})

test('each piece is listed once, and every street is in the memory budget',()=>{
  assert.equal(new Set(blocks.map(b=>b.name)).size,blocks.length)
  assert.deepEqual(Object.keys(sectors),blocks.map(b=>b.name))
  for(const id of ['mercaderes','san-francisco','santa-catalina','moral-ugarte-zela','jerusalen'])assert.ok(Object.values(sectors).includes(id),id)
  assert.equal(sectors['Calle Jerusalén'],'jerusalen')
})
test('you always see the street you stand in',()=>{
  const at={'Calle Mercaderes':[150,-65],'Calle San Francisco':[66,-240],'Calle Santa Catalina':[-66,-300],'Moral · Ugarte · Zela':[0,-308],
    'Calle Jerusalén':[186.5,-130],'Moral stone':[130,-185],'Plaza San Francisco':[66,-400],'Café del pasaje':[0,-120],Jardines:[0,0],Flores:[60,0]}
  for(const [name,[x,z]] of Object.entries(at))for(const y of [1.7,4.6])assert.ok(seen(name,x,z,y),name)
})
test('from above the roofs everything is drawn',()=>{
  for(const b of blocks)for(const [x,z] of [[0,0],[186,-130],[66,-430],[-66,-300],[500,-65]])assert.ok(visible(b,{x,y:roof+.1,z}),b.name)
})
test('the middle of Jerusalén leaves out the square and both long streets',()=>{
  for(const name of ['Jardines','Flores','Calle San Francisco','Calle Santa Catalina','Moral · Ugarte · Zela'])assert.equal(seen(name,186.5,-130),false,name)
})
test('the rules are applied to groups and to the pieces inside them',()=>{
  const inner=node('Plaza San Francisco'),street=node('Calle San Francisco',inner),garden=node('Jardines'),other=node('Pasaje')
  const s=sight(node('',street,garden,other))
  assert.deepEqual(s.pieces,[street,inner,garden])
  s.apply({x:0,y:1.7,z:0});assert.deepEqual([street,inner,garden,other].map(n=>n.visible),[false,false,true,true])
  s.apply({x:0,y:1.7,z:0},true);assert.ok(street.visible&&inner.visible)
})
test('two things under one name are both drawn, never hidden by the rule of one',t=>{
  t.mock.method(console,'warn',()=>{})
  const a=node('Jardines'),b=node('Jardines'),s=sight(node('',a,node('x',b)))
  s.apply({x:186.5,y:1.7,z:-130});assert.ok(a.visible&&b.visible);assert.equal(console.warn.mock.callCount(),1)
})
