// CORE_46 • Computers keep the far shadow layers too, but for fewer frames than phones.
import test from 'node:test'
import assert from 'node:assert/strict'
import {life,phoneLife,shadowHold} from '../src/shadowHold.ts'

const boxes=[0,0,0].map(()=>({x0:-10,x1:10,y0:-10,y1:10,z0:-20,z1:20})),cover={x:0,y:0,half:20,top:190,depth:530}
function drive(lives,frames){
  const hold=shadowHold(),count=[0,0,0],age=[0,0,0],oldest=[0,0,0]
  for(let f=0;f<frames;f++){
    const list=hold.pick(true,boxes,lives);if(f)assert.ok(list.filter(i=>i).length<=1,'one kept layer a frame at most')
    for(let i=0;i<3;i++){if(list.includes(i)){count[i]++;age[i]=0;hold.drawn(i,cover)}else oldest[i]=Math.max(oldest[i],++age[i])}
  }
  return {count,oldest}
}
test('the nearest layer is drawn in every moving frame, the next in every second and the last in every fourth',()=>{
  const {count,oldest}=drive(life,240)
  assert.equal(count[0],240);assert.ok(count[1]>=118&&count[1]<=122,String(count[1]));assert.ok(count[2]>=58&&count[2]<=62,String(count[2]))
  assert.ok(oldest[1]<=2&&oldest[2]<=4,'no shadow is older than that: '+oldest)
})
test('phones keep them longer, as before',()=>{assert.deepEqual(phoneLife,[1,8,30]);const {count}=drive(phoneLife,240);assert.ok(count[1]<=32&&count[2]<=10)})
test('when the view stands still again, both catch up at once and then rest',()=>{
  const hold=shadowHold();for(let f=0;f<2;f++)for(const i of hold.pick(true,boxes,life))hold.drawn(i,cover)
  const seen=[];for(let f=0;f<4;f++){const l=hold.pick(false,boxes,life);seen.push(l);l.forEach(i=>hold.drawn(i,cover))}
  assert.deepEqual(seen.flat().toSorted(),[1,2]);assert.deepEqual(seen[3],[]);assert.ok(hold.rested(3))
  hold.forget(1);assert.ok(!hold.rested(3));hold.drawn(1,cover);assert.ok(hold.rested(3));hold.pick(true,boxes,life);assert.ok(!hold.rested(3));hold.reset();assert.ok(!hold.rested(3))
})
