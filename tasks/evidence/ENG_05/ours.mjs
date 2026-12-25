// The game as it is: src/traversal.ts and src/vehicles/bicycle.ts over the scene, which enters as a "place" (Threshold). Things that
// move come from the plain control, plain.mjs.
import {ground,blocks as walls,size} from './scene.mjs'
import {plain} from './plain.mjs'
const FAR=2000
export async function game(){
  const {createServer}=await import('vite'),v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/ENG_05/cache',logLevel:'silent'})
  const T=await v.ssrLoadModule('/src/traversal.ts'),B=await v.ssrLoadModule('/src/vehicles/bicycle.ts'),S=await v.ssrLoadModule('/src/portalStairs.ts');return {T,B,S,close:()=>v.close()}
}
/** The scene lies far from the city, at x 2000, so that the city takes no part in it. */
export function ours({T,B,S}){
  const here=p=>p.x>FAR-20&&p.x<FAR+size&&p.z>-100&&p.z<200,floor=p=>here(p)?ground({x:p.x-FAR,z:p.z}):undefined,solid=walls().map(b=>({...b,x:b.x+FAR}))
  T.openThreshold({name:'trial',onFoot:'',cut:w=>[w],blocks:solid,ground:floor,overhead:()=>undefined,landing:{x:FAR,z:0,top:0,c:1,s:0,w:0,d:0},offer:()=>undefined,toggle(){},step:()=>false,moving:false})
  const extra=[],things=plain({ground,blocks:walls()})
  return {name:'ours',things,
    walker(x,z){
      const t=T.createTraversal(S.portalDimensions.bays,S.portalDimensions.floor,{x:x+FAR,z}),place=()=>({x:t.feet.x-FAR,y:t.feet.y,z:t.feet.z})
      return {place,move(dt,ix,iz,mode,jump){t.step(dt,ix,iz,mode==='sprint',jump);things.walker=place()},obstacles:l=>t.setObstacles(l.map(b=>Object.assign(b,{x:b.x+FAR})))}
    },
    bike(x,z,fast,more=[]){
      const b=B.createBicycle({ground:floor,blocks:[...solid,...more.map(m=>({...m,x:m.x+FAR}))],start:{x:x+FAR,z,yaw:Math.PI},walkways:false,surface:()=>'paving'})
      return {place:()=>({x:b.state.x-FAR,y:b.state.y,z:b.state.z,speed:b.state.speed,why:b.state.stopped,yaw:b.state.yaw}),move:dt=>b.step(dt,{drive:fast?1:b.state.speed<2?.4:0,brake:0,steer:0})}
    },
    prop:(...a)=>things.add(...a),at:i=>things.list[i],step:h=>things.step(h),free(){}}
}
