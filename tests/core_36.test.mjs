import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),load=p=>vite.ssrLoadModule('/src/'+p)
const {createTraversal}=await load('traversal.ts'),{followCamera}=await load('follow.ts'),c=await load('chili/layout.ts'),plan=await load('marina/plan.ts')
test.after(()=>vite.close())
const player=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,{x:-300,z:53.4}),{feet,blocks}=player
/** Put the player there, look all round at three heights and zooms, and give every camera to `check`. */
function look(x,y,z,check){
  Object.assign(feet,{x,y,z});blocks.arrange(y)
  for(const zoom of [0,-300,900]){
    const camera=new PerspectiveCamera(65,16/9,.18),rig=followCamera(camera,blocks)
    rig.zoom(zoom)
    for(let turn=0;turn<12;turn++)for(const tilt of [0,120,-240]){
      rig.orbit(150,tilt)
      rig.follow(feet,1/60,true)
      check(camera.position)
    }
  }
}
const say=p=>[p.x,p.y,p.z].map(v=>v.toFixed(1)).join(' ')
test('the camera stays above the deck of Puente Bolognesi and the street before it',()=>{
  let seen=0
  for(let x=-300;x>plan.farRail+1.5;x-=1.5){
    const way=x<plan.ways.bridge[0][0]?'bridge':'bolognesi',line=plan.ways[way],i=Math.max(1,line.findIndex(p=>p[0]<=x)),a=line[i-1],b=line[i],z=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
    const y=plan.wayLevel(way,x,z)
    look(x,y,z,p=>{seen++;assert(p.y>y-.3&&p.y<y+9,`player ${say({x,y,z})}, camera ${say(p)}`)})
  }
  assert(seen>5000)
})
test('the camera stays above the deck of Puente Grau',()=>{
  for(let x=-262;x>-420;x-=2){const y=c.deckHeight(x,-555.7);look(x,y,-555.7,p=>assert(p.y>y-.3&&p.y<y+9,`player ${say({x,y,z:-555.7})}, camera ${say(p)}`))}
})
test('under both bridges the camera stays below the stone',()=>{
  let under=0
  for(const line of ['east','west'])for(const [from,to] of [[-570,-540],[40,68]])for(let z=from;z<=to;z+=.75){
    const p=c.lines[line],i=p.findIndex(q=>q[1]>=z),a=p[i-1],b=p[i],x=a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),y=c.avenueHeight(x,z)
    look(x,y,z,q=>{const roof=c.soffit(q.x,q.z);if(roof!==undefined){under++;assert(q.y<roof,`player ${say({x,y,z})}, camera ${say(q)}, stone ${roof}`)}assert(q.y>y-1)})
  }
  assert(under>300,String(under))
})
