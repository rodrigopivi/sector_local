// CORE_49. The materials of the first picture are asked for side by side, before anything is drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gradualDraws} from '../src/gradualDraws.ts'
import {drawnToTheEnd} from '../src/renderer.ts'

function stage(){
  const asked=[],drawn=[],scene={},view={}
  const renderer={_compilationPromises:null,_currentRenderContext:{},_objects:{get:()=>({pipeline:null})},backend:{isWebGPUBackend:true,get:()=>({})},
    _renderObjectDirect(o){drawn.push(o.name)},
    _createObjectPipeline(o){let done;this._compilationPromises.push(new Promise((yes,no)=>{done={yes,no}}));asked.push({name:o.name,...done})}}
  const gradual=gradualDraws(renderer,scene,()=>-1,()=>0)
  // The light of the sky for reflections has a scene of its own.
  const picture=()=>{for(const [name,from] of [['wall',scene],['shadow',scene],['sky',{}],['leaf',scene]])renderer._handleObjectFunction({name},{},from,view,{},null,null,undefined)}
  return {renderer,gradual,picture,asked,drawn}
}
test('the scene is asked for at once and not drawn, the sky is drawn, and it ends when all are ready',async()=>{
  const s=stage();let ended
  const work=s.gradual.prepare(s.picture).then(n=>{ended=n})
  assert.deepEqual(s.asked.map(a=>a.name),['wall','shadow','leaf']);assert.deepEqual(s.drawn,['sky'],'it is drawn once and kept')
  s.asked[0].yes();s.asked[1].yes();await new Promise(r=>setTimeout(r));assert.equal(ended,undefined)
  s.asked[2].yes();await work;assert.equal(ended,3)
  s.gradual.frame(false);s.picture();assert.deepEqual(s.drawn,['sky','wall','shadow','sky','leaf'],'the next picture is drawn');assert.equal(s.renderer._compilationPromises,null)
})
test('a material that fails, or a driver that never answers, does not keep the player out',async()=>{
  const s=stage(),work=s.gradual.prepare(s.picture,30)
  s.asked[0].no(Error('refused'));assert.equal(await work,3)
})
test('a picture that breaks leaves the drawing as it was',async()=>{
  const s=stage();await assert.rejects(s.gradual.prepare(()=>{throw Error('broken')}),/broken/)
  s.gradual.frame(false);s.picture();assert.equal(s.drawn.length,4);assert.equal(s.asked.length,0)
})
function chip(steps){
  let polls=0,gone=0;const wait=globalThis.requestAnimationFrame;globalThis.requestAnimationFrame=f=>setTimeout(f,1)
  const gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,fenceSync:()=>({}),flush(){},isContextLost:()=>false,getSyncParameter:()=>++polls<steps?0:3,deleteSync(){gone++}}
  return {gl,polls:()=>polls,gone:()=>gone,end(){globalThis.requestAnimationFrame=wait}}
}
test('the card waits for the graphics chip, but not for ever',async t=>{
  const c=chip(5);t.after(c.end);await drawnToTheEnd({backend:{gl:c.gl}});assert.deepEqual([c.polls(),c.gone()],[5,1])
  const never=chip(Infinity);t.after(never.end);await drawnToTheEnd({backend:{gl:never.gl}},30);assert.equal(never.gone(),1)
  let done;const work=drawnToTheEnd({backend:{isWebGPUBackend:true,device:{queue:{onSubmittedWorkDone:()=>new Promise(r=>{done=r})}}}});done();await work
  await drawnToTheEnd({backend:{isWebGPUBackend:true,device:{queue:{onSubmittedWorkDone:()=>new Promise(()=>{})}}}},20)
})
test('the light of the sky is drawn also when it is made while a material is prepared',()=>{
  const s=stage();s.renderer._createObjectPipeline({name:'sky'},{},{},{},{},null,null,undefined)
  assert.deepEqual(s.drawn,['sky']);assert.equal(s.asked.length,0)
})
