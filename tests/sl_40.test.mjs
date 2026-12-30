import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {round,clients,giver,beats,levels,limit}=await load('cities/arequipa/express/rules')
const {createTraversal,groundSampler}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
const {clearance}=await load('pedestrians')
const {createNavigation}=await load('residents/navigation')
const {createBicycle}=await load('vehicles/bicycle')
await server.close()
const ground=groundSampler(),city=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
const {blocks}=city(giver.x,giver.z),stops=[giver,...clients]
const bounds={x0:-200,x1:330,z0:-330,z1:60},terrain={ground,clear:(x,z)=>clearance(x,z,blocks),bounds}
/** Metres to the nearest beat. */
const off=(x,z)=>Math.min(...beats.map(([a,b])=>{const u=b.x-a.x,v=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)));return Math.hypot(x-a.x-u*t,z-a.z-v*t)}))
/** The bicycle needs more room, and does not climb the lawns of the plaza. */
const wide={...terrain,clear:(x,z)=>Math.abs(x)<45&&Math.abs(z)<60&&[0,1,2,3,4,5,6,7,8].some(k=>(ground({x:x+(k&&.6*Math.cos(k*Math.PI/4)),z:z+(k&&.6*Math.sin(k*Math.PI/4))})??0)>.2)?0:clearance(x,z,blocks)-.35}
function lead(cost,where=terrain){
  const nav=createNavigation(where,{climb:.2,most:400000,...cost&&{cost}})
  return clients.map((c,i)=>{const s=nav.search({x:stops[i].x+(i?0:1.2),z:stops[i].z},c);let p;while((p=s.advance(5000))===undefined);assert.ok(p,'way '+i);return p})
}
const ways=lead(),walls=lead((x,z)=>{const d=off(x,z);return d<6?1+(6-d)*2:1})
const long=p=>p.slice(1).reduce((n,q,i)=>n+Math.hypot(q.x-p[i].x,q.z-p[i].z),0)

/** Somebody who waits for a moment and then follows the shortest way, whoever looks. */
function play(leg,level,{sprint=true,hz=60,wait=0,again=false,by=ways}={}){
  const r=round(level,ground),way=by[leg],p=city(way[0].x,way[0].z),events=[]
  r.begin(leg,again)
  let i=1,time=0
  while(time<200){
    const c=way[Math.min(i,way.length-1)],x=c.x-p.feet.x,z=c.z-p.feet.z,l=Math.hypot(x,z)
    if(l<.6&&i<way.length-1){i++;continue}
    const go=time>=wait&&l>.01?1/l:0
    p.step(1/hz,x*go,z*go,sprint)
    time+=1/hz
    const e=r.step(1/hz,p.feet,p.blocks)
    if(e)events.push(e)
    if(!r.running)return {end:e,time,events,r,p}
  }
  return {end:'stuck',time,events,r,p}
}

/** By bicycle, steered towards a point some metres ahead on the way, and slower before the corners and among the lawns. */
function ride(leg,level,by){
  const r=round(level,ground),way=by[leg],events=[],hz=60,m=[0]
  r.begin(leg)
  const bike=createBicycle({ground,blocks,start:{x:way[0].x,z:way[0].z,yaw:0},walkways:false})
  for(let i=1;i<way.length;i++)m.push(m[i-1]+Math.hypot(way[i].x-way[i-1].x,way[i].z-way[i-1].z))
  const at=q=>{let i=1;while(i<m.length-1&&m[i]<q)i++;const t=Math.min(1,Math.max(0,(q-m[i-1])/((m[i]-m[i-1])||1)));return {x:way[i-1].x+(way[i].x-way[i-1].x)*t,z:way[i-1].z+(way[i].z-way[i-1].z)*t}}
  const aim=(p,s)=>{const a=Math.atan2(-(p.x-s.x),-(p.z-s.z))-s.yaw;return Math.atan2(Math.sin(a),Math.cos(a))}
  let q=0,time=0,stuck=0,back=0
  while(time<150){
    const s=bike.state
    while(q<m.at(-1)&&Math.hypot(at(q).x-s.x,at(q).z-s.z)<1.8+.2*Math.max(0,s.speed))q+=.2
    const e=aim(at(q),s),far=aim(at(Math.min(m.at(-1),q+s.speed*.9)),s),top=Math.abs(e)>.7?2:Math.abs(far)>.4?3.5:Math.max(Math.abs(s.x),Math.abs(s.z))<44?6:11
    const c=(back-=1/hz)>0?{drive:0,brake:1,steer:-Math.sign(e),sprint:false}:
      {drive:Math.abs(e)<1&&s.speed<top?1:0,brake:s.speed>top+.5?1:0,steer:Math.abs(e)>.05?-Math.sign(e):0,sprint:top>8}
    bike.step(1/hz,c)
    time+=1/hz
    stuck=c.drive&&Math.abs(s.speed)<.3?stuck+1/hz:0
    if(stuck>.6){back=1.5;stuck=0}
    const event=r.step(1/hz,s,blocks)
    if(event)events.push(event)
    if(!r.running)return {end:event,time,events}
  }
}

test('the clients and the beats stand on open, level ground, and the ways are as long as the clock says',()=>{
  ways.forEach((w,i)=>assert.ok(Math.abs(long(w)-clients[i].way)<8,'way '+i+' '+long(w)))
  for(const p of stops)assert.ok(clearance(p.x,p.z,blocks)>1,JSON.stringify(p))
  for(const [a,b] of beats)for(let k=0;k<=40;k++){
    const x=a.x+(b.x-a.x)*k/40,z=a.z+(b.z-a.z)*k/40
    assert.ok(clearance(x,z,blocks)>.55&&Math.abs(ground({x,z}))<.72,x+' '+z)
  }
  for(const i of clients.keys())assert.ok(limit(i,'easy')>limit(i,'normal')&&limit(i,'normal')>limit(i,'hard'))
  assert.ok(levels.easy.serenos<levels.normal.serenos)
})
test('on Easy whoever runs along the shortest way arrives',()=>{
  for(let leg=0;leg<4;leg++)for(const sprint of [true,false])assert.equal(play(leg,'easy',{sprint}).end,'arrived',leg+' '+sprint)
})
test('on Normal the middle of the street is not enough, and the walls are',()=>{
  const seen=[1,2,3].filter(leg=>play(leg,'normal').events.includes('seen'))
  assert.ok(seen.length>=2,'seen '+seen)
  for(let leg=0;leg<4;leg++)for(const wait of [0,4])assert.equal(play(leg,'normal',{by:walls,wait}).end,'arrived',leg+' '+wait)
})
test('the bicycle works for every delivery, and is faster than a sprint',()=>{
  const hug=lead((x,z)=>{const d=off(x,z);return d<6?1+(6-d)*2:1},wide)
  for(const level of ['easy','normal'])for(let leg=0;leg<4;leg++)assert.equal(ride(leg,level,hug)?.end,'arrived',level+' '+leg)
  assert.ok(ride(2,'easy',hug).time<play(2,'easy',{by:walls}).time)
})
test('the clock is for a bicycle: room for mistakes, less of it when it is harder (SL_56)',()=>{
  const hug=lead((x,z)=>{const d=off(x,z);return d<6?1+(6-d)*2:1},wide)
  for(const [level,least,most] of [['easy',2.2,3],['normal',1.7,2.2],['hard',1.3,1.8]])for(let leg=0;leg<4;leg++){
    const {end,time}=ride(leg,level,hug),share=limit(leg,level)/time
    assert.equal(end,'arrived');assert.ok(share>least&&share<most,level+' '+leg+' '+share.toFixed(2))
  }
})
const still=(x,z)=>({x,y:ground({x,z})??0,z})
test('a sereno sees along the street, not through walls nor behind, and loses who gets away',()=>{
  const r=round('normal',ground),s=r.serenos[0]
  const put=(yaw,x=-57,z=-90)=>{r.begin(0,true);Object.assign(s.at,{x,z});s.yaw=yaw}
  const look=(p,seconds=.2)=>{for(let t=0;t<seconds;t+=1/60)r.step(1/60,p,blocks);return s.sure}
  put(0);assert.ok(look(still(-57,-96))>0,'ahead')
  put(0);assert.equal(look(still(-57,-84)),0,'behind')
  put(0);assert.equal(look(still(-57,-103)),0,'too far')
  // Inside the Cathedral, four metres from the wall and near enough to be seen without it.
  put(-Math.PI/2);assert.equal(look(still(-46.5,-90)),0,'wall')
  put(0);assert.equal(look({...still(-57,-96),y:4}),0,'another floor')
  put(0)
  let e;for(let k=0;k<300&&e!=='seen';k++)e=r.step(1/60,still(-57,-98),blocks)
  assert.equal(s.mood,'chase')
  for(let k=0;k<300&&e!=='lost';k++)e=r.step(1/60,still(66,-90),blocks)
  assert.equal(e,'lost')
  for(let k=0;k<60*40&&s.mood!=='beat';k++)r.step(1/60,still(66,-20),blocks)
  assert.equal(s.mood,'beat');assert.ok(Math.abs(s.at.x+57)<.3,'back on the beat')
})
test('nobody delivers with a sereno behind, and the clock ends only that delivery',()=>{
  const r=round('normal',ground),c=clients[0]
  r.begin(0);Object.assign(r.serenos[1].at,still(c.x+9,c.z));r.serenos[1].mood='chase'
  assert.notEqual(r.step(1/60,still(c.x+1,c.z),blocks),'arrived')
  r.serenos[1].mood='beat'
  assert.equal(r.step(1/60,still(c.x+1,c.z),blocks),'arrived')
  r.begin(1);let e
  for(let k=0;k<60*200&&r.running;k++)e=r.step(1/60,still(0,30),blocks)
  assert.equal(e,'late');assert.equal(r.leg,1)
  r.begin(1,true);assert.equal(r.left,limit(1,'normal'));assert.ok(r.running)
})
test('the frame rate changes little, and a repeat is the same again',()=>{
  const a=play(2,'normal',{by:walls}),b=play(2,'normal',{by:walls}),c=play(2,'normal',{by:walls,hz:20})
  assert.equal(a.time,b.time);assert.deepEqual(a.events,b.events)
  assert.equal(c.end,a.end);assert.ok(Math.abs(c.time-a.time)<2)
})
test('whoever is seen has time to react and get away, and who stands still is caught (SL_43)',()=>{
  for(const level of ['easy','normal'])for(const metres of [3,6,8])for(const flees of [true,false]){
    const r=round(level,ground),s=r.serenos[2],p=city(50,0)
    r.begin(0,true);s.yaw=Math.PI;Object.assign(s.at,{x:50,z:-metres})
    let seen,end,time=0
    for(;time<30&&end===undefined;time+=1/60){
      // One second after the whistle they turn round, and walk until the walk becomes a run.
      const go=flees&&seen!==undefined&&time-seen>1
      // On Easy a walk is enough. On Normal they must sprint (SL_49).
      p.step(1/60,0,go?1:0,go&&level==='normal')
      const e=r.step(1/60,p.feet,p.blocks)
      if(e==='seen')seen??=time
      if(e==='caught'||e==='lost')end=e
    }
    const what=level+' '+metres+' m '+(flees?'flees':'stands')
    assert.ok(seen>.5,what+' seen after '+seen);assert.equal(end,flees?'lost':'caught',what)
    if(flees)assert.ok(time-seen<14,what+' is no endless chase, '+(time-seen))
    assert.ok(time-seen>levels[level].halt,what+' after '+(time-seen))
  }
})
test('a delivery can go on from a calm place on every way (SL_43)',()=>{
  for(const level of ['easy','normal','hard'])for(const [i,way] of ways.entries()){
    const r=round(level,ground);r.begin(i)
    const calm=[];let done=0
    for(let k=1;k<way.length;k++){done+=Math.hypot(way[k].x-way[k-1].x,way[k].z-way[k-1].z);if(r.calm(way[k]))calm.push(done)}
    assert.ok(calm.some(m=>m>30),level+' '+i+' '+calm.map(Math.round))
    const spot=way.find(p=>r.calm(p));r.serenos[0].mood='chase';assert.equal(r.calm(spot),false)
    r.begin(i,true,17);assert.equal(r.left,17);assert.equal(r.leg,i);assert.equal(r.chased(),false)
  }
})
test('a sereno runs around a planter, and not through it (SL_44)',()=>{
  const r=round('normal',ground),s=r.serenos[0],box={x:-57,z:-94,w:.8,d:.5,c:1,s:0,top:.6},all=[...blocks,box],p=still(-57,-98)
  r.begin(0,true);s.yaw=0;Object.assign(s.at,{x:-57,z:-90})
  let e
  for(let k=0;k<60*20&&e!=='caught';k++){
    e=r.step(1/60,p,all)
    assert.ok(clearance(s.at.x,s.at.z,[box])>0,'inside at '+s.at.x+' '+s.at.z)
  }
  assert.equal(e,'caught')
})
/** The lowest open ground across the street from a point of a beat: the road. Posts are thin and walls are not. */
const road=(x,z,ux,uz)=>{let low=9;for(const d of [-1,1])for(let k=0,solid=0;k<12&&solid<4;k+=.25){const p={x:x-uz*k*d,z:z+ux*k*d};if(clearance(p.x,p.z,blocks)<.05){solid++;continue}solid=0;low=Math.min(low,ground(p)??9)}return low}
test('the beats lie on the sidewalk, and only Mercaderes has none (SL_45)',()=>{
  for(const [i,[a,b]] of beats.entries()){
    const l=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/l,uz=(b.z-a.z)/l
    for(let t=0;t<=l;t+=.5)for(const side of [-.25,0,.25]){
      const x=a.x+ux*t-uz*side,z=a.z+uz*t+ux*side,lift=ground({x,z})-road(x,z,ux,uz)
      if(i===3)assert.ok(Math.abs(lift)<.02,'a kerb in Mercaderes');else assert.ok(lift>.07,i+' at '+x+' '+z+' '+lift)
    }
  }
})
test('a sereno walks without stopping between the ends of the beat, at any frame rate (SL_45)',()=>{
  for(const hz of [30,60,144]){
    const r=round('normal',ground);r.begin(0,true)
    const last=r.serenos.map(s=>({...s.at})),stops=r.serenos.map(()=>0),still=r.serenos.map(()=>false)
    for(let k=0;k<60*hz;k++){
      r.step(1/hz,{x:0,y:.1,z:30},blocks)
      for(const [i,s] of r.serenos.entries()){
        const m=Math.hypot(s.at.x-last[i].x,s.at.z-last[i].z)
        assert.equal(s.mood,'beat');assert.ok(m<1.4/hz)
        if(s.speed){assert.ok(m>1.3/hz||still[i]===false&&stops[i]<9,'short step');still[i]=false}
        else if(!still[i]){still[i]=true;stops[i]++}
        Object.assign(last[i],s.at)
      }
    }
    // 30 to 32 m at 1.35 m/s: two or three turns in a minute.
    assert.ok(stops.every(n=>n>=1&&n<=3),hz+' Hz stops '+stops)
  }
})
