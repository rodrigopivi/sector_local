import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three/webgpu'

test('chapel backs and both sanctuary shoulders have just one front face',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {buildNave}=await server.ssrLoadModule('/src/nave.ts')
  const nave=buildNave()
  // Work in nave coordinates. Probe the former overlaps, between the mouldings.
  const plaster=nave.children.find(child=>child.material?.map)
  function check(origin,direction){
    const hits=new Raycaster(new Vector3(...origin),new Vector3(...direction),0,.05)
      .intersectObject(plaster)
    assert.equal(hits.length,1,'faces at '+origin)
    assert.ok(Math.abs(hits[0].distance-.025)<.001,'preserve front plane at '+origin)
  }
  for(let x=-40;x<=40;x+=8){
    for(const y of [4.87,5.18,5.71])check([x+.183,y,-11.205],[0,0,-1])
  }
  for(const side of [-1,1]){
    for(const y of [6.34,6.87,7.32,7.82])check([39.63,y,side*1.932],[1,0,0])
  }
})
