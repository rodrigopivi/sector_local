import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {createBicycle}=await server.ssrLoadModule('/src/vehicles/bicycle.ts')
const {collisionLayout,groundSampler}=await server.ssrLoadModule('/src/traversal.ts')
const {noses,passageGrade}=await server.ssrLoadModule('/src/elevations.ts')
await server.close()
const pace=[['start',0,{}],['cruise',8,{}],['sprint',11,{sprint:true}]]

test('the steps of the passage behind the Cathedral are ridden up and down (VEH_06)',()=>{
  const ground=groundSampler(),{blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
  const {centre}=passageGrade,groups=[noses.slice(0,3),noses.slice(3)]
  for(const [first,,last] of groups)for(const s of [1,-1])for(const angle of [-25,0,25])for(const off of [-1.1,-.5,0,.5,1.1])for(const [name,speed,more] of pace){
    // At an angle the tables beside the steps leave less room.
    if(angle&&off)continue
    const a=angle*Math.PI/180,middle=(first+last)/2,back=1.9
    // Through the middle of the group, `off` metres to the side.
    const x=middle-s*back,z=centre+off+s*Math.tan(a)*back
    const bike=createBicycle({ground,blocks,start:{x,z,yaw:-s*Math.PI/2+a},walkways:false}),what=[name,s>0?'up':'down',angle,off].join(' ')
    bike.state.speed=speed
    const from=bike.state.y
    let y=from,jump=0,pitch=bike.state.pitch,tip=0
    for(let i=0;i<360&&s*(bike.state.x-middle)<1.6;i++){
      bike.step(1/60,{drive:1,brake:0,steer:0,...more})
      assert.equal(bike.state.stopped,null,[what,bike.state.stopped,bike.state.x,bike.state.z].join(' '))
      jump=Math.max(jump,Math.abs(bike.state.y-y));y=bike.state.y
      tip=Math.max(tip,Math.abs(bike.state.pitch-pitch));pitch=bike.state.pitch
    }
    assert.ok(s*(bike.state.x-middle)>=1.6,what)
    assert.ok(Math.abs(s*(y-from)-.3)<.1,what+' '+(y-from))
    assert.ok(jump<.05&&tip<.09,`${what} jumps ${jump} ${tip}`)
  }
})
test('low and deep steps are ridden, steep ones stop it, however many',()=>{
  const ride=(rise,tread,n,speed)=>{
    const bike=createBicycle({ground:p=>rise*Math.min(n,Math.max(0,Math.ceil(-p.z/tread))),blocks:[],start:{x:0,z:1.5,yaw:0},walkways:false,surface:()=>'paving'})
    bike.state.speed=speed
    for(let i=0;i<900&&!bike.state.stopped&&-bike.state.z<n*tread+1;i++)bike.step(1/60,{drive:1,brake:0,steer:0})
    return bike.state.stopped
  }
  for(const speed of [0,3,8]){
    for(const [rise,tread,n] of [[.1,.52,3],[.1,.52,12],[.07,.4,6],[.12,.6,5],[-.1,.52,6]])assert.equal(ride(rise,tread,n,speed),null,[rise,tread,n,speed].join())
    for(const [rise,tread,n] of [[.17,.39,6],[.15,.3,4],[.1,.3,4],[.16,.7,4],[-.17,.39,6]])assert.equal(ride(rise,tread,n,speed),'stairs',[rise,tread,n,speed].join())
  }
})
