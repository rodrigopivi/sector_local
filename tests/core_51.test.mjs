// CORE_51. The camera looks past posts and seats, and never past a wall.
import test from 'node:test'
import assert from 'node:assert/strict'
import {film,inside,load,pull,walk} from '../tasks/evidence/CORE_51/measure.mjs'

const city=await load('.',true),{T,followCamera}=city
const block=(x,z,w,d,top=Infinity)=>({x,z,c:1,s:0,w,d,top})
const reach=l=>Math.hypot(l.eye[0]-l.feet.x,l.eye[2]-l.feet.z)
/** The camera looks along -z from behind a player who goes sideways at a sprint, or stands. */
const pass=(blocks,{from=-3,speed=8,frames=60,reduced=false}={})=>film(T,followCamera,{blocks,feet:Array.from({length:frames},(_,i)=>({x:from+speed*i/60,y:0,z:0}))},0,0,reduced)
const most=log=>Math.max(...log.slice(1).map((l,i)=>pull(log[i],l)))
const open=reach(pass([])[0])

test('a post, a parked bicycle or a bench between camera and player does not move the camera',()=>{
  for(const b of [block(0,1.7,.49,.49),block(0,1.7,.2,.2,5),block(0,1.7,.3,.87),block(0,1.7,1.07,.44,1.18)])
    for(const l of pass([b]))assert.equal(reach(l),open)
})
test('where the camera would stand in the post it comes in front, without a jump',()=>{
  const post=block(0,open,.49,.49),log=pass([post],{speed:2.2,frames:200})
  assert.ok(most(log)<340,most(log)+' mm')
  const nearest=Math.min(...log.map(reach))
  assert.ok(nearest<open-.6&&nearest>open-.75,'nearest '+nearest)
  assert.ok(Math.abs(reach(log.at(-1))-open)<.01,'and out again')
})
test('walls, piers, houses and pieces of them stop it in the same frame',()=>{
  const wall=block(0,1.7,3,.2),pier=block(0,1.7,.73,.74),low=block(0,1.7,3,.2,1.2)
  for(const list of [[wall],[pier],[low],[block(0,1.7,.4,.4),block(3.4,1.7,3,.4)]]){
    const log=pass(list)
    let met=0
    for(const l of log)for(const b of list){
      if(Math.abs(l.feet.x-b.x)<b.w+.14){met++;assert.ok(reach(l)<=b.z-b.d-.15+1e-9,'behind a wall '+reach(l))}
    }
    assert.ok(met>3)
  }
  // A wall behind a post still counts.
  for(const l of pass([block(0,1,.3,.3),wall],{from:0,speed:0}))assert.ok(reach(l)<=1.35+1e-9)
})
test('a player who stands behind something that hides them is shown again after a second',()=>{
  // Standing first beside the post, then stepping behind it.
  const feet=[...Array(30).fill({x:-2,y:0,z:0}),...Array.from({length:15},(_,i)=>({x:-2+2*(i+1)/15,y:0,z:0})),...Array(150).fill({x:0,y:0,z:0})]
  for(const top of [Infinity,1.2]){
    const log=film(T,followCamera,{blocks:[block(0,1.7,.49,.49,top)],feet},0)
    assert.equal(reach(log[45+50]),open,'not before a second')
    assert.ok(most(log)<340,most(log)+' mm')
    assert.ok(Math.abs(reach(log.at(-1))-(top===1.2?open:1.06))<.01,'a low thing hides nobody')
  }
})
test('in the city the camera is never inside a wall, a house or an arcade',()=>{
  const all=city.collisionLayout(city.estimates.bays,city.estimates.floor).blocks,ground=city.groundSampler()
  let seed=51,films=0;const random=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff
  while(films<500){
    const b=all[Math.floor(random()*all.length)],a=random()*7,r=1+random()*4,x=b.x+Math.sin(a)*r,z=b.z+Math.cos(a)*r,y=ground({x,z})
    if(y===undefined||all.some(k=>y<k.top&&inside(k,x,y,z,.32)))continue
    films++
    const t=random()*7,way=walk(city,{x,z},{x:x+Math.sin(t)*3,z:z+Math.cos(t)*3},random()<.5?2.2:8)
    for(const l of film(T,followCamera,way,random()*7,(random()-.5)*20))for(const k of way.blocks){
      if(!inside(k,...l.eye))continue
      // What it may cross for a moment: posts, trunks, bicycles, seats.
      assert.ok(Math.max(k.w,k.d)<=1.1&&(Math.min(k.w,k.d)<=.6||k.top<l.feet.y+1.3),JSON.stringify([l.eye,k]))
    }
  }
})
