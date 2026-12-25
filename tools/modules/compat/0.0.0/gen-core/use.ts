// A program with types, as somebody wrote it for gen-core 0.0.0.
import {ResourceRegistry,SceneSession,advance,begin,checkShape,familyTable,layer,streams,type Loaded,type Outcome,type Progress,type Schema,type Stage} from 'gen-core'

const stages:readonly Stage[]=[{id:'ask',events:['yes','no'],next:{no:null}},{id:'find',events:['take'],targets:['rope','sail'],retry:{event:'lost',to:'ask',max:2}}]
let state:Progress=begin(stages)
const said:Outcome[]=[]
for (const [event,target] of [['yes'],['take','rope'],['lost'],['yes'],['take','sail'],['take','rope']] as const) {
  let what:Outcome
  ;[state,what]=advance(stages,state,event,target)
  said.push(what)
}
const schema:Schema={$defs:{},type:'object',required:['name'],properties:{name:{type:'string',minLength:1,maxLength:9}}}
checkShape(schema,[],{name:'boat'})
const boat=familyTable([{kind:'boat',family:'small',version:1,generator:1,defaults:{length:4}}],1).get('boat/small')!
const {params}=layer(boat,{at:'/records/0',fields:{length:5}})

interface Model {readonly name:string}
let live=0
const models=new ResourceRegistry<{file:string},Model>(async (key):Promise<Loaded<Model>>=>{ live++;return {ownership:'owned',value:{name:key.file},dispose:()=>{ live-- }} },key=>key.file)
const session=new SceneSession<string[]>()
const ticket=await session.prepare([],[async (scene,use)=>{ scene.push((await use.use(models,{file:'boat.bin'})).name) }])
ticket.activate()
const scene=[...session.current??[]]
await session.dispose()
const x:number=streams('x/1').stream({generatorVersion:1,worldSeed:1,packId:'p',recordId:'r',feature:'f'}).float()
// @ts-expect-error a stage needs events
export const bad:Stage={id:'a'}
console.log(JSON.stringify({said,ended:state.at,params,scene,live,x}))
