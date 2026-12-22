// Plays a sequence from sequences.json on a GEN_44 host. Browser-safe.
// It has no knowledge of any particular route, so a new sequence is only data.
import {sit} from '../GEN_44/host.mjs'
const point=([x,z])=>({x,z})
/** Turn names into metres: the Cathedral side steps and a seat's own way in. */
export function resolveSequence(sequence,{cathedral,wayIn}){
  const s=structuredClone(sequence)
  if(typeof s.start==='string'){const w=wayIn(s.start);s.start=[w.from.x,w.from.z];s.yaw=w.yaw}
  for(const step of s.steps){
    if(step.to==='steps')step.to=[cathedral.world(38,4.5),cathedral.world(38,-1.5),cathedral.world(38,4.5)].map(p=>[p.x,p.z])
    if(step.to==='start')step.to=[s.start]
  }
  return s
}
/** Yields a label per frame. Missing motion leaves the resident standing: skipped lists what could not run. */
export function* direct(h,sequence,skipped=[]){
  const {actor,performer}=h,walks=performer.walks('keeper.walk')
  for(const step of sequence.steps){
    if((step.do==='walk'||step.do==='sit')&&(!walks||!h.sitting)){skipped.push(step.do);for(let i=0;i<30;i++)yield 'wait';continue}
    if(step.do==='walk'){h.go(step.to.map(point));while(h.path.length||h.walk)yield 'walk';for(let i=0;i<15;i++)yield 'walk'}
    else if(step.do==='look'){const [x,z]=step.at;actor.attend(actor.root.worldToLocal(new h.Vector3(x,actor.root.position.y+1.5,z)));for(let i=0;i<150;i++)yield 'look';h.heading=actor.root.rotation.y+actor.state.yaw}
    else if(step.do==='greet'){const p=performer.play('keeper.greet');for(let i=0;i<30||p?.active||actor.state.gesture>=0;i++)yield 'greet';for(let i=0;i<20;i++)yield 'greet'}
    else if(step.do==='sit')yield* sit(h,step.seat,{rest:step.rest,via:(step.via??[]).map(point)})
    else throw Error('Unknown step '+step.do)
  }
}
