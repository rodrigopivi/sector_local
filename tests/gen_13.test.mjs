import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
// CORE_33: this file guards building code against a pinned older map, so load that map.
globalThis.location={search:'?jerusalen=off&interiors=off&north=off'}

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {blockOne,compileBlock}=await load('generative/architecture/block')
const {marketBuildings}=await load('mercaderes/build')
const {market}=await load('mercaderes/route')
const {passageClearance}=await load('rain')
const {entryWidth}=await load('streetFacade')
const {createBicycle}=await load('vehicles/bicycle')
const {groundSampler,createTraversal}=await load('traversal')
const {portalDimensions}=await load('portalStairs')
await server.close()
const data=()=>JSON.parse(readFileSync(new URL('../content/districts/mercaderes/block-01.json',import.meta.url)))
const material=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const build=first=>marketBuildings(material,undefined,first)
const base=build()
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' vs '+b)

test('both faces meet the route, with buildable doors, fixed light anchors and dry thresholds',()=>{
  assert.equal(blockOne.plans.size,12)
  for(const [i,p] of blockOne.parcels.entries()){
    const plan=blockOne.plans.get(p)
    const u=p.width/2-plan.lampInset
    near(base.lights[i].x,p.x+u*p.nz+1.14*p.nx)
    near(base.lights[i].z,p.z-u*p.nx+1.14*p.nz)
    const shop=['display','shutters'].includes(p.style)
    const span=p.width/plan.bays
    const door=shop?plan.shop.door:entryWidth(span,p.h/plan.floors-.78,false)
    assert.ok(door>=2.08&&door<=span-.7)
    for(const x of [p.start,p.x,p.end]){
      const wall=market.section(x)[p.side]
      near(p.z-(x-p.x)*p.nx/p.nz,wall)
      if(x===blockOne.crossing)continue
      for(const d of [1,1.5])near(passageClearance(x,wall+Math.sign(p.nz)*d),d-1.25)
    }
  }
})

// Compare triangle attributes in submission order. Index offsets can change
// when a preceding house gains or loses ornament.
function signatures({group},exclude=false){
  assert.equal(group.children.length,8)
  return group.children.map(({geometry:g,frustumCulled},i)=>{
    assert.ok(frustumCulled)
    g.computeBoundingBox()
    // The last pair includes the distant terminal return.
    const [lo,hi]=[[76,192],[189,316],[313,439],[437,622]][Math.floor(i/2)]
    assert.ok(g.boundingBox.min.x>=lo&&g.boundingBox.max.x<=hi)
    const hash=createHash('sha256')
    const attrs=Object.values(g.attributes)
    if(i>1||!exclude){
      hash.update(g.index.array)
      for(const a of attrs)hash.update(a.array)
    }else{
      const p=g.attributes.position
      const out=new Float32Array(g.index.count*attrs.reduce((n,a)=>n+a.itemSize,0))
      let n=0
      for(let k=0;k<g.index.count;k+=3){
        const indices=g.index.array.subarray(k,k+3)
        if(indices.every(j=>p.getX(j)>=99.8&&p.getX(j)<=116.8&&p.getZ(j)<-69))continue
        for(const j of indices)for(const a of attrs)
          for(let c=0;c<a.itemSize;c++)out[n++]=a.array[j*a.itemSize+c]
      }
      hash.update(out.subarray(0,n))
    }
    return hash.digest('hex')
  })
}

test('a data-only infill lot retains independent block culling and all downstream landmarks',()=>{
  const d=data()
  d.north.splice(1,0,{...d.north[1],id:'infill',end:108,entry:1,bays:2,seed:12})
  Object.assign(d.north[2],{bays:2,entry:0})
  const variant=compileBlock(d)
  assert.equal(variant.parcels.length,13)
  const a=signatures(build(variant)),b=signatures(base)
  assert.notEqual(a[0],b[0])
  assert.deepEqual(a.slice(2),b.slice(2))
  assert.deepEqual(a,signatures(build(compileBlock(d))))
})

test('one house seed changes only its geometry, never its neighbours or lamps',()=>{
  const d=data()
  d.north[1].seed=42
  const other=build(compileBlock(d))
  assert.notDeepEqual(signatures(base),signatures(other))
  assert.deepEqual(signatures(base,true),signatures(other,true))
  assert.deepEqual(base.lights,other.lights)
})

test('reject gaps, crossed bends, duplicates, invalid shops and impossible openings',()=>{
  for(const change of [d=>d.south.pop(),d=>d.north[1].end=117,d=>d.south[3].id='n01',
    d=>d.shop.door=4,d=>d.shelter=-1,d=>d.south[0].seed=2**32,d=>d.north[2].floors=2,
    d=>d.south[1].entry=4,d=>d.north[1].bays=7,d=>d.north[2].wash='straw']){
    const d=data()
    change(d)
    assert.throws(()=>compileBlock(d))
  }
})

test('walk and ride the full block east and west on the shipped collision layout',()=>{
  for(const dir of [-1,1]){
    const start={x:dir>0?85:184,z:-65,yaw:-dir*Math.PI/2}
    const walker=createTraversal(portalDimensions.bays,portalDimensions.floor,{...start})
    const bike=createBicycle({ground:groundSampler(),blocks:walker.blocks,start})
    for(const [position,step] of [
      [walker.feet,()=>{walker.step(1/60,dir,0,false);assert.equal(walker.airborne,false)}],
      [bike.state,()=>bike.step(1/60,{drive:1,brake:0,steer:0})]
    ]){
      for(let i=0;i<3300&&(position.x-start.x)*dir<99;i++)step()
      assert.ok((position.x-start.x)*dir>=99,'stuck at '+position.x)
      near(position.z,start.z)
    }
  }
})
