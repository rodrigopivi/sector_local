import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const load=p=>vite.ssrLoadModule('/src/'+p)
const {default:kit}=await load('northPilot/balcony.json'),{drawHouse,styles}=await load('northPilot/houses.ts')
const {streetBatch}=await load('streetFacade.ts'),{shopSigns}=await load('santaCatalina/shops.ts')
const box=p=>[0,1,2].map(a=>{const v=p.position.filter((_,i)=>i%3===a);return [Math.min(...v),Math.max(...v)]})
function drawn(width=10.5,height=8.2,style='timber',/** Told of every modelled part. */ seen=()=>{}){
  const m=streetBatch(true),g=streetBatch(false,true),{form}=m
  m.form=(part,...rest)=>{seen(part);return form(part,...rest)}
  drawHouse(m,g,shopSigns(),{x:0,z:0,nx:0,nz:1,width},{style,height,wash:0xeae5da,seed:5,entry:0})
  return m.mesh(undefined).geometry
}

test('every part has whole triangles, unit normals that match them, and its stated size',()=>{
  for(const [name,p] of Object.entries(kit)){
    assert.equal(p.position.length,p.normal.length,name);assert.equal(p.index.length%3,0,name)
    for(let i=0;i<p.normal.length;i+=3)assert.ok(Math.abs(Math.hypot(...p.normal.slice(i,i+3))-1)<.01,name)
    for(let t=0;t<p.index.length;t+=3){
      const [a,b,c]=[0,1,2].map(k=>p.position.slice(p.index[t+k]*3,p.index[t+k]*3+3)),n=p.normal.slice(p.index[t]*3,p.index[t]*3+3)
      const e=b.map((v,i)=>v-a[i]),f=c.map((v,i)=>v-a[i]),cross=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]
      assert.ok(cross.reduce((s,v,i)=>s+v*n[i],0)>0,name+' faces the wrong way')
    }
  }
  for(const name of ['shaft','baluster','rib'])assert.deepEqual(box(kit[name])[1],[0,1],name)
  for(const name of ['rail','skirt','eaves','ceiling'])assert.deepEqual(box(kit[name])[0],[0,1],name)
  assert.deepEqual(box(kit.scallop)[0],[0,.32])
})
test('the cut board repeats without a seam',()=>{
  const p=kit.scallop.position,low=x=>Math.min(...p.filter((_,i)=>i%3===1&&Math.abs(p[i-1]-x)<1e-6))
  assert.equal(low(0),low(.32))
})
test('the balcony fits any width and height of its houses, inside the plot and above the street',()=>{
  for(const width of [6,7.68,10.5,13.6])for(const height of [7.9,8.7]){
    const g=drawn(width,height);g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(min.x>=-width/2-.02&&max.x<=width/2+.02&&max.z<1.4,`${width}`)
    const p=g.getAttribute('position')
    for(let i=0;i<p.count;i++)if(p.getZ(i)>.45)assert.ok(p.getY(i)>3.3,'too low over the sidewalk')
    for(const n of p.array)assert.ok(Number.isFinite(n))
    assert.ok(p.count<65536)
  }
})
test('timber houses always have every part of the balcony, and no other type has any',()=>{
  for(const style of styles){
    const used=new Set()
    drawn(10.5,8.2,style,part=>{for(const [name,p] of Object.entries(kit))if(part.position===p.position)used.add(name)})
    assert.deepEqual([...used].sort(),style==='timber'?Object.keys(kit).sort():[],style)
  }
})
