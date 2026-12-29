import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {attacks,bout} from '../src/game/ring.ts'

const T=1/60
/** A fight past the bell, with a rival that does nothing unless told. */
function ready(level='normal',seed=3){
  const r=bout(level,seed)
  while(r.read().phase==='intro')r.step(T)
  return r
}
/** Runs until `when`, or fails. */
function until(r,when,limit=240){
  for(let i=0;i<limit;i++){if(when(r.read()))return r.read();r.step(T)}
  assert.fail('it did not happen')
}
const near=r=>{r.hold('right',true);until(r,f=>f.fighters[1].x-f.fighters[0].x<1.05);r.hold('right',false)}
/** Many fights by one kind of player. */
function season(level,play,fights=30){
  let wins=0
  for(let s=1;s<=fights;s++){
    const r=bout(level,s*131)
    let k=s*977
    const chance=()=>(k=k*16807%2147483647)/2147483647
    for(let n=0;n<60*400;n++){
      const f=r.read()
      if(f.phase==='won'){wins++;break}
      if(f.phase==='lost')break
      if(f.phase==='fight')play(r,f,n,chance)
      r.step(T)
    }
  }
  return wins/fights
}
const mash=(button,low)=>(r,f,n)=>{r.hold('down',!!low);if(n%7===0)r.press(button)}
const first=(r,f,n,chance)=>{r.hold('right',f.fighters[1].x-f.fighters[0].x>1.05);if(n%9===0)r.press(['punch','punch','kick','heavy'][Math.floor(chance()*4)])}
const careful=(r,f,n)=>{
  const [me,he]=f.fighters,d=he.x-me.x,danger=d<1.8&&me.state!=='attack'&&(he.state==='attack'&&he.t>5||he.state==='jump')
  r.hold('guard',danger);r.hold('down',danger&&he.move==='sweep');r.hold('right',!danger&&d>1.05)
  if(!danger&&n%8===0)r.press(me.move==='hook'||d>1.2?'kick':'punch')
}
test('a punch starts on the next tick and lands within a tenth of a second',()=>{
  const r=ready();near(r)
  const {life}=r.read().fighters[1]
  r.press('punch');r.step(T)
  assert.equal(r.read().fighters[0].move,'jab')
  let ticks=1
  while(r.read().fighters[1].life===life&&ticks<9){r.step(T);ticks++}
  assert.ok(ticks<=6,'ticks '+ticks)
})
test('buttons pressed in a row become a chain, and the same button does not loop',()=>{
  const r=ready('easy',5),moves=[]
  near(r)
  for(let i=0;i<70;i++){
    const f=r.read(),{move,serial}=f.fighters[0]
    if(move&&moves.at(-1)?.serial!==serial)moves.push({move,serial})
    if(i%5===0)r.press(moves.at(-1)?.move==='hook'?'kick':'punch')
    r.step(T)
    if(moves.at(-1)?.move==='round')break
  }
  assert.deepEqual(moves.slice(-4).map(m=>m.move),['jab','cross','hook','round'])
  // After the last punch of the string the rival is free again before another can land.
  const {hits:[h],end}=attacks.hook
  assert.ok(h.at+h.stun<end+attacks.jab.hits[0].at)
})
test('every blow reaches its stated height, recovers, and slower ones hurt more',()=>{
  for(const [name,{hits,end}] of Object.entries(attacks))for(const h of hits){
    assert.ok(h.at>=5&&h.at+h.active<end,name)
    assert.ok(h.reach>.9&&h.reach<1.8,name)
  }
  assert.ok(attacks.heavy.hits[0].damage>3*attacks.jab.hits[0].damage)
  assert.equal(attacks.sweep.hits[0].height,'low')
  assert.equal(attacks.flying.hits[0].height,'over')
})
test('guard, parry and the wrong height',()=>{
  // Against many blows of the rival, held from the start, guarded low and raised at the last moment.
  const count={block:0,parry:0,hit:0}
  for(const [how,want] of [['held','block'],['late','parry'],['none','hit']])for(let s=1;s<14;s++){
    const r=ready('normal',s*77)
    if(how==='held')r.hold('guard',true)
    for(let i=0;i<500;i++){
      const [,he]=r.read().fighters
      if(how==='late')r.hold('guard',he.state==='attack'&&he.t>attacks[he.move].hits[0].at-4)
      r.step(T)
      const m=r.marks().find(m=>m.who===0&&['block','parry','hit'].includes(m.kind))
      if(m){if(m.kind===want)count[want]++;break}
    }
  }
  assert.ok(count.block>8&&count.parry>8&&count.hit>10,JSON.stringify(count))
})
test('a knockout gives its event once, a loss is fought again against the same rival',()=>{
  const r=bout('easy',9),events=[]
  for(let n=0;n<60*400&&r.read().phase!=='won';n++){
    const f=r.read()
    if(f.phase==='fight')careful(r,f,n)
    if(f.phase==='lost')r.retry()
    const e=r.step(T);if(e)events.push(e)
  }
  assert.deepEqual(events,['round1','round2','round3'])
  assert.equal(r.step(.1),undefined)
  const lost=ready('hard',4)
  until(lost,f=>f.phase==='lost',60*90)
  const {round}=lost.read()
  lost.retry()
  assert.equal(lost.read().round,round)
  assert.equal(lost.read().fighters[0].life,100)
  until(lost,f=>f.phase==='fight')
})
test('one button is not enough, and somebody who guards and answers wins',()=>{
  assert.ok(season('easy',first)>.85,'a first try on Easy')
  const share=season('normal',careful)
  assert.ok(share>.65,'careful on Normal '+share)
  for(const [button,low] of [['punch'],['kick'],['heavy'],['kick',true]]){
    const share=season('normal',mash(button,low))
    assert.ok(share<.6,button+(low?' low ':' ')+share)
  }
  assert.equal(season('normal',()=>{},8),0)
  assert.equal(season('normal',r=>r.hold('guard',true),4),0)
})
test('fighters stay between the ropes and never pass through each other',()=>{
  for(let s=1;s<12;s++){
    const r=bout('normal',s*31)
    let k=s*7919
    for(let n=0;n<2400;n++){
      k=k*16807%2147483647
      const b=['left','right','up','down','punch','kick','heavy','guard','fury'][k%9]
      r.hold(b,k%5<3);if(n%3===0)r.press(b)
      r.step(T);r.marks()
      const [a,c]=r.read().fighters
      assert.ok(a.x>=-1.7801&&c.x<=1.7801&&c.x-a.x>.6,`${a.x} ${c.x}`)
      assert.ok([a.x,a.y,c.x,c.y,a.meter,c.meter].every(Number.isFinite))
      if(r.read().phase==='lost')r.retry()
    }
  }
})
test('the hands and feet of every pose go where the pose says',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},logLevel:'silent',optimizeDeps:{noDiscovery:true,entries:[]}})
  try{
    const {mover}=await server.ssrLoadModule('/src/cities/arequipa/ring/poses.ts'),{apply}=await server.ssrLoadModule('/src/cities/arequipa/ring/rig.ts')
    const {Bone,Vector3}=await server.ssrLoadModule('/node_modules/three/build/three.webgpu.js')
    const root=new Bone(),hips=new Bone(),chest=new Bone(),head=new Bone();root.add(hips);hips.add(chest);chest.position.y=.035;chest.add(head)
    const limbs=[-1,1].map(s=>{
      const [thigh,shin,foot,arm,elbow]=Array.from({length:5},()=>new Bone())
      hips.add(thigh);thigh.position.x=.081*s;thigh.add(shin);shin.position.y=-.438;shin.add(foot);foot.position.y=-.432
      chest.add(arm);arm.position.set(.189*s,.408,0);arm.add(elbow);elbow.position.y=-.303
      return {s,thigh,shin,foot,arm,elbow}
    })
    const size={thigh:.438,shin:.432,ankle:.099,upper:.303,forearm:.335},at=new Vector3()
    const base={x:0,y:0,vx:0,vy:0,serial:1,stun:20,life:50,max:100,meter:0,armour:100,combo:0,dealt:0,height:'high',power:1}
    const states=[...Object.entries(attacks).map(([move,a])=>({state:'attack',move,t:a.hits[0].at+1})),...['stand','crouch','hurt','block','stagger','air','down','rise','jump','dash','back'].map(state=>({state,t:9}))]
    for(const c of [1,-1])for(const s of states){
      const m=mover(),pose=m.read({...base,...s},1,false,1/60,false,true)
      apply({hips,chest,head,limbs},size,pose,c);root.updateMatrixWorld(true)
      assert.ok([...pose].every(Number.isFinite))
      for(const l of limbs){
        l.foot.getWorldPosition(at)
        // No shoe goes under the floor, and a planted one stays where the pose has it.
        assert.ok(at.y>.05,(s.move??s.state)+' foot '+at.y)
        const hand=new Vector3(0,-.335,0).applyMatrix4(l.elbow.matrixWorld)
        assert.ok(hand.y>0,(s.move??s.state)+' hand '+hand.y)
      }
      if(['jab','cross'].includes(s.move)){
        const lead=s.move==='jab',l=limbs.find(l=>l.s===(lead?-c:c)),hand=new Vector3(0,-.335,0).applyMatrix4(l.elbow.matrixWorld)
        assert.ok(-hand.z>.85&&Math.abs(hand.y-1.46)<.12,s.move+' '+hand.toArray())
      }
    }
    // SL_34. An elbow is a hinge across the body. Turned past that, the forearm folds backwards.
    const track=[...Object.entries(attacks).map(([move,a])=>[{state:'attack',move},a.end]),...states.filter(s=>s.state!=='attack').map(s=>[s,20])]
    for(const [after,a] of Object.entries(attacks))for(const move of new Set(Object.values(a.next)))track.push([{state:'attack',move,after},attacks[move].end])
    for(const c of [1,-1])for(const [s,end] of track){
      const m=mover()
      m.read({...base,state:'stand',t:0},1,false,1/60,false,true)
      // A chain starts from the contact of the blow before.
      if(s.after)for(let t=0;t<=attacks[s.after].hits[0].at+2;t++)m.read({...base,state:'attack',move:s.after,t,serial:1.5},1,false,1/60,false,true)
      for(let t=0;t<end;t++){
        const name=(s.after?s.after+' then ':'')+(s.move??s.state)
        apply({hips,chest,head,limbs},size,m.read({...base,...s,t,serial:2},1,false,1/60,false,true),c)
        // SL_37. The kneecap stays on the front of the leg, and the foot on its ankle. Turned over, the knee bends backwards.
        for(const {thigh:{quaternion:q},foot} of limbs){
          const turned=2*Math.atan2(q.y,q.w),knee=Math.abs(Math.atan2(Math.sin(turned),Math.cos(turned)))
          assert.ok(knee<1.55,`${name} turns a knee over at ${t}: ${knee.toFixed(2)}`)
          const ankle=2*Math.acos(Math.min(1,Math.abs(foot.quaternion.w)))
          assert.ok(ankle<1.45,`${name} twists an ankle at ${t}: ${ankle.toFixed(2)}`)
        }
        for(const {arm,elbow} of limbs){
          // SL_35. A shoulder lets the upper arm go some 45 degrees behind the chest, and the hand stays in front.
          const behind=new Vector3(0,-1,0).applyQuaternion(arm.quaternion).z,hand=new Vector3(0,-.335,0).applyQuaternion(elbow.quaternion)
          hand.y-=.303;hand.applyQuaternion(arm.quaternion)
          assert.ok(behind<.72&&hand.z<0,`${name} puts an arm behind the back at ${t}: ${behind.toFixed(2)} ${hand.z.toFixed(2)}`)
        }
        for(const {arm:{quaternion:q},elbow} of limbs)
          if(elbow.rotation.x>.15)assert.ok(1-2*(q.y*q.y+q.z*q.z)>-.15,`${name} bends an elbow backwards at ${t}`)
      }
    }
  }finally{await server.close()}
})
