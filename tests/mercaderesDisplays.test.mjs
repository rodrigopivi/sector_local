import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {TRADES,FRONTS,RECESS,RIM,PANEL_MIN,dressWindow,tradeOf,windowSeed,bounds}=await load('mercaderes/displays')
const {parcels}=await load('mercaderes/frontages')
const {marketBuildings}=await load('mercaderes/build')
await server.close()

// Every dressed window on the street, as shops() lays them out.
const windows=parcels.filter(p=>p.style==='display').flatMap(f=>{
  const n=Math.max(2,Math.round(f.width/4.1)),pitch=f.width/n,entry=Math.floor(n/2)
  return Array.from({length:n},(_,i)=>i).filter(i=>i!==entry).map(i=>({
    f,i,u:(i+.5)*pitch-f.width/2,trade:tradeOf(f.seed,i,n,entry),
    win:{width:pitch-.72,floor:FRONTS[tradeOf(f.seed,i,n,entry)].riser,seed:windowSeed(f.seed,f.x,i),mirror:(i+f.seed)%2?-1:1,lit:(f.seed+i)%3!==0},
  }))
})
const dress=w=>dressWindow(w.trade,w.win)

test('every shop window on the street is dressed, and all six trades appear',()=>{
  assert.ok(windows.length>=16,'windows '+windows.length)
  assert.deepEqual([...new Set(windows.map(w=>w.trade))].sort(),[...TRADES].sort())
  for(const w of windows)assert.ok(dress(w).length>40,`${w.f.x} bay ${w.i}: ${dress(w).length} parts`)
})

test('arrangements are repeatable: the same window always gets the same goods',()=>{
  for(const w of windows)assert.deepEqual(dress(w),dress(w))
  // And they do not depend on the order windows are built in.
  const first=dress(windows[0])
  windows.slice(1).forEach(dress)
  assert.deepEqual(dress(windows[0]),first)
})

test('goods stay inside the recess: behind the glazing bars, above the riser and clear of the backing',()=>{
  const widths=[...new Set(windows.map(w=>+w.win.width.toFixed(3)))].concat([2.6,4.2])
  for(const trade of TRADES)for(const width of widths)for(const mirror of [-1,1])for(let seed=0;seed<12;seed++){
    for(const p of dressWindow(trade,{width,floor:FRONTS[trade].riser,seed,mirror,lit:seed%2===0})){
      const b=bounds(p),where=`${trade} ${width} ${mirror} ${seed} ${JSON.stringify(p)}`
      assert.ok(b.u0>=-width/2+.005 && b.u1<=width/2-.005,'width '+where)
      assert.ok(b.v0>=RECESS.back-.003 && b.v1<=RECESS.front+.003,'depth '+where)
      assert.ok(b.y0>=FRONTS[trade].riser-.001 && b.y1<=RECESS.top+.001,'height '+where)
      if(p.kind==='panel')assert.ok(p.w>=PANEL_MIN && p.h>=PANEL_MIN)
      for(const k of ['u','y','v'])assert.ok(Number.isFinite(p[k]),where)
    }
  }
  assert.ok(RIM>0)
})

// The tallest good in each of 16 columns across a 3.2 m window: a skyline.
function skyline(trade,seed=3){
  const parts=dressWindow(trade,{width:3.2,floor:0,seed,mirror:1,lit:true}).map(bounds)
  return Array.from({length:16},(_,k)=>{
    const a=-1.6+k*.2,b=a+.2
    return Math.max(0,...parts.filter(p=>p.u1>a && p.u0<b).map(p=>p.y1))
  })
}

test('the six arrangements differ in silhouette, spacing and depth',()=>{
  const shape=Object.fromEntries(TRADES.map(t=>{
    const parts=dressWindow(t,{width:3.2,floor:0,seed:3,mirror:1,lit:true}).map(bounds)
    const filled=parts.reduce((a,p)=>a+(p.u1-p.u0)*(p.y1-p.y0),0)
    const depth=parts.reduce((a,p)=>a+(p.v0+p.v1)/2,0)/parts.length
    return [t,{line:skyline(t),filled,depth}]
  }))
  for(const [i,a] of TRADES.entries())for(const b of TRADES.slice(i+1)){
    const diff=shape[a].line.reduce((s,y,k)=>s+Math.abs(y-shape[b].line[k]),0)/16
    const other=Math.abs(shape[a].filled-shape[b].filled)/Math.max(shape[a].filled,shape[b].filled)
    const deeper=Math.abs(shape[a].depth-shape[b].depth)
    assert.ok(diff>.12 || other>.25 || deeper>.03,`${a} vs ${b}: skyline ${diff.toFixed(3)} m, cover ${other.toFixed(2)}, depth ${deeper.toFixed(3)}`)
  }
  // The shopfronts themselves differ too: riser height and glazing.
  const fronts=new Set(TRADES.map(t=>JSON.stringify([FRONTS[t].riser,FRONTS[t].bars,FRONTS[t].rails])))
  assert.equal(fronts.size,TRADES.length)
})

test('neighbouring shops are dressed independently, and one shop varies between its windows',()=>{
  for(const f of parcels.filter(p=>p.style==='display')){
    const own=windows.filter(w=>w.f===f)
    const west=own.find(w=>w.i===0),east=own.at(-1)
    // Two signs on one front are two shops with different trades.
    if(west!==east)assert.notEqual(west.trade,east.trade,'front at '+f.x)
    for(const [k,a] of own.entries())for(const b of own.slice(k+1)){
      if(a.trade===b.trade)assert.notDeepEqual(dress(a),dress(b),'repeated window at '+f.x)
    }
  }
  // Fronts that share a parcel seed still dress their windows differently.
  for(const [k,a] of windows.entries())for(const b of windows.slice(k+1)){
    if(a.f!==b.f && a.trade===b.trade)assert.notDeepEqual(dress(a),dress(b),`${a.f.x} and ${b.f.x}`)
  }
  // Along each side of a block, consecutive dressed windows of different
  // fronts do not repeat a trade.
  for(const side of ['north','south'])for(const block of [1,2,3,4]){
    const row=windows.filter(w=>w.f.side===side && w.f.block===block).sort((a,b)=>a.f.x+a.u-(b.f.x+b.u))
    for(let k=1;k<row.length;k++){
      if(row[k].f!==row[k-1].f)assert.notEqual(row[k].trade,row[k-1].trade,`${side} ${row[k-1].f.x} → ${row[k].f.x}`)
    }
  }
})

test('the street keeps its two batched draws per block within the triangle budget',()=>{
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const {group}=marketBuildings(stone)
  assert.equal(group.children.length,8)
  // Masonry and glass: the goods add no material.
  assert.equal(new Set(group.children.map(m=>m.material.uuid)).size,2)
  let triangles=0
  for(const m of group.children)triangles+=m.geometry.index.count/3
  assert.ok(triangles<340000,'triangles '+triangles)
  // About 700 triangles of goods per window on average.
  const goods=windows.reduce((a,w)=>a+dress(w).reduce((s,p)=>s+(p.kind==='box'?(p.d?12:2):p.kind==='panel'?10:4),0),0)
  assert.ok(goods/windows.length<760,'goods per window '+(goods/windows.length).toFixed(0))
})
