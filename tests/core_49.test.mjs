// CORE_49. The materials of the first picture are asked for side by side, before anything is drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gradualDraws} from '../src/gradualDraws.ts'

function stage(){
  const asked=[],drawn=[],scene={},view={}
  const renderer={_compilationPromises:null,_currentRenderContext:{},_objects:{get:()=>({pipeline:null})},backend:{isWebGPUBackend:true,get:()=>({})},
    _renderObjectDirect(o){drawn.push(o.name)},
    _createObjectPipeline(o){let done;this._compilationPromises.push(new Promise((yes,no)=>{done={yes,no}}));asked.push({name:o.name,...done})}}
  const gradual=gradualDraws(renderer,scene,()=>-1,()=>0)
  // A picture has its shadows and effects in scenes of their own.
  const picture=()=>{for(const [name,from] of [['wall',scene],['shadow',{}],['effect',{}]])renderer._handleObjectFunction({name},{},from,view,{},null,null,undefined)}
  return {renderer,gradual,picture,asked,drawn}
}
test('everything is asked for at once, nothing is drawn, and it ends when all are ready',async()=>{
  const s=stage();let ended
  const work=s.gradual.prepare(s.picture).then(n=>{ended=n})
  assert.deepEqual(s.asked.map(a=>a.name),['wall','shadow','effect']);assert.deepEqual(s.drawn,[])
  s.asked[0].yes();s.asked[1].yes();await new Promise(r=>setTimeout(r));assert.equal(ended,undefined)
  s.asked[2].yes();await work;assert.equal(ended,3)
  s.gradual.frame(false);s.picture();assert.deepEqual(s.drawn,['wall','shadow','effect'],'the next picture is drawn');assert.equal(s.renderer._compilationPromises,null)
})
test('a material that fails, or a driver that never answers, does not keep the player out',async()=>{
  const s=stage(),work=s.gradual.prepare(s.picture,30)
  s.asked[0].no(Error('refused'));assert.equal(await work,3)
})
test('a picture that breaks leaves the drawing as it was',async()=>{
  const s=stage();await assert.rejects(s.gradual.prepare(()=>{throw Error('broken')}),/broken/)
  s.gradual.frame(false);s.picture();assert.equal(s.drawn.length,3);assert.equal(s.asked.length,0)
})
