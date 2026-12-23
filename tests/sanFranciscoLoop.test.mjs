import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {simulate} from '../tools/cathedralLoop.mjs'
import {route} from '../tools/sanFranciscoLoop.mjs'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts')
const {portalDimensions:{bays,floor}}=await server.ssrLoadModule('/src/portalStairs.ts')
const {district,districtName}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
await server.close()
for(const reverse of [false,true])for(const input of ['keyboard','touch'])for(const pace of ['walk','run','sprint']){
  test(input+' '+pace+' round trip via '+(reverse?'Santa Catalina':'Flores'),()=>{
    const player=createTraversal(bays,floor)
    const {log}=simulate(player,route(reverse),{input,pace,hz:input==='touch'?30:60,announce:p=>districtName(p.x,p.z)})
    assert.ok(Math.hypot(player.feet.x,player.feet.z-35)<.6)
    assert.equal(log.filter(e=>e.op==='explore').length,2)
    assert.ok(log.some(e=>e.jump>.3))
    for(const zone of district.crossings){
      assert.ok(log.filter(e=>e.op==='go' && Math.abs(e.feet.z-zone.z)<2).length>=2)
    }
    for(const event of log.filter(e=>e.op==='explore'))assert.ok(event.text.includes(event.expect))
  })
}

// CORE_33, ENV_72: Moral and Ugarte continue east to Jerusalén. The rails there are tested in env_69 and env_72.
for(const end of district.closures.filter(e=>e.id.endsWith('-east')&&e.id!=='moral-east'&&e.id!=='ugarte-east')){
  test(end.id+' holds a sprint jump and permits retreat across all lanes',()=>{
    const sign=end.id.endsWith('east')?1:-1
    for(const z of [end.lo+1,(end.lo+end.hi)/2-1.2,(end.lo+end.hi)/2,end.hi-1]){
      const p=createTraversal(bays,floor,{x:end.at-3*sign,z})
      for(let i=0;i<40;i++){
        p.step(1/30,sign,0,true,i===4)
        assert.ok((end.at-p.feet.x)*sign>=.679,'escaped '+end.id)
      }
      assert.ok((end.at-p.feet.x)*sign<.70,'missed rail '+z)
      for(let i=0;i<20;i++)p.step(1/30,-sign,0,true)
      assert.ok((end.at-p.feet.x)*sign>2)
    }
  })
}

test('garden fence, Zela fence and closed church hold from the new treads',()=>{
  for(const [x,z,dx,dz,edge] of [[52,-448,1,0,55.2],[58,-448,-1,0,55.2],[60,-435,0,-1,-438.1],[69,-450,0,-1,-453.65]]){
    const p=createTraversal(bays,floor,{x,z})
    for(let i=0;i<40;i++){
      p.step(1/30,dx,dz,true,i===3)
      const d=(edge-(dx?p.feet.x:p.feet.z))*(dx||dz)
      assert.ok(d>=.319)
      if(i===39)assert.ok(d<.43)
    }
  }
})
