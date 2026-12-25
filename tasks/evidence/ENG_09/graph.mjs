// The trial's animation graph: data in, one pose out. No Three.js.
//   states  name -> {play, clock?}   which motion plays, and whose clock it shares
//   moves   [{from,to,when,seconds}] the first that fits wins; '*' is any state, '!x' is not x
//   layers  [{name,when,seconds,add}] turns laid on named joints, each angle a number or a fact's name.
//                                    The layer's share, 0 to 1, is put in the facts under its name
//   last    names of final steps     hands on a rifle, feet on the ground
// play and last are functions of the game, so all of its motions can be used as they are.
import {createCarry,ease,STEP,times} from './carry.mjs'

export function check(data,joints,plays,steps){
  const bad=[],known=(n,list,what)=>{if(!list.includes(n))bad.push(`Unknown ${what} ${n}`)}
  const states=Object.keys(data.states)
  known(data.start,states,'state')
  for(const s of Object.values(data.states))known(s.play,plays,'motion')
  for(const m of data.moves){if(m.from!=='*')known(m.from,states,'state');known(m.to,states,'state');if(!(m.seconds>=0))bad.push('A move needs seconds')}
  for(const l of data.layers??[])for(const j of Object.keys(l.add))known(j,joints,'joint')
  for(const s of data.last??[])known(s,steps,'step')
  if(bad.length)throw Error(bad.join('; '))
}
const holds=(facts,when)=>when[0]==='!'?!facts[when.slice(1)]:!!facts[when]
/** Turn about X, then Y, then Z, as three's default order. */
function turn(q,x,y,z){
  const a=Math.cos(x/2),b=Math.cos(y/2),c=Math.cos(z/2),d=Math.sin(x/2),e=Math.sin(y/2),f=Math.sin(z/2)
  q[0]=d*b*c+a*e*f;q[1]=a*e*c-d*b*f;q[2]=a*b*f+d*e*c;q[3]=a*b*c-d*e*f
}
export function createGraph(data,joints,plays,steps={}){
  check(data,joints,Object.keys(plays),Object.keys(steps))
  const carry=createCarry(joints.length),pose=new Float64Array(joints.length*STEP),q=new Float64Array(4),clocks={}
  const layers=(data.layers??[]).map(l=>({...l,weight:0,add:Object.entries(l.add).map(([j,a])=>[joints.indexOf(j)*STEP+3,a])}))
  let state=data.start
  return {
    pose,
    get state(){return state},
    /** True while a move is still fading. Final steps that hold a foot must go on until it ends. */
    get busy(){return carry.busy},
    update(dt,facts){
      let seconds
      const move=data.moves.find(m=>(m.from==='*'?m.to!==state:m.from===state)&&holds(facts,m.when))
      if(move){state=move.to;seconds=move.seconds}
      const {play,clock=state}=data.states[state]
      if(move&&!data.states[state].clock)clocks[clock]=0
      clocks[clock]=plays[play](pose,clocks[clock]??0,dt,facts)
      carry.over(pose,dt,seconds)
      for(const l of layers){
        l.weight=Math.min(1,Math.max(0,l.weight+(holds(facts,l.when)?dt:-dt)/l.seconds))
        const w=facts[l.name]=ease(l.weight)
        if(w)for(const [i,angles] of l.add){
          const [x,y,z]=angles.map(a=>w*(typeof a==='string'?facts[a]:a))
          turn(q,x,y,z)
          times(pose,i,pose,i,q,0)
        }
      }
      for(const s of data.last??[])steps[s](pose,dt,facts)
      return pose
    },
    reset(){state=data.start;carry.reset();for(const l of layers)l.weight=0;for(const k in clocks)delete clocks[k]},
  }
}
