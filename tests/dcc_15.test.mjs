import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const load=p=>vite.ssrLoadModule('/src/'+p)
const {default:kit}=await load('northPilot/doorway.json'),{drawHouse,layoutOf,rules}=await load('northPilot/houses.ts')
const {streetBatch}=await load('streetFacade.ts'),{shopSigns}=await load('santaCatalina/shops.ts')
const box=p=>[0,1,2].map(a=>{const v=p.position.filter((_,i)=>i%3===a);return [Math.min(...v),Math.max(...v)]})
function drawn(style,width=10.5,height=rules[style].height[0],entry=0,/** Told of every modelled part. */ seen=()=>{}){
  const m=streetBatch(true),g=streetBatch(false,true),{form}=m
  m.form=(part,...rest)=>{seen(part);return form(part,...rest)}
  drawHouse(m,g,shopSigns(),{x:0,z:0,nx:0,nz:1,width},{style,height,wash:0xeae5da,seed:5,entry})
  return m.mesh(undefined).geometry
}

test('every part has whole triangles that face the way its normals say, and its stated size',()=>{
  for(const [name,p] of Object.entries(kit))for(let t=0;t<p.index.length;t+=3){
    const [a,b,c]=[0,1,2].map(k=>p.position.slice(p.index[t+k]*3,p.index[t+k]*3+3)),n=p.normal.slice(p.index[t]*3,p.index[t]*3+3)
    const e=b.map((v,i)=>v-a[i]),f=c.map((v,i)=>v-a[i]),cross=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]
    assert.ok(cross.reduce((s,v,i)=>s+v*n[i],0)>0,name+' faces the wrong way')
  }
  // Nothing on a leaf, a shaft or a capital may face the wall behind it.
  for(const name of ['leafA','leafB','fluted','capA','capB'])for(let i=2;i<kit[name].normal.length;i+=3)assert.ok(kit[name].normal[i]>-.01,name)
  for(const name of ['leafA','leafB'])assert.deepEqual(box(kit[name]).slice(0,2),[[-.5,.5],[0,3.1]])
  assert.deepEqual(box(kit.fluted).slice(0,2),[[-.19,.19],[0,1]])
  assert.equal(box(kit.capA)[1][1],.34);assert.equal(box(kit.capB)[1][1],.46)
})
test('the doorway fits every width, height and bay, and stays on the plot',()=>{
  for(const style of ['pilaster','sillar'])for(const width of [6,7.7,10.5,14.2])for(const height of rules[style].height){
    for(let entry=0;entry<layoutOf(style,width).bays;entry++){
      const g=drawn(style,width,height,entry);g.computeBoundingBox()
      const {min,max}=g.boundingBox
      assert.ok(min.x>=-width/2-.2&&max.x<=width/2+.2&&max.z<.8,`${style} ${width} ${min.x} ${max.x} ${max.z}`)
      for(const v of g.getAttribute('position').array)assert.ok(Number.isFinite(v))
    }
  }
})
test('only the two stone types have the modelled doors, each its own pair of leaves with guard stones',()=>{
  for(const style of Object.keys(rules)){
    const used=[]
    drawn(style,10.5,rules[style].height[0],0,part=>{for(const [name,p] of Object.entries(kit))if(part.position===p.position)used.push(name)})
    const leaf={pilaster:'leafA',sillar:'leafB'}[style]
    assert.deepEqual(used,leaf?[leaf,leaf,'guardL','guardR']:[],style)
  }
})
