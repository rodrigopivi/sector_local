import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule(p)
const {placeOn}=await load('/src/places.ts'),t=await load('/src/traversal.ts'),{furnishedCafe}=await load('/src/interiors/cafe.ts'),{portalDimensions:{bays,floor}}=await load('/src/portalStairs.ts')
await server.close()

test('the new places are in the game, the story included, and each can be turned off',()=>{
  for(const place of ['jerusalen','interiors','north','shop','ugarte','zela','moran','grau']){
    for(const q of ['','?play','?campaign=opening',`?play&${place}`])assert.equal(placeOn(place,q),true,place+q)
    for(const q of [`?play&${place}=off`,'?pilot=hybrid'])assert.equal(placeOn(place,q),false,place+q)
  }
})
test('one walk joins everything: plaza, café and back, Mercaderes, Jerusalén, Moral, San Francisco, plaza',()=>{
  const cafe=furnishedCafe()
  t.openThreshold(cafe.threshold)
  try{
    const w=t.createTraversal(bays,floor,{x:10.5,z:-121})
    const go=(...points)=>{for(const [x,z] of points){
      for(let k=0;k<60*240;k++){
        const dx=x-w.feet.x,dz=z-w.feet.z,d=Math.hypot(dx,dz)
        if(d<.4)break
        w.step(1/60,dx/d,dz/d);cafe.threshold.step(1/60,[{...w.feet,radius:t.radius}])
      }
      assert.ok(Math.hypot(x-w.feet.x,z-w.feet.z)<.5,`stopped at ${w.feet.x.toFixed(1)} ${w.feet.z.toFixed(1)} on the way to ${x} ${z}`)
    }}
    go([10.5,-123.4]);cafe.threshold.toggle()
    for(let i=0;i<180;i++)cafe.threshold.step(1/60,[{...w.feet,radius:t.radius}])
    go([10.5,-128.5],[10.5,-121],[62.5,-120],[62.5,-68],[70,-65],[120,-65],[179,-66],[186,-80],[186,-120],[187,-150],[188,-184.8],[150,-184.8],[90,-185],[66,-185],[66,-170],[62.5,-120],[62.5,-68])
  }finally{t.openThreshold()}
})
