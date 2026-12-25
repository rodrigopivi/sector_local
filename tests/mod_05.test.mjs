// MOD_05. Checked definitions in gen-core, with a schema and families that have nothing to do with the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
test.after(()=>server.close())
const {PackError,canonical,checkOverride,checkShape,familyTable,freeze,layer,parseDocument,pointer,references}=await server.ssrLoadModule('gen-core')
const wrong=(run,code,at)=>assert.throws(run,e=>{assert.ok(e instanceof PackError,String(e));assert.deepEqual([e.code,e.at],[code,at],e.message);return true})
const text={type:'string',minLength:1,maxLength:20}
const schema={$defs:{
  boat:{type:'object',required:['kind','id'],properties:{kind:{const:'boat'},id:text,sails:{type:'integer',minimum:0,maximum:5}}},
  pier:{type:'object',required:['kind','id'],properties:{kind:{const:'pier'},id:text}},
},type:'array',minItems:0,maxItems:3,items:{oneOf:[{$ref:'#/$defs/boat'},{$ref:'#/$defs/pier'}]}}
const check=v=>checkShape(schema,['kind'],v)

test('text is read once, with the place of every mistake',()=>{
  assert.deepEqual(parseDocument('{"a":[1,{"b":2}]}',100),{a:[1,{b:2}]})
  wrong(()=>parseDocument('{"a":{"b/c":1,"b\\u002fc":2}}',100),'duplicate','/a/b~1c')
  wrong(()=>parseDocument('{',100),'json','');wrong(()=>parseDocument('"éé"',5),'limit','')
  assert.equal(parseDocument('"éé"',6),'éé')
  wrong(()=>parseDocument('['.repeat(40)+']'.repeat(40),100),'limit','/0'.repeat(33))
  assert.equal(pointer('a/b',3,'~'),'/a~1b/3/~0')
})
test('the caller brings the schema',()=>{
  check([{kind:'boat',id:'x',sails:2},{kind:'pier',id:'y'}])
  wrong(()=>check([{kind:'boat',id:'x',sails:6}]),'schema','/0/sails');wrong(()=>check([{kind:'boat',id:'x',oars:1}]),'schema','/0/oars')
  wrong(()=>check([{kind:'raft',id:'x'}]),'schema','/0/kind');wrong(()=>check([{kind:'pier'}]),'schema','/0/id');wrong(()=>check([{id:'x'}]),'schema','/0/kind')
})
test('references find unknown, wrong and circular IDs',()=>{
  const r=references();r.declare('a','boat','/0');r.declare('b','pier','/1');r.need('b','/0/at','pier')
  wrong(()=>r.declare('a','pier','/2'),'duplicate','/2');wrong(()=>r.need('c','/0/at','pier'),'missing','/0/at');wrong(()=>r.need('a','/0/at','pier'),'kind','/0/at')
  r.hang('a','b','/0/at');r.acyclic(['a','b']);r.hang('b','a','/1/at');wrong(()=>r.acyclic(['a','b']),'cycle','/1/at')
})
const families=[
  {kind:'boat',family:'any',version:1,generator:2,defaults:{sails:1,name:null,seed:0},ranges:{sails:[0,5]},overridable:['sails']},
  {kind:'boat',family:'big',version:1,generator:2,extends:{family:'any',version:1},defaults:{sails:3},variants:{colour:['red','blue']},streams:['flag']},
]
test('defaults, author and permitted changes, in this order',()=>{
  const table=familyTable(families,2),big=table.get('boat/big')
  const a=layer(big,{at:'/records/0',fields:{sails:0,colour:'red'}},{at:'/scenario/x',fields:{sails:5}})
  assert.deepEqual(a.params,{sails:5,name:null,seed:0,colour:'red'});assert.deepEqual(a.sources,{sails:'override',name:'default',seed:'default',colour:'instance'})
  assert.equal(a.origin.sails,'/scenario/x/sails');assert.equal(layer(big,{at:'',fields:{sails:0}}).params.sails,0)
  checkOverride(table,'boat/big','sails','/s');wrong(()=>checkOverride(table,'boat/big','colour','/s'),'override','/s');wrong(()=>checkOverride(table,'boat/none','sails','/s'),'family','/s')
  wrong(()=>layer(big,{at:'/r',fields:{colour:'green'}}),'variant','/r/colour');wrong(()=>layer(big,{at:'/r',fields:{sails:9}}),'range','/r/sails')
  for(const seed of [-1,1.5,2**32,'7'])wrong(()=>layer(big,{at:'/r',fields:{seed}}),'seed','/r/seed')
  wrong(()=>familyTable(families,3),'version','/families/0/generator')
})
test('families that cannot inherit are refused with their place, and three levels merge parent first',()=>{
  const boat=(family,parent,more)=>({kind:'boat',family,version:1,generator:2,...(parent?{extends:{family:parent,version:1}}:{}),...more}),table=(...list)=>familyTable(list,2)
  wrong(()=>table(boat('a','b'),boat('b','a')),'cycle','/families/1/extends');wrong(()=>table(boat('a','a')),'cycle','/families/0/extends')
  wrong(()=>table(boat('a','none')),'missing','/families/0/extends');wrong(()=>table(boat('a',null,{version:2}),boat('b','a')),'version','/families/1/extends/version')
  wrong(()=>table(boat('a'),boat('a')),'duplicate','/families/1')
  const c=table(boat('c','b',{defaults:{sails:3}}),boat('a',null,{defaults:{sails:1,oars:0}}),boat('b','a',{defaults:{sails:2,name:'x'}})).get('boat/c')
  assert.deepEqual(c.defaults,{sails:3,oars:0,name:'x'})
})
test('a value of the wrong kind is refused at its field',()=>{
  const [f]=familyTable([{kind:'boat',family:'any',version:1,generator:2,defaults:{sails:1,colour:'#000000',seed:0},patterns:{colour:'#[0-9a-f]{6}'}}],2).values()
  const change=fields=>()=>layer(f,{at:'/r',fields:{}},{at:'/s',fields})
  assert.equal(change({colour:'#6e1f1c'})().params.colour,'#6e1f1c')
  wrong(change({colour:'#ZZZZZZ'}),'format','/s/colour');wrong(change({sails:'1'}),'type','/s/sails');wrong(change({sails:null}),'type','/s/sails')
  wrong(change({sails:undefined}),'value','/s/sails');wrong(change({sails:Infinity}),'value','/s/sails');wrong(change({seed:null}),'seed','/s/seed')
})
test('nothing the caller gives is changed or shared',()=>{
  const list={deep:[1,{two:2}]},given=freeze(structuredClone(families)),record=freeze({at:'/r',fields:{list}})
  const made=layer(familyTable(given,2).get('boat/any'),record)
  assert.deepEqual(made.params.list,list);assert.notEqual(made.params.list,record.fields.list);assert.notEqual(made.params.list.deep[1],list.deep[1])
  const v={b:1,a:[{d:1,c:2}]},c=canonical(v);assert.equal(JSON.stringify(c),'{"a":[{"c":2,"d":1}],"b":1}');assert.ok(Object.isFrozen(c.a[0])&&!Object.isFrozen(v))
})
