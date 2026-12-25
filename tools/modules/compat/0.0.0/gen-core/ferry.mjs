// A whole small encounter: read, check, fill in, load, play, save, go on and put away.
// It needs only gen-core and runs in Node, a worker or a page.
import {
  PackError,ResourceRegistry,SceneSession,advance,begin,checkShape,checkStages,familyTable,fail,identity,layer,parseDocument,pointer,references,resume,streams,
} from 'gen-core'

const id={type:'string',minLength:1,maxLength:32,pattern:'^[a-z]+$'},word={type:'string',minLength:1,maxLength:32},list={type:'array',minItems:1,maxItems:8,items:word}
const record=(kind,fields,...need)=>({type:'object',required:['kind','id',...need],properties:{kind:{const:kind},id,...fields}})
const schema={
  $defs:{
    boat:record('boat',{family:word,colour:word,length:{type:'number',minimum:2,maximum:12}},'family'),
    person:record('person',{family:word,in:id},'family','in'),
    quest:record('quest',{stages:{type:'array',minItems:1,maxItems:16,items:{type:'object',required:['id','events'],properties:{id,events:list,targets:list,
      next:{type:'object',required:[],properties:{no:{const:null}}},retry:{type:'object',required:['event','to','max'],properties:{event:word,to:id,max:{type:'integer',minimum:1,maximum:9}}}}}}},'stages'),
  },
  type:'object',required:['format','id','revision','generator','seed','records'],
  properties:{format:{const:1},id,revision:{type:'integer',minimum:1,maximum:1e6},generator:{const:1},seed:{type:'integer',minimum:0,maximum:4294967295},
    records:{type:'array',minItems:1,maxItems:64,items:{oneOf:['boat','person','quest'].map(k=>({$ref:'#/$defs/'+k}))}}},
}
const families=[
  {kind:'boat',family:'small',version:1,generator:1,defaults:{length:4,colour:'plain'},ranges:{length:[2,6]},variants:{colour:['plain','blue','red']},streams:['wear']},
  {kind:'person',family:'adult',version:1,generator:1,streams:['height']},
]
const {stream}=streams('ferry-example/1')

/** Text to a list of finished records. Throws a PackError with the place of the mistake. */
export function read(text){
  const pack=parseDocument(text,64*1024)
  checkShape(schema,['kind'],pack)
  const ids=references(),table=familyTable(families,pack.generator)
  pack.records.forEach((r,i)=>ids.declare(r.id,r.kind,pointer('records',i,'id')))
  return pack.records.map((r,i)=>{
    const at=pointer('records',i),{kind,id,family,...fields}=r
    if(kind==='quest'){checkStages(r.stages,at+'/stages');return r}
    if(r.in)ids.need(r.in,at+'/in','boat')
    const {params}=layer(table.get(kind+'/'+family)??fail('family',at+'/family','Unknown family'),{at,fields})
    const rng=stream({generatorVersion:pack.generator,worldSeed:pack.seed,packId:pack.id,recordId:id,feature:kind==='boat'?'wear':'height'})
    return {kind,id,name:identity([pack.id],pack.revision,id).stable,...params,...(kind==='boat'?{wear:rng.float()}:{height:rng.range(1.5,1.9)})}
  })
}

/** Plays it once and returns what happened. */
export async function play(text){
  const log=[],records=read(text),quest=records.find(r=>r.kind==='quest'),live=new Set()
  // Stands for a real loader of models.
  const models=new ResourceRegistry(async key=>{live.add(key.model);return {ownership:'owned',value:{model:key.model},dispose:()=>live.delete(key.model)}},key=>key.model)
  const session=new SceneSession()
  const ticket=await session.prepare([],[async(scene,use)=>{
    for(const r of records)if(r.kind!=='quest')scene.push({...r,model:(await use.use(models,{model:r.kind})).model})
  }])
  ticket.activate();log.push('loaded '+[...live].sort().join(' and '))
  let state=begin(quest.stages),what
  const event=(name,target)=>{[state,what]=advance(quest.stages,state,name,target);log.push([name,target,what].filter(Boolean).join(' '))}
  event('yes');event('take','rope')
  state=resume(quest.stages,JSON.parse(JSON.stringify(state)))   // saved and opened again
  event('take','oar');event('sink');event('take','oar');event('take','rope');event('land')
  const scene=session.current
  await session.dispose();log.push('left over '+live.size)
  return {log,scene,ended:state.at===null}
}
export {PackError}
