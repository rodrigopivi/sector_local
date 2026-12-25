// The camera getting on, riding and getting off, frame by frame, from every place: node tasks/evidence/ANIM_11/camera.mjs BEFORE_CHECKOUT
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {loadGame,places,stage} from './measure.mjs'
// A hair under a sixtieth, as in the browser, where getting off takes one frame more than with an exact one.
const DT=.016666
export async function camera(root){
  const game=await loadGame(root),server=await createServer({root:resolve(root),server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:resolve('qa-output/ANIM_11/cache-camera-'+process.pid),logLevel:'error'})
  const {followCamera}=await server.ssrLoadModule('/src/follow.ts');await server.close()
  return {game,film(at,yaw,reduced=false){
    const s=stage(game,at,yaw,{reduced}),cam=new game.T.PerspectiveCamera(65,16/9),blocks=[...game.shared.blocks]
    s.ride.attach(blocks);const rig=followCamera(cam,blocks),log=[];rig.center(yaw)
    const shot=()=>{rig.follow(s.feet,DT,reduced);log.push({eye:cam.position.toArray(),all:[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov],feet:[s.feet.x,s.feet.z]})}
    const go=(n,controls)=>{for(let i=0;i<n;i++){
      if(s.ride.riding){
        const out=s.ride.step(DT,controls??{drive:0,brake:0,steer:0},s.actor,reduced),v=s.ride.state
        if(out?.off){Object.assign(s.feet,{x:out.off.x,y:out.off.y,z:out.off.z});rig.ride(undefined)}
        else{Object.assign(s.feet,out.feet);rig.ride({speed:v.speed,heading:v.yaw})}
      }
      shot()
    }}
    go(60);if(!s.ride.mount({...s.feet},s.actor))throw Error('No bicycle')
    const on=log.length;go(75);const ride=log.length
    go(120,{drive:1,brake:0,steer:.3});go(180,{drive:0,brake:1,steer:0})
    const off=log.length;if(s.ride.dismount()!=='ok')throw Error('Still moving');go(75)
    return {log,on,ride,off}
  }}
}
if(process.argv[1]?.endsWith('camera.mjs')){
  const far=(a,b)=>1e3*Math.hypot(...a.map((v,i)=>v-b[i])),runs=[],middle=l=>l.sort((a,b)=>a-b)[l.length>>1]
  // The camera behind the player who looks at the bicycle, and from two other sides.
  for(const root of [process.argv[2],'.']){
    const {game,film}=await camera(root),list=[]
    for(const b of game.parkedBicycles)for(const at of places(game,b))for(const turn of [0,120,240]){
      const f=film(at,Math.atan2(at.x-b.x,at.z-b.z)+turn*Math.PI/180),most=(k,a,z)=>Math.max(...f.log.slice(a,z).map((l,i)=>far(l[k],f.log[a+i-1][k])))
      list.push({...f,on:{from:f.on,point:most('feet',f.on,f.ride),camera:most('eye',f.on,f.ride)},off:{from:f.off,point:most('feet',f.off,f.log.length),camera:most('eye',f.off,f.log.length)}})
    }
    runs.push(list)
  }
  const [old,now]=runs
  for(const k of ['on','off']){
    for(const [i,when] of ['before','after'].entries()){const l=runs[i].map(f=>f[k]);console.log(`getting ${k}, ${when}: point at most ${Math.max(...l.map(v=>v.point)).toFixed(0)} mm in a frame; camera ${middle(l.map(v=>v.camera)).toFixed(0)} in the middle film, ${Math.max(...l.map(v=>v.camera)).toFixed(0)} at most, over 300 in ${l.filter(v=>v.camera>300).length} of ${l.length}`)}
    console.log('  worse than before in',now.filter((f,i)=>f[k].camera>300&&f[k].camera>old[i][k].camera+20).length)
  }
  let riding=0,settled=0,end=0
  now.forEach((f,i)=>{const o=old[i],gap=j=>Math.max(...f.log[j].all.map((v,k)=>Math.abs(v-o.log[j].all[k])))
    for(let j=f.on.from;j<f.off.from+33;j++){const d=gap(j);if(j>=f.ride)riding=Math.max(riding,d);else if(d>1e-9)settled=Math.max(settled,j-f.on.from)}
    end=Math.max(end,gap(f.log.length-1))})
  console.log('largest difference in any number of the camera: riding',riding,'and at the end, on foot',end,'; getting on, the same again after frame',settled)
}
