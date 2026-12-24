import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),load=p=>vite.ssrLoadModule('/src/'+p)
const m=await load('bolivar/layout.ts'),t=await load('traversal.ts'),plan=await load('marina/plan.ts'),climbs=await load('marina/climbs.ts'),{marketName}=await load('mercaderes/route.ts'),{streetBatch}=await load('streetFacade.ts'),{brush}=await load('chili/park.ts')
test.after(()=>vite.close())
const walker=(x,z)=>t.createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,{x,z}),ways=['ugarte','moral','agustin'],flanks=[['south',1],['north',-1]]
test('the climbs are steep below Villalba and gentle by La Marina, and meet it',()=>{
  const slope=(way,s)=>{const a=plan.lane(way,0)(s),b=plan.lane(way,0)(s+1);return plan.wayLevel(way,a.x,a.z)-plan.wayLevel(way,b.x,b.z)}
  for(const [way,up,low] of [['moral',50,115],['agustin',80,175]]){assert.ok(slope(way,up)>.12&&slope(way,up)<.19,`${way} ${slope(way,up)}`);assert.ok(slope(way,low)>.03&&slope(way,low)<.08,`${way} ${slope(way,low)}`)}
})
test('places on a climb and metres along it agree, also at the bends',()=>{
  for(const way of ways)for(let s=6;s<climbs.mouth(way,0)-2;s+=.7)for(const u of [-4.5,-3,-1,0,2,3.4,4.6]){
    const p=plan.lane(way,u)(s),q=plan.placed(way,p.x,p.z)
    assert.ok(Math.abs(q.s-s)<.02&&Math.abs(q.u-u)<.02,`${way} ${s} ${u} ${JSON.stringify(q)}`)
  }
})
test('every stepped sidewalk has even steps, and never lies below the road or high over it',()=>{
  for(const way of ways)for(const [side] of flanks){
    const list=plan.treads[way][side]
    assert.ok(list.length>40,`${way} ${side}`)
    for(const [i,q] of list.entries()){
      if(i){assert.ok(Math.abs(q.from-list[i-1].to)<1e-9);const drop=list[i-1].b-q.a;assert.ok(Math.abs(drop)<1e-9||Math.abs(drop-plan.stair.rise)<1e-9,`${way} ${side} ${drop}`)}
      for(const [s,y] of [[q.from,q.a],[q.to,q.b]]){const p=plan.lane(way,0)(s),over=y-plan.wayLevel(way,p.x,p.z);assert.ok(over>-.06&&over<.4,`${way} ${side} ${s} ${over}`)}
    }
  }
})
for(const way of ways)for(const [side,k] of flanks)for(const down of [true,false])test(`walk the ${side} sidewalk of ${way} ${down?'down':'up'} without a stop`,()=>{
  const line=plan.lane(way,k*(plan.carriage[way]+1.1)),end=climbs.mouth(way,k*(plan.carriage[way]+1.1))-1
  const open=way==='agustin'&&side==='south',path=Array.from({length:Math.floor((end-9)/3)+1},(_,i)=>line(9+i*3));if(!down)path.reverse()
  const w=walker(path[0].x,path[0].z);let i=1,y=w.feet.y,most=0,steps=0
  for(let n=0;n<60*400&&i<path.length;n++){
    const dx=path[i].x-w.feet.x,dz=path[i].z-w.feet.z,d=Math.hypot(dx,dz)
    if(d<.5){i++;continue}
    w.step(1/60,dx/d,dz/d);const rise=Math.abs(w.feet.y-y);most=Math.max(most,rise);if(rise>.12)steps++;y=w.feet.y
  }
  assert.equal(i,path.length,`stopped at ${w.feet.x} ${w.feet.z}`)
  assert.ok(most<.2,`${most}`);assert.ok(steps>25,`${steps} steps ${open}`)
})
test('the station can be entered from San Agustín, has a name, and nobody passes its walls, posts and pumps',()=>{
  const from=m.fromForecourt(-9,1),w=walker(from.x,from.z),to=m.fromForecourt(-9.5,20)
  for(let k=0;k<60*30&&Math.hypot(to.x-w.feet.x,to.z-w.feet.z)>.5;k++){const d=Math.hypot(to.x-w.feet.x,to.z-w.feet.z);w.step(1/60,(to.x-w.feet.x)/d,(to.z-w.feet.z)/d)}
  assert.ok(Math.hypot(to.x-w.feet.x,to.z-w.feet.z)<.6,`${w.feet.x} ${w.feet.z}`)
  assert.equal(marketName(w.feet.x,w.feet.z),'Estación de servicio')
  assert.ok(m.roofed(m.fromForecourt(-3,19).x,m.fromForecourt(-3,19).z)&&!m.roofed(from.x,from.z))
  for(let a=0;a<24;a++){
    const p=walker(to.x,to.z),dx=Math.cos(a/24*2*Math.PI),dz=Math.sin(a/24*2*Math.PI)
    for(let k=0;k<60*12;k++){
      p.step(1/60,dx,dz,true)
      const q=m.toForecourt(p.feet.x,p.feet.z);if(q.out<5)break
      assert.ok(Math.abs(q.side)<plan.station.half&&q.out<m.forecourt.end,`${JSON.stringify(q)}`)
      for(const o of m.forecourt.things)assert.ok(Math.abs(q.side-o.side)>o.width/2||Math.abs(q.out-o.out)>o.deep/2,`${o.id} ${JSON.stringify(q)}`)
    }
  }
})
test('no new geometry has a broken number, and all of it stays small',()=>{
  let triangles=0
  const check=g=>{assert.ok(g.attributes.position.array.every(Number.isFinite));triangles+=g.index.count/3}
  check(climbs.climbWalks())
  const k=brush();climbs.kerbs(k);check(k.mesh('kerbs').geometry)
  for(const way of ways){const a=streetBatch(true),b=brush();climbs.drawClimb(a,b,way);check(a.mesh(undefined).geometry);check(b.mesh(way).geometry)}
  assert.ok(triangles<26000,String(triangles))
})
test('the drawn ground lies where feet stand',()=>{
  const g=climbs.climbWalks(),p=g.attributes.position.array,ix=g.index.array;let far=0,n=0
  for(let i=0;i<ix.length;i+=3){
    const c=[0,1,2].map(k=>(p[3*ix[i]+k]+p[3*ix[i+1]+k]+p[3*ix[i+2]+k])/3),up=Math.max(...[0,1,2].map(k=>p[3*ix[i+k]+1]))-Math.min(...[0,1,2].map(k=>p[3*ix[i+k]+1]))
    if(!m.inside(c[0],c[2]))continue
    const flat=[0,1,2].map(k=>[p[3*ix[i+k]],p[3*ix[i+k]+2]]),area=Math.abs((flat[1][0]-flat[0][0])*(flat[2][1]-flat[0][1])-(flat[2][0]-flat[0][0])*(flat[1][1]-flat[0][1]))/2
    if(area<.05)continue
    n++;const off=Math.abs(m.height(c[0],c[2])-c[1]);if(off>.06)far++
    assert.ok(off<.2,`${c.map(v=>v.toFixed(2))} off by ${off.toFixed(3)} in a piece ${up.toFixed(2)} high`)
  }
  assert.ok(n>1500&&far<n*.01,`${far} of ${n}`)
})
test('a passing car that is near while the level changes leaves nothing behind',()=>{
  // As the walk loop does: the car joins the walls for one step, then goes.
  const from=plan.lane('agustin',0)(150),w=walker(from.x,from.z),n=w.blocks.length,car={x:from.x+30,z:from.z,top:2,c:1,s:0,w:1,d:2};let last=true
  for(const y of [-.6,-11,-19,-3]){
    w.feet.y=y;w.blocks.push(car);w.step(1/60,0,0)
    last&&=w.blocks.at(-1)===car
    const i=w.blocks.lastIndexOf(car);assert.ok(i>=0);w.blocks.splice(i,1)
    assert.ok(!w.blocks.includes(car))
  }
  assert.ok(!last,'taking only the last wall away would have been enough')
  w.blocks.arrange(0);const m0=w.blocks.length;w.blocks.arrange(-19);w.blocks.arrange(0);assert.equal(w.blocks.length,m0);assert.ok(n>0)
})
