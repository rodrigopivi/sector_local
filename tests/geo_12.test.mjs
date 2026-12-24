import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>server.close())
const load=p=>server.ssrLoadModule('/src/'+p)
const {houses,jerusalenBuildings}=await load('jerusalen/build.ts')
const {design,drawDesign}=await load('northPilot/build.ts')
const {styles,rules,layoutOf}=await load('northPilot/houses.ts')
const {streetBatch}=await load('streetFacade.ts')
const {shopSigns}=await load('santaCatalina/shops.ts')
const wall=width=>({x:0,z:0,nx:0,nz:1,width})
/** Local extent of a drawn house: along the wall, up and out into the street. */
function drawn(width,spec){
  const m=streetBatch(true),g=streetBatch(false,true)
  drawDesign(m,g,shopSigns(),wall(width),spec)
  const stone=m.mesh(undefined).geometry,glass=g.mesh(undefined).geometry
  stone.computeBoundingBox()
  return {stone,glass,box:stone.boundingBox,triangles:(stone.index.count+glass.index.count)/3}
}
const named=(style,width,entry=0,seed=5)=>{
  const {bays,at}=layoutOf(style,width)
  return {...design('t',width,1),style,height:rules[style].height[1],wash:rules[style].washes[0],seed,door:at(entry)-width/2,
    plan:{id:'t',floors:rules[style].floors,bays,entry,gallery:false,lampInset:.8,shop:{door:2.2,pier:.6}}}
}

test('Jerusalén shows every type, and a house looks like neither of the two before it',()=>{
  assert.ok(houses.length>=44)
  assert.deepEqual(new Set(houses.map(h=>h.style).filter(Boolean)),new Set(styles))
  for(let i=1;i<houses.length;i++)for(const o of houses.slice(Math.max(0,i-2),i)){
    if(houses[i].style)assert.notEqual(houses[i].style,o.style,houses[i].id)
    // Only a front too narrow for any type may repeat the first look.
    else assert.ok(o.style||houses[i].wall.width<6,houses[i].id)
  }
  const low=houses.filter(h=>h.plan.floors===1).length
  assert.ok(low>=houses.length*.2&&low<=houses.length*.45,`${low} low houses`)
})
test('the same input gives the same house, and the seed matters',()=>{
  const all=seed=>Array.from({length:40},(_,i)=>design('house.'+i,9.5,seed))
  assert.deepEqual(all(42),all(42));assert.notDeepEqual(all(42),all(43))
})
test('every type stays on its plot, off the road and clear of the ends, at any width',()=>{
  for(const style of styles)for(const width of [rules[style].least,8.3,10.5,14.2])for(const seed of [1,2,3,4])if(width>=rules[style].least){
    const {bays}=layoutOf(style,width)
    for(let entry=0;entry<bays;entry++){
      const label=[style,width,seed,entry].join(' '),{box,stone,glass,triangles}=drawn(width,named(style,width,entry,seed))
      assert.ok(box.min.x>=-width/2-.02&&box.max.x<=width/2+.02,label+' leaves the plot')
      // The sidewalk on Moral is 1.5 m wide. Below 2.5 m little may stand out.
      assert.ok(box.max.z<1.4,label+' over the road')
      const p=stone.getAttribute('position')
      for(let i=0;i<p.count;i++)if(p.getY(i)<2.5)assert.ok(p.getZ(i)<.45,label+' in the way')
      for(const g of [stone,glass])for(const a of ['position','normal'])for(const n of g.getAttribute(a).array)assert.ok(Number.isFinite(n),label)
      // Full parts, which only the houses next to the player show.
      assert.ok(triangles<17000,label+' '+triangles)
    }
  }
})
test('the door stands where the sidewalk level is taken',()=>{
  for(const h of houses)if(h.style){
    const {at}=layoutOf(h.style,h.wall.width)
    assert.ok(Math.abs(at(h.plan.entry)-h.wall.width/2-h.door)<1e-9,h.id)
  }
})
test('a street costs less than with the first houses, the modelled balconies apart',()=>{
  const t=new Texture(),{group}=jerusalenBuildings(new MeshStandardMaterial({map:t,normalMap:t,roughnessMap:t}))
  let n=-houses.filter(h=>h.style==='timber').length*8000;group.traverse(o=>{if(o.geometry)n+=o.geometry.index.count/3*(o.geometry.instanceCount??1)})
  assert.ok(n/houses.length<141362/44,`${n} triangles`)
})
