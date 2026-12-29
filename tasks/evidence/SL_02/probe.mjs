// Run from the repository root with Node 22.
import {campaign} from '../../../src/generative/mission/bridge.ts'
import {compileCampaign} from '../../../src/generative/mission/graph.ts'
import {bindProfiles,capabilities} from '../../../src/generative/capabilities/index.ts'
import data from '../../../content/scenarios/arequipa.json' with {type:'json'}
import raw from '../../../content/cities/arequipa/profiles/campaign.json' with {type:'json'}

const c=campaign(data)
while(c.read().next!=='M29') {
  c.begin(c.read().next)
  while(c.read().stage) {
    const {token,stage}=c.read()
    for(const target of stage.targets ?? [undefined]) c.dispatch(token,stage.events[0],target)
  }
}
c.begin('M29')
const service=capabilities(bindProfiles(compileCampaign(data),raw),c.read,
  {climate:raw.climates['Bright Day'],camera:'third',distance:4,cursor:true})
const i={area:'cathedral.nave',moving:true,aim:'third',lensClearance:8,paused:false,touch:false,
  cinematic:false,reducedMotion:false,sheltered:true}
const times=[]
for(let j=0;j<21;j++) {
  const start=performance.now()
  for(let k=0;k<500;k++) {
    if(service.sample(i,1/60).camera!=='fps') throw Error('Wrong rig')
  }
  if(j) times.push((performance.now()-start)/500)
}
times.sort((a,b)=>a-b)
console.log('M29 policy and snapshot ms per call (median and p95 of batch means)',times[9],times[18])
