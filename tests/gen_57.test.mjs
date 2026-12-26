// GEN_57. Calle Zela planned by world-builder keeps the street of the game.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {built,plan}=await vite.ssrLoadModule('/src/trials/zela.ts'),{walls,inside,fromRoad}=await vite.ssrLoadModule('/src/bolivar/layout.ts')
const files=()=>Object.fromEntries([['head','pack'],['streets','streets'],['houses','houses']].map(([k,f])=>[k,JSON.parse(readFileSync(`content/trials/zela/${f}.json`,'utf8'))]))
const zela=walls.filter(w=>w.street==='zela-villalba')
/** How far a point lies before (+) or behind (−) the nearest wall of the game on that side. */
const before=(x,z,nz)=>{
  const near=zela.filter(w=>w.nz*nz>0).map(w=>{const dx=w.b.x-w.a.x,dz=w.b.z-w.a.z,t=((x-w.a.x)*dx+(z-w.a.z)*dz)/w.length**2;return {out:(x-w.a.x)*w.nx+(z-w.a.z)*w.nz,over:Math.max(-t,t-1,0)*w.length}})
  return near.reduce((a,b)=>b.over<a.over?b:a).out
}
test('the new fronts stand on the walls that stop the player, within 20 cm, and leave no gap between houses',t=>{
  const houses=built()
  let most=0,least=0
  for(const side of [-1,1]){
    const row=houses.filter(h=>h.wall.nz*side>0)
    assert.equal(row.length,5)
    const ends=row.map(({wall:w})=>[-1,1].map(k=>[w.x+k*w.nz*w.width/2,w.z-k*w.nx*w.width/2]))
    for(const [i,[a,b]] of ends.entries()){
      if(i)assert.ok(Math.hypot(a[0]-ends[i-1][1][0],a[1]-ends[i-1][1][1])<.01)
      for(const [x,z] of [a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]]){const d=before(x,z,side);most=Math.max(most,d);least=Math.min(least,d)}
    }
    const old=zela.filter(w=>w.nz*side>0).reduce((s,w)=>s+w.length,0),now=row.reduce((s,h)=>s+h.wall.width,0)
    t.diagnostic(`side ${side}: fronts ${old.toFixed(2)} m today, ${now.toFixed(2)} m built`)
    assert.ok(Math.abs(old-now)<.1)
  }
  t.diagnostic(`fronts between ${(100*least).toFixed(0)} cm behind and ${(100*most).toFixed(0)} cm before the walls of today`)
  assert.ok(most<.2&&least>-.2)
})
test('the sidewalks and doors of the plan lie on the sidewalks of the game',()=>{
  const world=plan()
  for(const [id,{approach:[x,,z]}] of Object.entries(world.anchors))if(id.startsWith('zela/')){
    assert.ok(inside(x,z),id)
    assert.ok(fromRoad(x,z)>0,id)
  }
  assert.deepEqual(world.conflicts,[]);assert.deepEqual(world.empty,[])
})
test('one line in the data file changes one house',()=>{
  const now=built(),data=files(),id=now[1].id
  data.houses.records.push({kind:'house',id:'blue',of:id,style:'hostel',wall:'#4a6f8f',basis:'guess'})
  const then=built(plan(data))
  assert.deepEqual(then.map((h,i)=>JSON.stringify(h)===JSON.stringify(now[i])),now.map((_,i)=>i!==1))
  assert.deepEqual([then[1].style,then[1].wash,then[1].plan.floors],['hostel',0x4a6f8f,2])
})
test('a wrong line is refused with its place',()=>{
  const data=files()
  data.houses.records.push({kind:'house',id:'wrong',of:'zela/0/left/1',basis:'guess'})
  assert.throws(()=>plan(data),/houses\.json\/records\/9\/of/)
})
